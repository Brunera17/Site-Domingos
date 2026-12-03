// Métricas do blog para o painel (seção "Blog") e para a rotina automática
// (/api/blog/resumo). Usa os mesmos hashes diários do Redis do resto do painel
// (ver analytics.js), com estas dimensões:
//   pagina:/blog/<slug>          visualizações do artigo
//   blog_leitura:<slug>          leitura completa (75% do texto e 30 s na página)
//   clique_pagina:/blog/<slug>   cliques em WhatsApp/telefone/e-mail dentro do artigo
//   entrada:/blog...             visitas que começaram pelo blog
//   blog_origem:<slug>|<origem>  de onde veio quem entrou no site pelo artigo
// Nenhum dado pessoal: só contagens agregadas por dia.

import INDICE from './blogSlugs.js'

const DIA_MS = 24 * 60 * 60 * 1000

function somarDims(grupos, dims) {
    const total = {}
    for (const g of grupos) {
        for (const dim of dims) {
            for (const [nome, n] of Object.entries(g[dim] || {})) {
                total[dim] ??= {}
                total[dim][nome] = (total[dim][nome] || 0) + n
            }
        }
    }
    return total
}

const DIMS = ['pagina', 'blog_leitura', 'clique_pagina', 'entrada', 'blog_origem', 't']
const slugDePagina = (p) => p.match(/^\/blog\/([a-z0-9-]+)$/)?.[1] || null
const pct = (parte, todo) => (todo ? Math.round((parte / todo) * 1000) / 10 : 0)
const curta = (iso) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`

function porArtigo(soma) {
    const artigos = {}
    const garantir = (slug) => (artigos[slug] ??= { vistas: 0, leituras: 0, contatos: 0, origens: {} })
    for (const [p, n] of Object.entries(soma.pagina || {})) {
        const slug = slugDePagina(p)
        if (slug) garantir(slug).vistas += n
    }
    for (const [slug, n] of Object.entries(soma.blog_leitura || {})) garantir(slug).leituras += n
    for (const [p, n] of Object.entries(soma.clique_pagina || {})) {
        const slug = slugDePagina(p)
        if (slug) garantir(slug).contatos += n
    }
    for (const [chave, n] of Object.entries(soma.blog_origem || {})) {
        const i = chave.lastIndexOf('|')
        if (i > 0) garantir(chave.slice(0, i)).origens[chave.slice(i + 1)] = n
    }
    return artigos
}

function totais(soma) {
    const artigos = Object.values(porArtigo(soma))
    const vistas = artigos.reduce((s, a) => s + a.vistas, 0)
    const leituras = artigos.reduce((s, a) => s + a.leituras, 0)
    const contatos = artigos.reduce((s, a) => s + a.contatos, 0)
    const entradasBlog = Object.entries(soma.entrada || {})
        .filter(([p]) => p === '/blog' || p.startsWith('/blog/'))
        .reduce((s, [, n]) => s + n, 0)
    return { vistas, leitura: pct(leituras, vistas), contatos, parte: pct(entradasBlog, soma.t?.sessoes || 0) }
}

// `grupos`: um objeto por dia (resultado de agruparDia), do mais recente para o
// mais antigo, com 2× `periodo` dias (atual + anterior). `dias`: as datas
// AAAA-MM-DD na mesma ordem. `indice`: lista de artigos (blogSlugs.js).
export function calcularBlog(grupos, dias, periodo, { indice = INDICE, hoje = dias[0] } = {}) {
    const atual = somarDims(grupos.slice(0, periodo), DIMS)
    const anterior = somarDims(grupos.slice(periodo, periodo * 2), DIMS)
    const publicados = indice.filter((a) => !a.rascunho && a.publicadoEm <= hoje)
    const porSlug = porArtigo(atual)

    // Semanas de 7 dias terminando hoje, da mais antiga para a mais recente.
    const semanas = []
    const diasPeriodo = dias.slice(0, periodo)
    for (let i = 0; i < diasPeriodo.length; i += 7) {
        const bloco = diasPeriodo.slice(i, i + 7)
        const inicio = bloco[bloco.length - 1]
        const fim = bloco[0]
        const vistas = totais(somarDims(grupos.slice(i, i + 7), DIMS)).vistas
        const publicou = publicados.filter((a) => a.publicadoEm >= inicio && a.publicadoEm <= fim).map((a) => a.titulo)
        semanas.unshift({ semana: curta(inicio), vistas, ...(publicou.length ? { publicou: publicou.join(' · ') } : {}) })
    }

    const posts = publicados
        .map((a) => {
            const m = porSlug[a.slug] || { vistas: 0, leituras: 0, contatos: 0, origens: {} }
            const origem = Object.entries(m.origens).sort((x, y) => y[1] - x[1])[0]?.[0] || '—'
            return { slug: a.slug, titulo: a.titulo, categoria: a.categoria, vistas: m.vistas, leitura: pct(m.leituras, m.vistas), leituras: m.leituras, contatos: m.contatos, origem }
        })
        .sort((x, y) => y.vistas - x.vistas || y.contatos - x.contatos)

    const porCategoria = {}
    for (const p of posts) porCategoria[p.categoria] = (porCategoria[p.categoria] || 0) + p.vistas
    const categorias = Object.entries(porCategoria)
        .map(([nome, total]) => ({ nome, total }))
        .filter((c) => c.total > 0)
        .sort((x, y) => y.total - x.total)

    const hojeMs = new Date(`${hoje}T12:00:00Z`).getTime()
    const semLeitura = posts
        .map((p) => ({ ...p, dias: Math.round((hojeMs - new Date(`${publicados.find((a) => a.slug === p.slug).publicadoEm}T12:00:00Z`).getTime()) / DIA_MS) }))
        .filter((p) => p.dias > 60 && p.leituras === 0)
        .map(({ slug, titulo, dias: d }) => ({ slug, titulo, dias: d }))

    return { totais: totais(atual), anterior: totais(anterior), semanas, posts, categorias, semLeitura }
}

// Resumo para a rotina automática: por categoria e por artigo, sem cidades.
export function resumoParaRotina(blog) {
    const categorias = {}
    for (const p of blog.posts) {
        const c = (categorias[p.categoria] ??= { vistas: 0, leituras: 0, contatos: 0, artigos: 0 })
        c.vistas += p.vistas
        c.leituras += p.leituras
        c.contatos += p.contatos
        c.artigos += 1
    }
    return {
        totais: blog.totais,
        categorias: Object.entries(categorias).map(([nome, c]) => ({ nome, ...c })).sort((x, y) => y.contatos - x.contatos || y.vistas - x.vistas),
        artigos: blog.posts.map(({ slug, categoria, vistas, leitura, contatos }) => ({ slug, categoria, vistas, leitura, contatos })),
        semLeitura: blog.semLeitura,
    }
}
