// Regras do Painel de Controle do blog (api/painel/controle.js). Tudo passa
// pelo GitHub: artigos, pauta e imagens são arquivos do repositório, e cada
// mudança de artigo vira um PR com a label blog-auto, que só vai ao ar quando
// alguém clica em Publicar (merge). Só toca em content/blog/, public/blog/imagens/
// e api/_lib/blogSlugs.js.

import sharp from 'sharp'
import { stringify } from 'yaml'
import { lerArtigo } from '../../scripts/lib/blog.js'
import { moduloIndice } from '../../scripts/gerar-indice-blog.js'
import { validarArtigo } from '../../scripts/validar-blog.js'
import { CATEGORIAS } from '../../src/data/categoriasBlog.js'
import INDICE from './blogSlugs.js'
import { github } from './github.js'

export const LABEL = 'blog-auto'
const MARCA_PAINEL = '<!-- origem: painel -->'
const PAUTA = 'content/blog/pauta.json'
const IMAGENS = 'public/blog/imagens/imagens.json'
const MAX_IMAGEM = 3 * 1024 * 1024

export class ErroControle extends Error {
    constructor(status, mensagem, detalhes) {
        super(mensagem)
        this.status = status
        this.detalhes = detalhes
    }
}

// ── Utilidades ──────────────────────────────────────────────────────────────

export function hojeBrasilia(data = new Date()) {
    return data.toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' })
}

function dataHora(iso) {
    return new Date(iso).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' })
}

export function slugificar(texto) {
    return String(texto)
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 70)
        .replace(/-+$/g, '')
}

function sufixo() {
    return Math.random().toString(36).slice(2, 7)
}

// Próxima terça às 10h41 (horário de Brasília), horário da rotina.
export function proximaRotina(agora = new Date()) {
    const brt = new Date(agora.getTime() - 3 * 3600 * 1000)
    const d = new Date(Date.UTC(brt.getUTCFullYear(), brt.getUTCMonth(), brt.getUTCDate(), 10, 41))
    let dias = (2 - d.getUTCDay() + 7) % 7
    if (dias === 0 && brt.getTime() >= d.getTime()) dias = 7
    d.setUTCDate(d.getUTCDate() + dias)
    const nomes = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']
    return `${nomes[d.getUTCDay()]}, ${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')} · 10:41`
}

