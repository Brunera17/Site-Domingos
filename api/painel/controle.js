// Painel de Controle do blog. GET: fila de revisão, publicados, pauta, rotina
// e biblioteca de imagens (ou ?editar=pr:N / ?editar=<slug> para o editor).
// POST { acao, ... }: publicar, ajuste, recusar, enviar-revisao,
// salvar-rascunho, trocar-capa, despublicar, atualizar, adicionar-tema,
// subir, descer, descartar, buscar-imagens. Regras em api/_lib/blogControle.js.

import { agruparDia, chaveDia, ultimosDias } from '../_lib/analytics.js'
import {
    acaoPauta, buscarImagens, despublicar, ErroControle, gravarArtigo, hojeBrasilia, lerParaEditar, lerPauta, montarFila,
    montarRotina, pedirAjuste, publicar, recusar, trocarCapa,
} from '../_lib/blogControle.js'
import { calcularBlog } from '../_lib/blogMetricas.js'
import INDICE from '../_lib/blogSlugs.js'
import { ErroGithub, github, githubConfigurado } from '../_lib/github.js'
import { autenticado } from '../_lib/painelAuth.js'
import { isRedisConfigured, pipeline } from '../_lib/redis.js'
import { excedeuLimite } from '../_lib/seguranca.js'
import { CATEGORIAS } from '../../src/data/categoriasBlog.js'

async function metricas30Dias() {
    if (!isRedisConfigured()) return {}
    const dias = ultimosDias(60)
    const r = await pipeline(dias.map((d) => ['HGETALL', chaveDia(d)]))
    return Object.fromEntries(calcularBlog(r.map(agruparDia), dias, 30).posts.map((p) => [p.slug, p]))
}

async function imagensDaBiblioteca() {
    const arq = await github.lerArquivo('public/blog/imagens/imagens.json', 'main')
    return (arq ? JSON.parse(arq.texto) : []).map((i) => ({
        id: i.arquivo,
        url: `/blog/imagens/${i.arquivo}`,
        nome: i.alt || i.arquivo,
        categoria: i.categoria,
        ...(i.credito ? { credito: i.credito } : {}),
    }))
}

async function visaoGeral() {
    const [fila, pauta, rotina, imagens, m] = await Promise.all([
        montarFila(),
        lerPauta(),
        montarRotina(),
        imagensDaBiblioteca(),
        metricas30Dias().catch(() => ({})),
    ])
    const hoje = hojeBrasilia()
    const publicados = INDICE.filter((a) => !a.rascunho)
        .map((a) => ({
            agendado: a.publicadoEm > hoje,
            slug: a.slug,
            titulo: a.titulo,
            categoria: a.categoria,
            publicadoEm: a.publicadoEm.split('-').reverse().join('/'),
            capa: a.capa,
            credito: a.credito || null,
            vistas: m[a.slug]?.vistas || 0,
            contatos: m[a.slug]?.contatos || 0,
        }))
        .sort((x, y) => y.publicadoEm.split('/').reverse().join('').localeCompare(x.publicadoEm.split('/').reverse().join('')))
    return { categorias: CATEGORIAS, fila, publicados, pauta: pauta.temas, rotina, imagens }
}

const ACOES = {
    publicar: (b) => publicar({ pr: b.pr }),
    ajuste: (b) => pedirAjuste({ pr: b.pr, texto: b.texto }),
    recusar: (b) => recusar({ pr: b.pr, motivo: b.motivo }),
    'enviar-revisao': (b) => gravarArtigo({ formulario: b.artigo, imagem: b.imagem, pr: b.pr, slug: b.slug, rascunho: false }),
    'salvar-rascunho': (b) => gravarArtigo({ formulario: b.artigo, imagem: b.imagem, pr: b.pr, slug: b.slug, rascunho: true }),
    'trocar-capa': (b) => trocarCapa({ pr: b.pr, slug: b.slug, imagem: b.imagem }),
    despublicar: (b) => despublicar({ slug: b.slug }),
    atualizar: (b) => acaoPauta({ acao: 'atualizar', slug: b.slug }),
    'adicionar-tema': (b) => acaoPauta({ acao: 'adicionar-tema', tema: b.tema, categoria: b.categoria }),
    subir: (b) => acaoPauta({ acao: 'subir', id: b.id }),
    descer: (b) => acaoPauta({ acao: 'descer', id: b.id }),
    descartar: (b) => acaoPauta({ acao: 'descartar', id: b.id }),
    'buscar-imagens': (b) => buscarImagens(b.termo),
}

function responderErro(res, error) {
    if (error instanceof ErroControle) return res.status(error.status).json({ error: error.message, detalhes: error.detalhes })
    if (error instanceof ErroGithub) {
        console.error('GitHub:', error.status, error.message)
        if (error.status === 401 || error.status === 403) return res.status(502).json({ error: 'O token do GitHub não tem permissão para isso (GITHUB_TOKEN_BLOG).' })
        if (error.status === 405 || error.status === 409 || error.status === 422) return res.status(409).json({ error: `O GitHub recusou: ${error.message}` })
        return res.status(502).json({ error: 'Falha ao falar com o GitHub.' })
    }
    console.error('Falha no controle do blog:', error)
    return res.status(500).json({ error: 'Não foi possível concluir.' })
}

export default async function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store')
    if (!['GET', 'POST'].includes(req.method)) {
        res.setHeader('Allow', 'GET, POST')
        return res.status(405).json({ error: 'Método não permitido.' })
    }
    if (!autenticado(req)) return res.status(401).json({ error: 'Sessão expirada. Entre novamente.' })
    if (!githubConfigurado()) return res.status(503).json({ error: 'Controle do blog não configurado no servidor (GITHUB_TOKEN_BLOG).', naoConfigurado: true })

    try {
        if (req.method === 'GET') {
            const editar = typeof req.query?.editar === 'string' ? req.query.editar : ''
            if (editar) {
                const pr = editar.match(/^pr:(\d{1,6})$/)?.[1]
                if (!pr && !/^[a-z0-9-]{1,80}$/.test(editar)) return res.status(400).json({ error: 'Parâmetro inválido.' })
                return res.status(200).json(await lerParaEditar(pr ? { pr: Number(pr) } : { slug: editar }))
            }
            return res.status(200).json(await visaoGeral())
        }

        if (await excedeuLimite(req, 'controle-blog', { max: 120, janelaS: 3600 })) {
            return res.status(429).json({ error: 'Muitas ações seguidas. Aguarde um pouco.' })
        }
        const corpo = req.body || {}
        const acao = ACOES[corpo.acao]
        if (!acao) return res.status(400).json({ error: 'Ação desconhecida.' })
        if (corpo.pr !== undefined && !(Number.isInteger(corpo.pr) && corpo.pr > 0)) return res.status(400).json({ error: 'PR inválido.' })
        if (corpo.slug !== undefined && !/^[a-z0-9-]{1,80}$/.test(String(corpo.slug))) return res.status(400).json({ error: 'Artigo inválido.' })
        return res.status(200).json(await acao(corpo))
    } catch (error) {
        return responderErro(res, error)
    }
}
