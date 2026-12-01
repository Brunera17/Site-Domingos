import { test } from 'node:test'
import assert from 'node:assert/strict'
import { dominioOficial, validarArtigo, validarPauta } from '../../../scripts/validar-blog.js'

const palavras = (n) => Array.from({ length: n }, (_, i) => `palavra${i}`).join(' ')

function artigo({ cabecalho = {}, corpo } = {}) {
    const c = {
        slug: 'exemplo',
        titulo: '"Título de exemplo"',
        resumo: 'Resumo.',
        categoria: 'MEI e Simples Nacional',
        publicadoEm: '2026-12-01',
        capa: '/blog/imagens/foto.webp',
        ...cabecalho,
    }
    const linhas = Object.entries(c).filter(([, v]) => v !== undefined).map(([k, v]) => `${k}: ${v}`)
    if (!('fontes' in cabecalho)) {
        linhas.push('fontes:', '  - titulo: Receita', '    url: https://www.gov.br/receitafederal', '    consultadoEm: 2026-11-30',
            '  - titulo: Planalto', '    url: https://www.planalto.gov.br/x', '    consultadoEm: 2026-11-30')
    }
    const texto = corpo ?? `## Em resumo\n\n- ${palavras(300)}\n\n## Para quem é\n\nTodos.\n\n## Passo a passo\n\n1. Faça.\n\n## Prazos\n\n- Hoje.\n\n## Erros comuns\n\n- Esquecer.\n\n## Perguntas frequentes\n\n### Tem custo?\n\nNão.\n\n### Precisa de contador?\n\nSim.\n`
    return `---\n${linhas.join('\n')}\n---\n\n${texto}`
}

const ctx = { hoje: '2026-12-01', imagens: [] }

test('domínios oficiais: só https em gov.br, leg.br, jus.br e mp.br', () => {
    assert.equal(dominioOficial('https://www8.receita.fazenda.gov.br/SimplesNacional/'), true)
    assert.equal(dominioOficial('https://www.camara.leg.br/x'), true)
    assert.equal(dominioOficial('https://portal.stf.jus.br'), true)
    assert.equal(dominioOficial('http://www.gov.br/x'), false)
    assert.equal(dominioOficial('https://www.contabeis.com.br/x'), false)
    assert.equal(dominioOficial('https://gov.br.golpe.com/x'), false)
})

test('artigo completo passa sem erros nem avisos de estrutura', () => {
    const r = validarArtigo(artigo(), '2026-12-01-exemplo.md', ctx)
    assert.deepEqual(r.erros, [])
    assert.ok(r.avisos.every((a) => a.includes('palavras')))
})

test('nome do arquivo precisa ser data-slug', () => {
    const r = validarArtigo(artigo(), 'outro-nome.md', ctx)
    assert.ok(r.erros.some((e) => e.includes('2026-12-01-exemplo.md')))
})

test('barra categoria inventada, seção faltando e texto curto demais', () => {
    const r = validarArtigo(artigo({ cabecalho: { categoria: 'Inventada' }, corpo: '## Em resumo\n\n- Curto.\n' }), '', ctx)
    assert.ok(r.erros.some((e) => e.includes('categoria "Inventada"')))
    assert.ok(r.erros.some((e) => e.includes('## Passo a passo')))
    assert.ok(r.erros.some((e) => e.includes('mínimo 200')))
})

test('barra fonte não oficial, sem data ou consultada depois da publicação', () => {
    const texto = artigo().replace('https://www.planalto.gov.br/x', 'https://www.contabeis.com.br/x').replace('consultadoEm: 2026-11-30\n  - titulo: Planalto', 'consultadoEm: 2026-12-05\n  - titulo: Planalto')
    const r = validarArtigo(texto, '', ctx)
    assert.ok(r.erros.some((e) => e.includes('contabeis.com.br')))
    assert.ok(r.erros.some((e) => e.includes('consultada depois')))
})

test('barra artigo sem fonte, com HTML à mão ou link sem https', () => {
    const semFonte = validarArtigo(artigo({ cabecalho: { fontes: '[]' } }), '', ctx)
    assert.ok(semFonte.erros.some((e) => e.includes('nenhuma fonte')))
    const comHtml = validarArtigo(artigo().replace('1. Faça.', '1. Faça <b>isso</b> em [site](http://inseguro.com).'), '', ctx)
    assert.ok(comHtml.erros.some((e) => e.includes('HTML')))
    assert.ok(comHtml.erros.some((e) => e.includes('sem https')))
})

test('capa de banco de imagens exige crédito; publicação muito no futuro é barrada', () => {
    const imagens = [{ arquivo: 'foto.webp', credito: { autor: 'x', link: 'y', fonte: 'Pixabay' } }]
    const r = validarArtigo(artigo({ cabecalho: { publicadoEm: '2027-03-01' } }), '', { ...ctx, imagens })
    assert.ok(r.erros.some((e) => e.includes('crédito') || e.includes('credito')))
    assert.ok(r.erros.some((e) => e.includes('30 dias')))
})

test('valida a pauta', () => {
    const base = { id: 'a', tema: 'Tema', categoria: 'Agronegócio', prioridade: 'alta', status: 'fila', origem: 'equipe' }
    assert.deepEqual(validarPauta({ temas: [base] }), [])
    const erros = validarPauta({
        temas: [
            base,
            { ...base, status: 'publicado', slug: 'nao-existe' },
            { ...base, id: 'b', categoria: 'X', prioridade: 'urgente', origem: 'radar' },
        ],
    })
    assert.ok(erros.some((e) => e.includes('repetido')))
    assert.ok(erros.some((e) => e.includes('artigo existente')))
    assert.ok(erros.some((e) => e.includes('categoria "X"')))
    assert.ok(erros.some((e) => e.includes('prioridade')))
    assert.ok(erros.some((e) => e.includes('radar.edicao')))
    assert.deepEqual(validarPauta({}), ['pauta.json precisa ter a lista "temas"'])
})
