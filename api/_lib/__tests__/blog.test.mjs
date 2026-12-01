import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { lerArtigo, lerTodos, visivel } from '../../../scripts/lib/blog.js'
import { indiceAtual, moduloIndice } from '../../../scripts/gerar-indice-blog.js'

const cabecalho = (extra = '') => `---
slug: exemplo-de-artigo
titulo: "Exemplo: um título com dois-pontos"
resumo: Resumo curto.
categoria: MEI e Simples Nacional
publicadoEm: 2026-12-01
${extra}---
`

const CORPO = `## Em resumo

- Primeiro ponto.

## Passo a passo

1. Acesse o [portal](https://www.gov.br/receitafederal).
2. Veja a [página interna](/contato).

<script>alert('x')</script>

## Perguntas frequentes

### Tem custo?

Não. A inscrição é gratuita.

### Vira empresa?

Não vira.
`

test('lê cabeçalho e converte o texto', () => {
    const a = lerArtigo(cabecalho('fontes:\n  - titulo: Receita\n    url: https://www.gov.br\n    consultadoEm: 2026-11-30\n') + CORPO, 'x.md')
    assert.equal(a.slug, 'exemplo-de-artigo')
    assert.equal(a.titulo, 'Exemplo: um título com dois-pontos')
    assert.equal(a.publicadoEm, '2026-12-01')
    assert.equal(a.atualizadoEm, '2026-12-01')
    assert.equal(a.fontes[0].consultadoEm, '2026-11-30')
    assert.equal(a.rascunho, false)
    assert.ok(a.leituraMin >= 1)
    assert.match(a.html, /<h2 class="em-resumo">Em resumo<\/h2>/)
    assert.match(a.html, /<a href="https:\/\/www\.gov\.br\/receitafederal" target="_blank" rel="noopener noreferrer">portal<\/a>/)
    assert.match(a.html, /<a href="\/contato">página interna<\/a>/)
})

test('HTML escrito à mão no Markdown vira texto, nunca código', () => {
    const a = lerArtigo(cabecalho() + CORPO)
    assert.doesNotMatch(a.html, /<script>/)
    assert.match(a.html, /&lt;script&gt;/)
})

test('extrai as perguntas frequentes', () => {
    const a = lerArtigo(cabecalho() + CORPO)
    assert.deepEqual(a.faq, [
        { pergunta: 'Tem custo?', resposta: 'Não. A inscrição é gratuita.' },
        { pergunta: 'Vira empresa?', resposta: 'Não vira.' },
    ])
})

test('recusa artigo sem campo obrigatório, com autor ou com slug inválido', () => {
    assert.throws(() => lerArtigo('---\nslug: x\n---\ntexto', 'a.md'), /a\.md: campo obrigatório ausente: titulo/)
    assert.throws(() => lerArtigo(cabecalho('autor: Fulano\n') + CORPO), /Equipe Domingos/)
    assert.throws(() => lerArtigo(cabecalho().replace('exemplo-de-artigo', 'Com Espaço') + CORPO), /slug inválido/)
    assert.throws(() => lerArtigo('sem cabeçalho'), /sem cabeçalho/)
})

test('rascunhos e datas futuras ficam fora do site', () => {
    const base = lerArtigo(cabecalho() + CORPO)
    assert.equal(visivel(base, '2026-12-01'), true)
    assert.equal(visivel(base, '2026-11-30'), false)
    assert.equal(visivel({ ...base, rascunho: true }, '2027-01-01'), false)
})

test('todos os artigos de content/blog são válidos e têm slug único', () => {
    const artigos = lerTodos()
    assert.ok(artigos.length > 0)
    const slugs = artigos.map((a) => a.slug)
    assert.equal(new Set(slugs).size, slugs.length)
})

test('api/_lib/blogSlugs.js está atualizado (rode `npm run blog:indice`)', () => {
    const salvo = readFileSync(new URL('../blogSlugs.js', import.meta.url), 'utf8')
    assert.equal(salvo, moduloIndice(indiceAtual()))
})
