import { test } from 'node:test'
import assert from 'node:assert/strict'
import { calcularBlog, resumoParaRotina } from '../blogMetricas.js'
import { tokenRotinaValido } from '../../blog/resumo.js'

const indice = [
    { slug: 'a', titulo: 'Artigo A', categoria: 'Reforma Tributária', publicadoEm: '2026-12-01', capa: '/a.webp' },
    { slug: 'b', titulo: 'Artigo B', categoria: 'MEI e Simples Nacional', publicadoEm: '2026-08-01', capa: '/b.webp' },
    { slug: 'rasc', titulo: 'Rascunho', categoria: 'Agronegócio', publicadoEm: '2026-11-01', capa: '/r.webp', rascunho: true },
    { slug: 'futuro', titulo: 'Futuro', categoria: 'Agronegócio', publicadoEm: '2027-01-10', capa: '/f.webp' },
]

// 14 dias, do mais recente (2026-12-03) para o mais antigo.
const dias = Array.from({ length: 14 }, (_, i) => new Date(Date.UTC(2026, 11, 3 - i)).toISOString().slice(0, 10))
const vazio = () => ({})
const grupos = dias.map(vazio)
grupos[0] = {
    t: { sessoes: 10 },
    pagina: { '/blog/a': 8, '/blog/b': 2, '/blog': 5, '/servicos': 3, '/blog/inventado': 1 },
    blog_leitura: { a: 4 },
    clique_pagina: { '/blog/a': 2, '/contato': 1 },
    entrada: { '/blog/a': 3, '/': 7 },
    blog_origem: { 'a|Google': 2, 'a|WhatsApp': 1 },
}
grupos[8] = { t: { sessoes: 5 }, pagina: { '/blog/a': 1 } } // período anterior

test('calcula totais do período atual e do anterior', () => {
    const r = calcularBlog(grupos, dias, 7, { indice, hoje: '2026-12-03' })
    assert.deepEqual(r.totais, { vistas: 11, leitura: 36.4, contatos: 2, parte: 30 })
    assert.equal(r.anterior.vistas, 1)
})

test('lista só artigos publicados, com leitura, contatos e origem principal', () => {
    const r = calcularBlog(grupos, dias, 7, { indice, hoje: '2026-12-03' })
    assert.deepEqual(r.posts.map((p) => p.slug), ['a', 'b'])
    assert.deepEqual(r.posts[0], { slug: 'a', titulo: 'Artigo A', categoria: 'Reforma Tributária', vistas: 8, leitura: 50, leituras: 4, contatos: 2, origem: 'Google' })
    assert.equal(r.posts[1].origem, '—')
})

test('semanas marcam quando cada artigo foi publicado', () => {
    const r = calcularBlog(grupos, dias, 7, { indice, hoje: '2026-12-03' })
    assert.equal(r.semanas.length, 1)
    assert.deepEqual(r.semanas[0], { semana: '27/11', vistas: 11, publicou: 'Artigo A' })
})

test('categorias e artigos antigos sem leitura completa', () => {
    const r = calcularBlog(grupos, dias, 7, { indice, hoje: '2026-12-03' })
    assert.deepEqual(r.categorias, [{ nome: 'Reforma Tributária', total: 8 }, { nome: 'MEI e Simples Nacional', total: 2 }])
    assert.deepEqual(r.semLeitura, [{ slug: 'b', titulo: 'Artigo B', dias: 124 }])
})

test('resumo para a rotina agrupa por categoria, sem cidades', () => {
    const r = resumoParaRotina(calcularBlog(grupos, dias, 7, { indice, hoje: '2026-12-03' }))
    assert.equal(r.categorias[0].nome, 'Reforma Tributária')
    assert.equal(r.categorias[0].contatos, 2)
    assert.ok(!JSON.stringify(r).includes('cidade'))
})

test('token da rotina', () => {
    assert.equal(tokenRotinaValido('Bearer segredo', 'segredo'), true)
    assert.equal(tokenRotinaValido('Bearer outro', 'segredo'), false)
    assert.equal(tokenRotinaValido(undefined, 'segredo'), false)
    assert.equal(tokenRotinaValido('Bearer x', undefined), false)
})