// Pontos que a rotina listou para a equipe conferir (descrição do PR).
export function extrairDuvidas(corpo = '') {
    const linhas = corpo.split('\n')
    const i = linhas.findIndex((l) => /conferir/i.test(l) && !/^\s*-\s*\[/.test(l))
    if (i < 0) return []
    const itens = []
    for (const l of linhas.slice(i + 1)) {
        if (/^\s*[-*]\s+(?!\[)/.test(l)) itens.push(l.replace(/^\s*[-*]\s+/, '').trim())
        else if (itens.length && (/^\s*#/.test(l) || /^\s*\*\*/.test(l) || /^\s*[-*]\s+\[/.test(l))) break
    }
    return itens.slice(0, 8)
}

export function linkPrevia(comentarios = []) {
    for (const c of comentarios) {
        if (!/vercel/i.test(c.user?.login || '')) continue
        const m = (c.body || '').match(/\[Preview\]\((https:\/\/[^)\s]+)\)/)
        if (m) return m[1]
    }
    return null
}

// ── Markdown do artigo ──────────────────────────────────────────────────────

export function montarMarkdown(campos, corpo) {
    const cabecalho = {
        slug: campos.slug,
        titulo: campos.titulo,
        resumo: campos.resumo,
        categoria: campos.categoria,
        publicadoEm: campos.publicadoEm,
        ...(campos.atualizadoEm && campos.atualizadoEm !== campos.publicadoEm ? { atualizadoEm: campos.atualizadoEm } : {}),
        ...(campos.destaque ? { destaque: true } : {}),
        ...(campos.rascunho ? { rascunho: true } : {}),
        capa: campos.capa,
        ...(campos.credito ? { credito: campos.credito } : {}),
        fontes: campos.fontes,
    }
    return `---\n${stringify(cabecalho, { lineWidth: 0 })}---\n\n${String(corpo).trim()}\n`
}

const DATA = /^\d{4}-\d{2}-\d{2}$/

// Confere e normaliza o que veio do editor do painel.
export function lerFormulario(c = {}) {
    const erros = []
    const texto = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '')
    const f = {
        titulo: texto(c.titulo, 140),
        resumo: texto(c.resumo, 300),
        categoria: texto(c.categoria, 60),
        conteudo: typeof c.conteudo === 'string' ? c.conteudo.slice(0, 40000) : '',
        publicarEm: texto(c.publicarEm, 10),
        fontes: (Array.isArray(c.fontes) ? c.fontes : [])
            .slice(0, 12)
            .map((x) => ({ titulo: texto(x?.titulo, 200), url: texto(x?.url, 500), consultadoEm: texto(x?.consultadoEm, 10) }))
            .filter((x) => x.titulo || x.url),
    }
    if (!f.titulo) erros.push('Informe o título.')
    if (!f.resumo) erros.push('Informe o resumo.')
    if (!CATEGORIAS.includes(f.categoria)) erros.push('Escolha uma categoria válida.')
    if (f.publicarEm && !DATA.test(f.publicarEm)) erros.push('Data de publicação inválida.')
    for (const x of f.fontes) if (x.consultadoEm && !DATA.test(x.consultadoEm)) x.consultadoEm = ''
    if (erros.length) throw new ErroControle(422, erros.join(' '), erros)
    return f
}

// ── Imagens ─────────────────────────────────────────────────────────────────

async function paraCapa(buffer) {
    return sharp(buffer).rotate().resize(1200, 630, { fit: 'cover', position: 'attention' }).webp({ quality: 78 }).toBuffer()
}

async function baixarPixabay(url) {
    const u = new URL(url)
    if (u.protocol !== 'https:' || !/(^|\.)pixabay\.com$/.test(u.hostname)) throw new ErroControle(400, 'Imagem do banco precisa vir do pixabay.com.')
    const r = await fetch(u, { headers: { 'User-Agent': 'site-domingos-painel' } })
    if (!r.ok) throw new ErroControle(502, 'Não foi possível baixar a imagem do Pixabay.')
    return Buffer.from(await r.arrayBuffer())
}

// `imagem` do painel:
//   { biblioteca: '/blog/imagens/x.webp' }                       foto que já existe
//   { pixabay: { url, autor, link } }                            baixa e converte
//   { upload: '<base64>' , nome? }                               foto enviada
// Grava no branch (quando precisa) e devolve { capa, credito }.
export async function prepararCapa(imagem, { nome, categoria, alt, branch }) {
    if (!imagem) return null
    if (imagem.biblioteca) {
        if (!/^\/blog\/imagens\/[a-z0-9-]+\.webp$/.test(imagem.biblioteca)) throw new ErroControle(400, 'Imagem da biblioteca inválida.')
        const lib = JSON.parse((await github.lerArquivo(IMAGENS, branch))?.texto || '[]')
        const reg = lib.find((i) => `/blog/imagens/${i.arquivo}` === imagem.biblioteca)
        return { capa: imagem.biblioteca, credito: reg?.credito ? { autor: reg.credito.autor, link: reg.credito.link, fonte: reg.credito.fonte } : null }
    }
    let original
    let credito = null
    if (imagem.pixabay) {
        original = await baixarPixabay(imagem.pixabay.url)
        credito = { autor: String(imagem.pixabay.autor || '').slice(0, 80), link: String(imagem.pixabay.link || '').slice(0, 300), fonte: 'Pixabay' }
        if (!credito.autor || !/^https:\/\/pixabay\.com\//.test(credito.link)) throw new ErroControle(400, 'Crédito da foto do Pixabay incompleto.')
    } else if (typeof imagem.upload === 'string') {
        original = Buffer.from(imagem.upload.replace(/^data:[^,]*,/, ''), 'base64')
        if (original.length > MAX_IMAGEM) throw new ErroControle(413, 'A foto passa de 3 MB.')
    } else {
        throw new ErroControle(400, 'Imagem inválida.')
    }
    let webp
    try {
        webp = await paraCapa(original)
    } catch {
        throw new ErroControle(400, 'Não foi possível ler a imagem (use JPG, PNG ou WebP).')
    }
    const arquivo = `${slugificar(nome) || 'capa'}-${sufixo()}.webp`
    await github.gravarArquivo(`public/blog/imagens/${arquivo}`, webp, `Blog: capa ${arquivo}`, branch)
    const lib = JSON.parse((await github.lerArquivo(IMAGENS, branch))?.texto || '[]')
    lib.push({ arquivo, categoria, palavrasChave: [], alt: String(alt || '').slice(0, 160), ...(credito ? { credito: { ...credito, licenca: 'Pixabay Content License' } } : {}) })
    await github.gravarArquivo(IMAGENS, JSON.stringify(lib, null, 2) + '\n', `Blog: registra ${arquivo} na biblioteca`, branch)
    return { capa: `/blog/imagens/${arquivo}`, credito }
}

// ── Índice de artigos (api/_lib/blogSlugs.js) ───────────────────────────────

export function indiceCom(entrada, indice = INDICE) {
    const lista = indice.filter((a) => a.slug !== entrada.slug)
    lista.push({
        slug: entrada.slug,
        titulo: entrada.titulo,
        categoria: entrada.categoria,
        publicadoEm: entrada.publicadoEm,
        capa: entrada.capa,
        ...(entrada.credito ? { credito: entrada.credito } : {}),
        ...(entrada.rascunho ? { rascunho: true } : {}),
    })
    return moduloIndice(lista.sort((a, b) => a.slug.localeCompare(b.slug)))
}

// ── Leitura para o painel ───────────────────────────────────────────────────

async function artigoDoPr(pr) {
    const arquivos = await github.arquivosDoPr(pr.number)
    const md = arquivos.find((a) => /^content\/blog\/[^_/][^/]*\.md$/.test(a.filename) && a.status !== 'removed')
    if (!md) return null
    const arq = await github.lerArquivo(md.filename, pr.head.ref)
    if (!arq) return null
    return { caminho: md.filename, texto: arq.texto, artigo: lerArtigo(arq.texto, md.filename.split('/').pop()) }
}

export async function montarFila() {
    const prs = await github.prsAbertosComLabel(LABEL)
    return Promise.all(
        prs.map(async (pr) => {
            const [info, ci, comentarios] = await Promise.all([
                artigoDoPr(pr).catch(() => null),
                github.statusCi(pr.head.sha).catch(() => 'rodando'),
                github.comentarios(pr.number).catch(() => []),
            ])
            const previa = linkPrevia(comentarios)
            const a = info?.artigo
            return {
                pr: pr.number,
                url: pr.html_url,
                titulo: a?.titulo || pr.title,
                slug: a?.slug || null,
                categoria: a?.categoria || 'Pauta',
                resumo: a?.resumo || '',
                criadoEm: dataHora(pr.created_at),
                ci,
                palavras: a?.palavras || 0,
                fontes: a?.fontes.length || 0,
                previa: previa && a ? `${previa}/blog/${a.slug}` : previa || pr.html_url,
                capa: a?.capa ? (previa ? `${previa}${a.capa}` : a.capa) : '',
                duvidas: extrairDuvidas(pr.body || ''),
                autoria: (pr.body || '').includes(MARCA_PAINEL) ? 'equipe' : 'rotina',
                rascunho: Boolean(a?.rascunho),
            }
        })
    )
}

export async function lerPauta(ref = 'main') {
    const arq = await github.lerArquivo(PAUTA, ref)
    const pauta = arq ? JSON.parse(arq.texto) : { temas: [] }
    return pauta
}

export async function montarRotina() {
    const prs = await github.prsRecentesComLabel(LABEL, 8)
    const historico = prs.map((pr) => ({
        em: dataHora(pr.created_at),
        status: pr.merged_at ? 'ok' : pr.state === 'open' ? 'aberto' : 'falhou',
        resultado: `${pr.title} — ${pr.merged_at ? 'publicado' : pr.state === 'open' ? 'aguardando revisão' : 'recusado'}`,
        autoria: (pr.body || '').includes(MARCA_PAINEL) ? 'equipe' : 'rotina',
    }))
    const daRotina = historico.filter((h) => h.autoria === 'rotina')
    return {
        proxima: proximaRotina(),
        frequencia: 'Toda terça-feira, 10h41 (Brasília)',
        ultima: daRotina[0] || null,
        historico,
    }
}

export async function lerParaEditar({ pr, slug }) {
    if (pr) {
        const p = await github.pr(pr)
        if (!p.labels.some((l) => l.name === LABEL) || p.state !== 'open') throw new ErroControle(403, 'Este PR não é do blog ou já foi fechado.')
        const info = await artigoDoPr(p)
        if (!info) throw new ErroControle(404, 'Este PR não tem artigo para editar.')
        return paraEditor(info.artigo, info.texto, { pr: p.number })
    }
    const entrada = INDICE.find((a) => a.slug === slug)
    if (!entrada) throw new ErroControle(404, 'Artigo não encontrado.')
    const caminho = `content/blog/${entrada.publicadoEm}-${entrada.slug}.md`
    const arq = await github.lerArquivo(caminho, 'main')
    if (!arq) throw new ErroControle(404, 'Arquivo do artigo não encontrado no main.')
    return paraEditor(lerArtigo(arq.texto, caminho.split('/').pop()), arq.texto, { slug })
}

function paraEditor(a, texto, origem) {
    return {
        origem,
        slug: a.slug,
        titulo: a.titulo,
        categoria: a.categoria,
        resumo: a.resumo,
        conteudo: texto.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '').trim(),
        capa: a.capa,
        credito: a.credito,
        fontes: a.fontes,
        publicarEm: a.publicadoEm,
        rascunho: a.rascunho,
    }
}

// ── Escrita ─────────────────────────────────────────────────────────────────

async function prDoBlogAberto(numero) {
    const pr = await github.pr(numero)
    if (pr.state !== 'open' || !pr.labels.some((l) => l.name === LABEL)) {
        throw new ErroControle(403, 'Só dá para mexer em PRs abertos do blog (label blog-auto).')
    }
    return pr
}

const corpoPainel = (resumo) =>
    `${MARCA_PAINEL}\nEnviado pelo Painel de Controle do blog.\n\n${resumo}\n\n- [ ] Fatos e datas conferidos\n- [ ] Tom e clareza\n- [ ] Capa adequada\n- [ ] Pode publicar`

// Salvar (rascunho) ou enviar para revisão um artigo escrito/editado no painel.
export async function gravarArtigo({ formulario, imagem, pr, slug, rascunho }) {
    const f = lerFormulario(formulario)
    const hoje = hojeBrasilia()
    let branch
    let caminhoAntigo = null
    let prExistente = null
    let base = null

    if (pr) {
        prExistente = await prDoBlogAberto(pr)
        branch = prExistente.head.ref
        const info = await artigoDoPr(prExistente)
        caminhoAntigo = info?.caminho || null
        base = info?.artigo || null
    } else {
        branch = `blog/painel-${hoje}-${slugificar(f.titulo).slice(0, 40)}-${sufixo()}`
        await github.criarBranch(branch, await github.shaDoBranch('main'))
        if (slug) {
            const entrada = INDICE.find((a) => a.slug === slug)
            if (!entrada) throw new ErroControle(404, 'Artigo não encontrado.')
            caminhoAntigo = `content/blog/${entrada.publicadoEm}-${entrada.slug}.md`
            base = lerArtigo((await github.lerArquivo(caminhoAntigo, 'main')).texto, caminhoAntigo.split('/').pop())
        }
    }

    const slugFinal = base?.slug || slugificar(f.titulo)
    const publicadoEm = slug ? base.publicadoEm : f.publicarEm || base?.publicadoEm || hoje
    const capaNova = await prepararCapa(imagem, { nome: slugFinal, categoria: f.categoria, alt: f.titulo, branch })
    const campos = {
        slug: slugFinal,
        titulo: f.titulo,
        resumo: f.resumo,
        categoria: f.categoria,
        publicadoEm,
        atualizadoEm: slug ? hoje : undefined,
        destaque: base?.destaque,
        rascunho: Boolean(rascunho),
        capa: capaNova?.capa || base?.capa || '',
        credito: capaNova ? capaNova.credito : base?.credito || null,
        fontes: f.fontes.map((x) => ({ ...x, consultadoEm: x.consultadoEm || hoje })),
    }
    const texto = montarMarkdown(campos, f.conteudo)
    const arquivo = `${publicadoEm}-${slugFinal}.md`
    // Artigo ainda em PR com data nova: o nome do arquivo acompanha a data.
    const caminho = caminhoAntigo && (slug || caminhoAntigo.endsWith(`/${arquivo}`)) ? caminhoAntigo : `content/blog/${arquivo}`

    const imagens = JSON.parse((await github.lerArquivo(IMAGENS, branch))?.texto || '[]')
    const { erros, avisos } = validarArtigo(texto, caminho.split('/').pop(), { hoje, imagens })
    if (!rascunho && erros.length) throw new ErroControle(422, 'O artigo ainda não passa no validador.', erros)

    await github.gravarArquivo(caminho, texto, `Blog: ${rascunho ? 'rascunho' : 'artigo'} "${f.titulo}" (painel)`, branch)
    if (caminhoAntigo && caminhoAntigo !== caminho) await github.removerArquivo(caminhoAntigo, 'Blog: renomeia arquivo pela nova data', branch)
    await github.gravarArquivo('api/_lib/blogSlugs.js', indiceCom(campos), 'Blog: atualiza índice de artigos', branch)

    if (prExistente) {
        await github.comentar(prExistente.number, `Texto atualizado pelo Painel de Controle.${avisos.length ? `\n\nAvisos do validador:\n${avisos.map((a) => `- ${a}`).join('\n')}` : ''}`)
        return { mensagem: 'Alterações salvas no PR.', pr: prExistente.number, avisos }
    }
    const novo = await github.criarPr({
        titulo: `${rascunho ? '[Rascunho] ' : ''}Blog: ${f.titulo}`,
        corpo: corpoPainel(slug ? `Edição do artigo publicado \`${slug}\`.` : `Artigo novo escrito pela equipe (${f.categoria}).`),
        head: branch,
    })
    return { mensagem: rascunho ? 'Rascunho salvo. Ele aparece na fila de revisão.' : 'Enviado para a fila de revisão.', pr: novo.number, avisos }
}

export async function trocarCapa({ pr, slug, imagem }) {
    if (pr) {
        const p = await prDoBlogAberto(pr)
        const info = await artigoDoPr(p)
        if (!info) throw new ErroControle(404, 'Este PR não tem artigo.')
        const capa = await prepararCapa(imagem, { nome: info.artigo.slug, categoria: info.artigo.categoria, alt: info.artigo.titulo, branch: p.head.ref })
        const campos = { ...info.artigo, capa: capa.capa, credito: capa.credito }
        await github.gravarArquivo(info.caminho, montarMarkdown(campos, paraEditor(info.artigo, info.texto, {}).conteudo), 'Blog: troca a capa (painel)', p.head.ref)
        await github.gravarArquivo('api/_lib/blogSlugs.js', indiceCom(campos), 'Blog: atualiza índice de artigos', p.head.ref)
        return { mensagem: 'Capa trocada no PR.' }
    }
    const atual = await lerParaEditar({ slug })
    return gravarArtigo({
        formulario: { ...atual, publicarEm: atual.publicarEm },
        imagem,
        slug,
        rascunho: false,
    }).then((r) => ({ ...r, mensagem: 'Troca de capa enviada para a fila de revisão.' }))
}

export async function publicar({ pr }) {
    const p = await prDoBlogAberto(pr)
    const ci = await github.statusCi(p.head.sha)
    if (ci !== 'ok') throw new ErroControle(409, ci === 'rodando' ? 'As verificações ainda estão rodando. Tente em alguns minutos.' : 'As verificações falharam: corrija antes de publicar.')
    const data = (await artigoDoPr(p).catch(() => null))?.artigo?.publicadoEm
    if (p.draft) await github.marcarPronto(p.node_id)
    await github.merge(p.number, p.head.sha)
    if (data && data > hojeBrasilia()) {
        return { mensagem: `Aprovado e agendado: o artigo aparece no site em ${data.split('-').reverse().join('/')}.` }
    }
    return { mensagem: 'Publicado. O site atualiza em alguns minutos.' }
}

export async function pedirAjuste({ pr, texto }) {
    const t = typeof texto === 'string' ? texto.trim().slice(0, 2000) : ''
    if (!t) throw new ErroControle(400, 'Descreva o ajuste.')
    await prDoBlogAberto(pr)
    await github.comentar(pr, `**Pedido de ajuste (Painel de Controle):**\n\n${t}`)
    return { mensagem: 'Pedido enviado. A rotina ajusta na próxima execução.' }
}

export async function recusar({ pr, motivo }) {
    const p = await prDoBlogAberto(pr)
    const info = await artigoDoPr(p).catch(() => null)
    await github.comentar(p.number, `Recusado pelo Painel de Controle.${motivo ? `\n\nMotivo: ${String(motivo).slice(0, 1000)}` : ''}`)
    await github.fechar(p.number)
    if (info?.artigo?.slug) {
        await alterarPauta((pauta) => {
            const t = pauta.temas.find((x) => x.slug === info.artigo.slug && x.status !== 'publicado')
            if (t) {
                t.status = 'descartado'
                t.observacoes = [t.observacoes, 'Recusado no painel.'].filter(Boolean).join(' ')
            }
        }, `pauta: recusa "${info.artigo.titulo}"`)
    }
    return { mensagem: 'Recusado.' }
}

export async function despublicar({ slug }) {
    const atual = await lerParaEditar({ slug })
    return gravarArtigo({ formulario: atual, slug, rascunho: true }).then((r) => ({
        ...r,
        mensagem: 'Pedido para tirar do ar enviado à fila de revisão: publique esse PR para confirmar.',
    }))
}

// Mudanças na pauta vão direto para o main (só content/blog/pauta.json).
export async function alterarPauta(mudar, mensagem) {
    const pauta = await lerPauta('main')
    mudar(pauta)
    await github.gravarArquivo(PAUTA, JSON.stringify(pauta, null, 2) + '\n', mensagem, 'main')
    return pauta
}

export async function acaoPauta({ acao, id, tema, categoria, slug }) {
    if (acao === 'adicionar-tema') {
        const t = typeof tema === 'string' ? tema.trim().slice(0, 200) : ''
        if (!t || !CATEGORIAS.includes(categoria)) throw new ErroControle(400, 'Informe o tema e uma categoria válida.')
        await alterarPauta((p) => {
            const base = slugificar(t).slice(0, 40) || 'tema'
            let novoId = base
            for (let n = 2; p.temas.some((x) => x.id === novoId); n++) novoId = `${base}-${n}`
            const pos = p.temas.findIndex((x) => x.status === 'fila')
            const item = { id: novoId, tema: t, categoria, prioridade: 'media', status: 'fila', origem: 'equipe' }
            if (pos < 0) p.temas.push(item)
            else p.temas.splice(pos, 0, item)
        }, `pauta: adiciona "${t}"`)
        return { mensagem: 'Tema adicionado no topo da fila.' }
    }
    if (acao === 'atualizar') {
        const entrada = INDICE.find((a) => a.slug === slug)
        if (!entrada) throw new ErroControle(404, 'Artigo não encontrado.')
        await alterarPauta((p) => {
            p.temas.unshift({ id: `atualizar-${slug}`.slice(0, 60) + `-${sufixo()}`, tema: `Atualizar: ${entrada.titulo}`, categoria: entrada.categoria, prioridade: 'alta', status: 'atualizacao', origem: 'equipe', slug })
        }, `pauta: pede atualização de "${entrada.titulo}"`)
        return { mensagem: 'Pedido de atualização entrou na pauta. A rotina faz na próxima execução.' }
    }
    const fila = (p) => p.temas.filter((x) => x.status === 'fila')
    await alterarPauta((p) => {
        const t = p.temas.find((x) => x.id === id)
        if (!t) throw new ErroControle(404, 'Tema não encontrado.')
        if (acao === 'descartar') {
            if (!['fila', 'atualizacao'].includes(t.status)) throw new ErroControle(409, 'Só dá para descartar temas na fila ou pedidos de atualização.')
            t.status = 'descartado'
            return
        }
        const naFila = fila(p)
        const i = naFila.indexOf(t)
        const j = acao === 'subir' ? i - 1 : i + 1
        if (i < 0 || j < 0 || j >= naFila.length) return
        const a = p.temas.indexOf(naFila[i])
        const b = p.temas.indexOf(naFila[j])
        ;[p.temas[a], p.temas[b]] = [p.temas[b], p.temas[a]]
    }, `pauta: ${acao} "${id}"`)
    return { mensagem: 'Pauta atualizada.' }
}

// ── Busca de imagens (Pixabay) ──────────────────────────────────────────────

export async function buscarImagens(termo) {
    const t = typeof termo === 'string' ? termo.trim().slice(0, 100) : ''
    if (!t) throw new ErroControle(400, 'Digite o que buscar.')
    if (!process.env.PIXABAY_API_KEY) throw new ErroControle(503, 'Busca no Pixabay não configurada (PIXABAY_API_KEY).')
    const params = new URLSearchParams({ key: process.env.PIXABAY_API_KEY, q: t, lang: 'pt', image_type: 'photo', orientation: 'horizontal', safesearch: 'true', min_width: '1200', per_page: '24' })
    const r = await fetch(`https://pixabay.com/api/?${params}`, { headers: { 'User-Agent': 'site-domingos-painel' } })
    if (!r.ok) throw new ErroControle(502, 'A busca no Pixabay falhou.')
    const d = await r.json()
    return {
        fotos: (d.hits || []).map((h) => ({ id: h.id, url: h.webformatURL, original: h.largeImageURL, autor: h.user, link: h.pageURL })),
    }
}
