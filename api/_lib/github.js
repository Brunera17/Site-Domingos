// Cliente mínimo da API do GitHub para o Painel de Controle do blog (só no
// servidor). Usa um token fine-grained restrito ao repositório do site
// (GITHUB_TOKEN_BLOG: Contents, Pull requests e Issues de leitura e escrita;
// Checks de leitura, para saber se a CI passou).
// Nunca é chamado do navegador.

const API = 'https://api.github.com'

export function repositorio() {
    return process.env.GITHUB_REPO || 'Brunera17/Site-Domingos'
}

export function githubConfigurado() {
    return Boolean(process.env.GITHUB_TOKEN_BLOG)
}

export class ErroGithub extends Error {
    constructor(status, mensagem) {
        super(mensagem)
        this.status = status
    }
}

async function chamar(caminho, { method = 'GET', body } = {}) {
    const r = await fetch(caminho.startsWith('http') ? caminho : `${API}${caminho}`, {
        method,
        headers: {
            Authorization: `Bearer ${process.env.GITHUB_TOKEN_BLOG}`,
            Accept: 'application/vnd.github+json',
            'X-GitHub-Api-Version': '2022-11-28',
            'User-Agent': 'site-domingos-painel',
            ...(body ? { 'Content-Type': 'application/json' } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
    })
    if (r.status === 204) return null
    const json = await r.json().catch(() => ({}))
    if (!r.ok) throw new ErroGithub(r.status, json.message || `GitHub respondeu ${r.status}`)
    return json
}

const repo = (resto) => `/repos/${repositorio()}${resto}`
const caminhoArquivo = (p) => p.split('/').map(encodeURIComponent).join('/')

export const github = {
    async shaDoBranch(branch = 'main') {
        const ref = await chamar(repo(`/git/ref/heads/${encodeURIComponent(branch)}`))
        return ref.object.sha
    },

    async criarBranch(nome, deSha) {
        await chamar(repo('/git/refs'), { method: 'POST', body: { ref: `refs/heads/${nome}`, sha: deSha } })
    },

    // Devolve { texto, sha } ou null se o arquivo não existe nesse branch.
    async lerArquivo(caminho, ref = 'main') {
        try {
            const r = await chamar(repo(`/contents/${caminhoArquivo(caminho)}?ref=${encodeURIComponent(ref)}`))
            return { texto: Buffer.from(r.content, 'base64').toString('utf8'), sha: r.sha }
        } catch (e) {
            if (e.status === 404) return null
            throw e
        }
    },

    // `conteudo`: string (texto) ou Buffer (binário). Cria ou atualiza.
    async gravarArquivo(caminho, conteudo, mensagem, branch) {
        const atual = await this.lerArquivoSha(caminho, branch)
        const base64 = Buffer.isBuffer(conteudo) ? conteudo.toString('base64') : Buffer.from(conteudo, 'utf8').toString('base64')
        await chamar(repo(`/contents/${caminhoArquivo(caminho)}`), {
            method: 'PUT',
            body: { message: mensagem, content: base64, branch, ...(atual ? { sha: atual } : {}) },
        })
    },

    async removerArquivo(caminho, mensagem, branch) {
        const sha = await this.lerArquivoSha(caminho, branch)
        if (!sha) return
        await chamar(repo(`/contents/${caminhoArquivo(caminho)}`), { method: 'DELETE', body: { message: mensagem, sha, branch } })
    },

    async lerArquivoSha(caminho, ref) {
        try {
            const r = await chamar(repo(`/contents/${caminhoArquivo(caminho)}?ref=${encodeURIComponent(ref)}`))
            return r.sha
        } catch (e) {
            if (e.status === 404) return null
            throw e
        }
    },

    async prsAbertosComLabel(label) {
        const issues = await chamar(repo(`/issues?labels=${encodeURIComponent(label)}&state=open&per_page=50`))
        return Promise.all(issues.filter((i) => i.pull_request).map((i) => this.pr(i.number)))
    },

    async prsRecentesComLabel(label, quantidade = 8) {
        const issues = await chamar(repo(`/issues?labels=${encodeURIComponent(label)}&state=all&per_page=${quantidade}&sort=created&direction=desc`))
        return Promise.all(issues.filter((i) => i.pull_request).map((i) => this.pr(i.number)))
    },

    pr(numero) {
        return chamar(repo(`/pulls/${Number(numero)}`))
    },

    arquivosDoPr(numero) {
        return chamar(repo(`/pulls/${Number(numero)}/files?per_page=100`))
    },

    comentarios(numero) {
        return chamar(repo(`/issues/${Number(numero)}/comments?per_page=100`))
    },

    // 'ok' (tudo verde), 'falhou' (algo vermelho) ou 'rodando'.
    async statusCi(sha) {
        const r = await chamar(repo(`/commits/${sha}/check-runs?per_page=100`))
        const runs = r.check_runs || []
        if (runs.some((c) => c.status === 'completed' && !['success', 'skipped', 'neutral'].includes(c.conclusion))) return 'falhou'
        if (runs.length === 0 || runs.some((c) => c.status !== 'completed')) return 'rodando'
        return 'ok'
    },

    async criarPr({ titulo, corpo, head, draft = true, labels = ['blog-auto'] }) {
        const pr = await chamar(repo('/pulls'), { method: 'POST', body: { title: titulo, body: corpo, head, base: 'main', draft } })
        if (labels.length) await chamar(repo(`/issues/${pr.number}/labels`), { method: 'POST', body: { labels } })
        return pr
    },

    comentar(numero, texto) {
        return chamar(repo(`/issues/${Number(numero)}/comments`), { method: 'POST', body: { body: texto } })
    },

    fechar(numero) {
        return chamar(repo(`/pulls/${Number(numero)}`), { method: 'PATCH', body: { state: 'closed' } })
    },

    // Tirar do rascunho só existe na API GraphQL.
    async marcarPronto(nodeId) {
        const r = await chamar(`${API}/graphql`, {
            method: 'POST',
            body: {
                query: 'mutation($id: ID!) { markPullRequestReadyForReview(input: { pullRequestId: $id }) { pullRequest { isDraft } } }',
                variables: { id: nodeId },
            },
        })
        if (r?.errors?.length) throw new ErroGithub(422, r.errors[0].message)
    },

    merge(numero, sha) {
        return chamar(repo(`/pulls/${Number(numero)}/merge`), { method: 'PUT', body: { merge_method: 'squash', sha } })
    },
}
