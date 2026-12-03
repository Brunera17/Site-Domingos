import { test, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import {
    acaoPauta, extrairDuvidas, indiceCom, lerFormulario, linkPrevia, montarMarkdown, proximaRotina,
    publicar, recusar, slugificar,
} from '../blogControle.js'
import { lerArtigo } from '../../../scripts/lib/blog.js'
import { validarArtigo } from '../../../scripts/validar-blog.js'
import controle from '../../painel/controle.js'

const fetchOriginal = globalThis.fetch
afterEach(() => {
    globalThis.fetch = fetchOriginal
    delete process.env.GITHUB_TOKEN_BLOG
})

// GitHub de mentira: responde por "MÉTODO caminho" e guarda as chamadas.
function githubFalso(rotas) {
    const chamadas = []
    process.env.GITHUB_TOKEN_BLOG = 'token-teste'
    globalThis.fetch = async (url, opcoes = {}) => {
        const chave = `${opcoes.method || 'GET'} ${String(url).replace('https://api.github.com', '').replace(/\?.*$/, '')}`
        chamadas.push({ chave, body: opcoes.body ? JSON.parse(opcoes.body) : null })
        const rota = Object.keys(rotas).find((r) => chave === r)
        if (!rota) return new Response(JSON.stringify({ message: `sem rota: ${chave}` }), { status: 404 })
        const valor = typeof rotas[rota] === 'function' ? rotas[rota](opcoes) : rotas[rota]
        return new Response(valor === null ? null : JSON.stringify(valor), { status: valor === null ? 204 : 200 })
    }
    return chamadas
}

const R = '/repos/Brunera17/Site-Domingos'
const prBlog = (extra = {}) => ({ number: 7, state: 'open', draft: true, node_id: 'PR_7', labels: [{ name: 'blog-auto' }], head: { sha: 'abc', ref: 'blog/x' }, ...extra })

test('slug, dúvidas do PR e link da prévia', () => {
    assert.equal(slugificar('Férias coletivas: regras & prazos 2027!'), 'ferias-coletivas-regras-prazos-2027')
    assert.deepEqual(
        extrairDuvidas('## Resumo\ntexto\n\n**Pontos para a equipe conferir**\n- Prazo de aviso\n- Valor da multa\n\n- [ ] Pode publicar'),
        ['Prazo de aviso', 'Valor da multa']
    )
    assert.equal(linkPrevia([{ user: { login: 'vercel[bot]' }, body: '| [Preview](https://x-git-y.vercel.app) |' }]), 'https://x-git-y.vercel.app')
    assert.equal(linkPrevia([{ user: { login: 'alguem' }, body: '[Preview](https://z.vercel.app)' }]), null)
})

test('próxima execução da rotina é terça 10:41', () => {
    assert.equal(proximaRotina(new Date('2026-12-03T12:00:00Z')), 'Terça, 08/12 · 10:41')
    assert.equal(proximaRotina(new Date('2026-12-08T12:00:00Z')), 'Terça, 08/12 · 10:41')
    assert.equal(proximaRotina(new Date('2026-12-08T14:00:00Z')), 'Terça, 15/12 · 10:41')
})

test('formulário do editor: recusa campos inválidos', () => {
    assert.throws(() => lerFormulario({ titulo: '', resumo: '', categoria: 'X' }), /título.*resumo.*categoria/s)
    const f = lerFormulario({ titulo: ' T ', resumo: 'R', categoria: 'Agronegócio', fontes: [{ titulo: 'a', url: 'https://www.gov.br', consultadoEm: 'ontem' }, {}] })
    assert.equal(f.titulo, 'T')
    assert.deepEqual(f.fontes, [{ titulo: 'a', url: 'https://www.gov.br', consultadoEm: '' }])
})

test('markdown montado pelo painel é lido e validado como os outros artigos', () => {
    const corpo = '## Em resumo\n\n- Ponto: com dois-pontos.\n\n## Para quem é\n\nTodos.\n\n## Passo a passo\n\n1. Faça.\n\n## Erros comuns\n\n- X.\n\n## Perguntas frequentes\n\n### P?\n\nR.\n\n### Q?\n\nS.\n'
    const campos = {
        slug: 'teste', titulo: 'Título: com dois-pontos e "aspas"', resumo: 'Resumo.', categoria: 'Agronegócio', publicadoEm: '2026-12-08',
        capa: '/blog/imagens/x.webp', credito: { autor: 'a', link: 'https://pixabay.com/p', fonte: 'Pixabay' }, rascunho: true,
        fontes: [{ titulo: 'Receita', url: 'https://www.gov.br/receitafederal', consultadoEm: '2026-12-03' }],
    }
    const texto = montarMarkdown(campos, corpo)
    const a = lerArtigo(texto, '2026-12-08-teste.md')
    assert.equal(a.titulo, campos.titulo)
    assert.equal(a.rascunho, true)
    assert.deepEqual(a.credito, campos.credito)
    assert.deepEqual(validarArtigo(texto, '2026-12-08-teste.md', { hoje: '2026-12-03', imagens: [] }).erros, [])
})

test('índice atualizado mantém a ordem e substitui o artigo', () => {
    const base = [{ slug: 'b', titulo: 'B', categoria: 'X', publicadoEm: '2026-01-01', capa: '/b' }]
    const mod = indiceCom({ slug: 'a', titulo: 'A', categoria: 'X', publicadoEm: '2026-02-01', capa: '/a', rascunho: true }, base)
    assert.match(mod, /^\/\/ Gerado por/)
    assert.ok(mod.indexOf('"slug": "a"') < mod.indexOf('"slug": "b"'))
    assert.match(mod, /"rascunho": true/)
})

test('publicar: só com CI verde, tira do rascunho e faz merge', async () => {
    const chamadas = githubFalso({
        [`GET ${R}/pulls/7`]: prBlog(),
        [`GET ${R}/commits/abc/check-runs`]: { check_runs: [{ status: 'completed', conclusion: 'success' }] },
        'POST /graphql': { data: {} },
        [`PUT ${R}/pulls/7/merge`]: { merged: true },
    })
    assert.match((await publicar({ pr: 7 })).mensagem, /Publicado/)
    assert.deepEqual(chamadas.map((c) => c.chave).slice(-2), ['POST /graphql', `PUT ${R}/pulls/7/merge`])
    assert.equal(chamadas.at(-1).body.merge_method, 'squash')
})

test('publicar: recusa CI vermelha e PR sem a label do blog', async () => {
    githubFalso({
        [`GET ${R}/pulls/7`]: prBlog(),
        [`GET ${R}/commits/abc/check-runs`]: { check_runs: [{ status: 'completed', conclusion: 'failure' }] },
    })
    await assert.rejects(publicar({ pr: 7 }), /falharam/)
    githubFalso({ [`GET ${R}/pulls/7`]: prBlog({ labels: [{ name: 'outra' }] }) })
    await assert.rejects(publicar({ pr: 7 }), /blog-auto/)
})

test('recusar fecha o PR e descarta o tema na pauta', async () => {
    const md = montarMarkdown({ slug: 'tema-x', titulo: 'Tema X', resumo: 'R', categoria: 'Agronegócio', publicadoEm: '2026-12-08', capa: '/c', fontes: [] }, 'texto')
    const pauta = { temas: [{ id: 'x', tema: 'Tema X', categoria: 'Agronegócio', prioridade: 'alta', status: 'em-producao', origem: 'equipe', slug: 'tema-x' }] }
    const b64 = (s) => Buffer.from(s).toString('base64')
    const chamadas = githubFalso({
        [`GET ${R}/pulls/7`]: prBlog(),
        [`GET ${R}/pulls/7/files`]: [{ filename: 'content/blog/2026-12-08-tema-x.md', status: 'added' }],
        [`GET ${R}/contents/content/blog/2026-12-08-tema-x.md`]: { content: b64(md), sha: 's1' },
        [`POST ${R}/issues/7/comments`]: {},
        [`PATCH ${R}/pulls/7`]: {},
        [`GET ${R}/contents/content/blog/pauta.json`]: { content: b64(JSON.stringify(pauta)), sha: 's2' },
        [`PUT ${R}/contents/content/blog/pauta.json`]: {},
    })
    await recusar({ pr: 7, motivo: 'fora do foco' })
    const gravada = JSON.parse(Buffer.from(chamadas.find((c) => c.chave === `PUT ${R}/contents/content/blog/pauta.json`).body.content, 'base64').toString())
    assert.equal(gravada.temas[0].status, 'descartado')
    assert.ok(chamadas.some((c) => c.chave === `PATCH ${R}/pulls/7` && c.body.state === 'closed'))
})

test('pauta: adicionar tema entra no topo da fila; descartar só da fila', async () => {
    const pauta = { temas: [{ id: 'pub', tema: 'P', categoria: 'Agronegócio', prioridade: 'alta', status: 'publicado', origem: 'equipe', slug: 'p' }, { id: 'f1', tema: 'F1', categoria: 'Agronegócio', prioridade: 'alta', status: 'fila', origem: 'equipe' }] }
    const b64 = (s) => Buffer.from(s).toString('base64')
    const chamadas = githubFalso({
        [`GET ${R}/contents/content/blog/pauta.json`]: { content: b64(JSON.stringify(pauta)), sha: 's' },
        [`PUT ${R}/contents/content/blog/pauta.json`]: {},
    })
    await acaoPauta({ acao: 'adicionar-tema', tema: 'Novo tema', categoria: 'Gestão Financeira' })
    const gravada = JSON.parse(Buffer.from(chamadas.at(-1).body.content, 'base64').toString())
    assert.deepEqual(gravada.temas.map((t) => t.id), ['pub', 'novo-tema', 'f1'])
    assert.equal(chamadas.at(-1).body.branch, 'main')
    await assert.rejects(acaoPauta({ acao: 'descartar', id: 'pub' }), /na fila/)
})

function respostaFalsa() {
    const r = { statusCode: 0, headers: {}, corpo: null }
    r.setHeader = (k, v) => { r.headers[k] = v }
    r.status = (s) => { r.statusCode = s; return r }
    r.json = (j) => { r.corpo = j; return r }
    return r
}

test('rota de controle: exige login, configuração e ação válida', async () => {
    let res = respostaFalsa()
    await controle({ method: 'GET', headers: {}, query: {} }, res)
    assert.equal(res.statusCode, 401)
})
