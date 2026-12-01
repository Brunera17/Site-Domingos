// Leitura dos artigos do blog (content/blog/*.md). Usado no build (plugin do
// Vite em vite.config.js), nos scripts de sitemap/RSS/índice e nos testes.
// O navegador recebe só o resultado já convertido: nenhum leitor de Markdown
// ou YAML vai para o site.
//
// Formato de cada arquivo:
//   ---
//   slug: mei-novo-teto-110-mil-2027
//   titulo: "..."
//   resumo: "..."
//   categoria: "MEI e Simples Nacional"
//   publicadoEm: 2026-12-01
//   atualizadoEm: 2026-12-01      (opcional)
//   capa: /blog/imagens/arquivo.webp
//   credito: { autor, link, fonte } (opcional, para fotos de banco de imagens)
//   fontes: [{ titulo, url, consultadoEm }]
//   rascunho: true                  (opcional: não aparece no site)
//   destaque: true                  (opcional: fica em destaque no topo do blog)
//   ---
//   Texto em Markdown.
//
// Não existe campo de autor: todo artigo é assinado pela Equipe Domingos.

import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { Marked } from 'marked'
import { parse as parseYaml } from 'yaml'

export const PASTA_ARTIGOS = 'content/blog'
const PALAVRAS_POR_MINUTO = 200

const escapar = (t) =>
    String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

// HTML escrito à mão dentro do Markdown nunca vai para a página: é mostrado
// como texto. Links externos abrem em outra aba.
const marked = new Marked({
    gfm: true,
    renderer: {
        html({ text }) {
            return escapar(text)
        },
        heading({ tokens, depth, text }) {
            if (depth === 2 && text.trim().toLowerCase() === 'em resumo') {
                return '<h2 class="em-resumo">Em resumo</h2>\n'
            }
            return `<h${depth}>${this.parser.parseInline(tokens)}</h${depth}>\n`
        },
        link({ href, title, tokens }) {
            const texto = this.parser.parseInline(tokens)
            const externo = /^https?:\/\//.test(href)
            const t = title ? ` title="${escapar(title)}"` : ''
            return externo
                ? `<a href="${escapar(href)}"${t} target="_blank" rel="noopener noreferrer">${texto}</a>`
                : `<a href="${escapar(href)}"${t}>${texto}</a>`
        },
    },
})

function separar(texto) {
    const m = texto.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/)
    if (!m) throw new Error('arquivo sem cabeçalho (bloco entre ---)')
    return { cabecalho: parseYaml(m[1]) || {}, corpo: m[2].trim() }
}

// O YAML transforma 2026-12-01 em Date; aqui tudo vira texto AAAA-MM-DD.
function dataIso(v) {
    if (v == null || v === '') return null
    if (v instanceof Date) return v.toISOString().slice(0, 10)
    const s = String(v)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) throw new Error(`data inválida: ${s}`)
    return s
}

// Perguntas frequentes: cada "### Pergunta?" depois de "## Perguntas
// frequentes", com o parágrafo seguinte como resposta (vira FAQPage no Google).
function extrairFaq(corpo) {
    const i = corpo.search(/^## Perguntas frequentes\s*$/im)
    if (i < 0) return []
    const trecho = corpo.slice(i).split(/^## (?!Perguntas frequentes)/m)[0]
    const faq = []
    for (const bloco of trecho.split(/^### /m).slice(1)) {
        const [pergunta, ...resto] = bloco.split('\n')
        const resposta = resto.join('\n').trim().split(/\n\s*\n/)[0]?.trim()
        if (pergunta.trim() && resposta) faq.push({ pergunta: pergunta.trim(), resposta: resposta.replace(/\s+/g, ' ') })
    }
    return faq
}

function contarPalavras(corpo) {
    return corpo
        .split('\n')
        .filter((l) => !l.trim().startsWith('#'))
        .join(' ')
        .split(/\s+/)
        .filter((p) => /\p{L}/u.test(p)).length
}

export function lerArtigo(texto, arquivo = '') {
    try {
        const { cabecalho: c, corpo } = separar(texto)
        for (const campo of ['slug', 'titulo', 'resumo', 'categoria', 'publicadoEm']) {
            if (!c[campo]) throw new Error(`campo obrigatório ausente: ${campo}`)
        }
        if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(c.slug)) throw new Error(`slug inválido: ${c.slug}`)
        if ('autor' in c) throw new Error('não use o campo "autor": todo artigo é da Equipe Domingos')
        const palavras = contarPalavras(corpo)
        return {
            slug: c.slug,
            titulo: String(c.titulo),
            resumo: String(c.resumo),
            categoria: String(c.categoria),
            publicadoEm: dataIso(c.publicadoEm),
            atualizadoEm: dataIso(c.atualizadoEm) || dataIso(c.publicadoEm),
            capa: c.capa || null,
            credito: c.credito || null,
            fontes: Array.isArray(c.fontes)
                ? c.fontes.map((f) => ({ ...f, consultadoEm: dataIso(f.consultadoEm) }))
                : [],
            rascunho: c.rascunho === true,
            destaque: c.destaque === true,
            palavras,
            leituraMin: Math.max(1, Math.round(palavras / PALAVRAS_POR_MINUTO)),
            faq: extrairFaq(corpo),
            html: marked.parse(corpo),
        }
    } catch (e) {
        throw new Error(`${arquivo || 'artigo'}: ${e.message}`)
    }
}

export function lerTodos(raiz = process.cwd()) {
    const pasta = path.join(raiz, PASTA_ARTIGOS)
    return readdirSync(pasta)
        .filter((f) => f.endsWith('.md') && !f.startsWith('_'))
        .map((f) => lerArtigo(readFileSync(path.join(pasta, f), 'utf8'), f))
}

// Visível no site: não é rascunho e a data de publicação já chegou.
export function visivel(artigo, hoje = new Date().toISOString().slice(0, 10)) {
    return !artigo.rascunho && artigo.publicadoEm <= hoje
}
