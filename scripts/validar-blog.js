// Validador do blog: `npm run blog:validar`. Roda na CI e deve ser rodado pela
// rotina automática antes de abrir qualquer PR (ver content/blog/_GUIA-EDITORIAL.md).
//
// ERROS (barram a CI):
//   - cabeçalho inválido (campos obrigatórios, slug, datas) — ver scripts/lib/blog.js
//   - nome do arquivo diferente de AAAA-MM-DD-<slug>.md
//   - slug repetido
//   - categoria fora de src/data/categoriasBlog.js
//   - seção obrigatória ausente (Em resumo, Para quem é, Passo a passo,
//     Erros comuns, Perguntas frequentes)
//   - menos de 200 palavras
//   - nenhuma fonte, ou fonte que não é https de domínio oficial
//   - fonte sem data de consulta, ou consultada depois da publicação
//   - HTML escrito à mão no texto
//   - link externo sem https
//   - capa ausente ou arquivo de capa inexistente
//   - capa de banco de imagens (imagens.json com crédito) sem crédito no artigo
//   - publicação mais de 30 dias no futuro
//   - api/_lib/blogSlugs.js desatualizado
//   - pauta.json inválida
// AVISOS (não barram):
//   - menos de 700 ou mais de 1.400 palavras
//   - sem seção "Prazos"
//   - menos de 2 fontes ou menos de 2 perguntas frequentes
//   - título com mais de 90 ou resumo com mais de 200 caracteres

import { existsSync, readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { lerArtigo, PASTA_ARTIGOS } from './lib/blog.js'
import { CATEGORIAS } from '../src/data/categoriasBlog.js'
import { indiceAtual, moduloIndice } from './gerar-indice-blog.js'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

export const SECOES_OBRIGATORIAS = ['Em resumo', 'Para quem é', 'Passo a passo', 'Erros comuns', 'Perguntas frequentes']
export const DOMINIOS_OFICIAIS = ['gov.br', 'leg.br', 'jus.br', 'mp.br']
export const STATUS_PAUTA = ['fila', 'aguardando-confirmacao', 'em-producao', 'publicado', 'descartado', 'atualizacao']
export const ORIGENS_PAUTA = ['equipe', 'radar', 'rotina']
export const PRIORIDADES = ['alta', 'media', 'baixa']
const MIN_PALAVRAS_ERRO = 200
const MIN_PALAVRAS = 700
const MAX_PALAVRAS = 1400
const DIAS_FUTURO = 30

export function dominioOficial(url) {
    try {
        const u = new URL(url)
        if (u.protocol !== 'https:') return false
        return DOMINIOS_OFICIAIS.some((d) => u.hostname === d || u.hostname.endsWith(`.${d}`))
    } catch {
        return false
    }
}

function somarDias(iso, dias) {
    const d = new Date(`${iso}T12:00:00Z`)
    d.setUTCDate(d.getUTCDate() + dias)
    return d.toISOString().slice(0, 10)
}

function corpoDe(texto) {
    return texto.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '')
}

// Valida um artigo. `ctx`: { hoje, imagens (array do imagens.json), raiz }.
export function validarArtigo(texto, arquivo, ctx = {}) {
    const erros = []
    const avisos = []
    const hoje = ctx.hoje || new Date().toISOString().slice(0, 10)
    let a
    try {
        a = lerArtigo(texto, arquivo)
    } catch (e) {
        return { artigo: null, erros: [e.message.replace(`${arquivo}: `, '')], avisos }
    }
    const corpo = corpoDe(texto)
    const titulos = [...corpo.matchAll(/^##\s+(.+?)\s*$/gm)].map((m) => m[1].trim().toLowerCase())

    if (arquivo && arquivo !== `${a.publicadoEm}-${a.slug}.md`) {
        erros.push(`nome do arquivo deve ser "${a.publicadoEm}-${a.slug}.md"`)
    }
    if (!CATEGORIAS.includes(a.categoria)) erros.push(`categoria "${a.categoria}" não existe (veja src/data/categoriasBlog.js)`)

    // Rascunho (rascunho: true) não vai ao ar: só as regras de segurança e de
    // formato valem; estrutura, tamanho e quantidade de fontes ficam para
    // quando ele deixar de ser rascunho.
    const rascunho = a.rascunho

    for (const secao of rascunho ? [] : SECOES_OBRIGATORIAS) {
        if (!titulos.some((t) => t.startsWith(secao.toLowerCase()))) erros.push(`falta a seção "## ${secao}"`)
    }
    if (!rascunho && !titulos.some((t) => t.startsWith('prazos'))) avisos.push('sem seção "## Prazos" (recomendada)')

    if (rascunho) avisos.push('rascunho: estrutura e tamanho não conferidos')
    else if (a.palavras < MIN_PALAVRAS_ERRO) erros.push(`só ${a.palavras} palavras (mínimo ${MIN_PALAVRAS_ERRO})`)
    else if (a.palavras < MIN_PALAVRAS) avisos.push(`${a.palavras} palavras (recomendado ${MIN_PALAVRAS} a ${MAX_PALAVRAS})`)
    else if (a.palavras > MAX_PALAVRAS) avisos.push(`${a.palavras} palavras (recomendado até ${MAX_PALAVRAS})`)

    if (a.fontes.length === 0 && !rascunho) erros.push('nenhuma fonte oficial em "fontes"')
    else if (a.fontes.length < 2 && !rascunho) avisos.push('só 1 fonte (recomendado pelo menos 2)')
    for (const f of a.fontes) {
        if (!f.titulo) erros.push(`fonte sem título: ${f.url}`)
        if (!dominioOficial(f.url)) erros.push(`fonte não é https de domínio oficial (${DOMINIOS_OFICIAIS.join(', ')}): ${f.url}`)
        if (!f.consultadoEm) erros.push(`fonte sem "consultadoEm": ${f.url}`)
        else if (f.consultadoEm > a.publicadoEm) erros.push(`fonte consultada depois da publicação: ${f.url}`)
    }

    // HTML escrito à mão (fora de blocos de código) e links externos.
    const semCodigo = corpo.replace(/```[\s\S]*?```/g, '').replace(/`[^`]*`/g, '')
    if (/<\/?[a-z][a-z0-9-]*(\s[^>]*)?>/i.test(semCodigo)) erros.push('o texto tem HTML escrito à mão (use só Markdown)')
    for (const m of semCodigo.matchAll(/\]\((http:\/\/[^)\s]+)\)/g)) erros.push(`link sem https: ${m[1]}`)

    if (!a.capa) {
        if (!rascunho) erros.push('sem "capa"')
    }
    else {
        if (!a.capa.startsWith('/')) erros.push(`capa deve começar com "/": ${a.capa}`)
        else if (ctx.raiz && !existsSync(path.join(ctx.raiz, 'public', a.capa))) erros.push(`arquivo da capa não existe em public${a.capa}`)
        const registro = (ctx.imagens || []).find((i) => `/blog/imagens/${i.arquivo}` === a.capa)
        if (registro?.credito && !a.credito) erros.push('a capa é de banco de imagens: copie o "credito" do imagens.json para o artigo')
    }

    if (a.publicadoEm > somarDias(hoje, DIAS_FUTURO)) erros.push(`publicação mais de ${DIAS_FUTURO} dias no futuro (${a.publicadoEm})`)
    if (a.atualizadoEm < a.publicadoEm) erros.push('"atualizadoEm" anterior a "publicadoEm"')

    if (!rascunho && a.faq.length < 2) avisos.push(`${a.faq.length} pergunta(s) frequente(s) (recomendado pelo menos 2)`)
    if (a.titulo.length > 90) avisos.push(`título com ${a.titulo.length} caracteres (recomendado até 90)`)
    if (a.resumo.length > 200) avisos.push(`resumo com ${a.resumo.length} caracteres (recomendado até 200)`)

    return { artigo: a, erros, avisos }
}

// Valida content/blog/pauta.json. `slugs`: slugs de artigos existentes.
export function validarPauta(pauta, slugs = new Set()) {
    const erros = []
    if (!Array.isArray(pauta?.temas)) return ['pauta.json precisa ter a lista "temas"']
    const ids = new Set()
    pauta.temas.forEach((t, i) => {
        const onde = `tema ${t?.id ?? `#${i + 1}`}`
        if (!t || typeof t !== 'object') return erros.push(`${onde}: formato inválido`)
        if (!t.id || ids.has(t.id)) erros.push(`${onde}: "id" ausente ou repetido`)
        ids.add(t.id)
        if (!t.tema) erros.push(`${onde}: "tema" ausente`)
        if (!CATEGORIAS.includes(t.categoria)) erros.push(`${onde}: categoria "${t.categoria}" não existe`)
        if (!PRIORIDADES.includes(t.prioridade)) erros.push(`${onde}: prioridade deve ser ${PRIORIDADES.join(', ')}`)
        if (!STATUS_PAUTA.includes(t.status)) erros.push(`${onde}: status deve ser ${STATUS_PAUTA.join(', ')}`)
        if (!ORIGENS_PAUTA.includes(t.origem)) erros.push(`${onde}: origem deve ser ${ORIGENS_PAUTA.join(', ')}`)
        if (['publicado', 'atualizacao'].includes(t.status) && !slugs.has(t.slug)) {
            erros.push(`${onde}: status "${t.status}" precisa de "slug" de um artigo existente`)
        }
        if (t.origem === 'radar' && !t.radar?.edicao) erros.push(`${onde}: tema do Radar precisa de "radar.edicao"`)
    })
    return erros
}

function principal() {
    const pasta = path.join(ROOT, PASTA_ARTIGOS)
    const imagensJson = path.join(ROOT, 'public/blog/imagens/imagens.json')
    const imagens = existsSync(imagensJson) ? JSON.parse(readFileSync(imagensJson, 'utf8')) : []
    const ctx = { raiz: ROOT, imagens }
    let totalErros = 0
    let totalAvisos = 0
    const slugs = new Map()

    for (const arquivo of readdirSync(pasta).filter((f) => f.endsWith('.md') && !f.startsWith('_')).sort()) {
        const { artigo, erros, avisos } = validarArtigo(readFileSync(path.join(pasta, arquivo), 'utf8'), arquivo, ctx)
        if (artigo) {
            if (slugs.has(artigo.slug)) erros.push(`slug "${artigo.slug}" repetido em ${slugs.get(artigo.slug)}`)
            slugs.set(artigo.slug, arquivo)
        }
        if (erros.length || avisos.length) console.log(`\n${arquivo}`)
        erros.forEach((e) => console.log(`  ✖ ${e}`))
        avisos.forEach((w) => console.log(`  ⚠ ${w}`))
        totalErros += erros.length
        totalAvisos += avisos.length
    }

    for (const img of imagens) {
        if (!existsSync(path.join(ROOT, 'public/blog/imagens', img.arquivo))) {
            console.log(`\nimagens.json\n  ✖ arquivo não existe: ${img.arquivo}`)
            totalErros++
        }
        // Imagens também podem ser "Geral" (fotos do escritório, sem tema).
        if (!(CATEGORIAS.includes(img.categoria) || img.categoria === 'Geral') || !img.alt) {
            console.log(`\nimagens.json\n  ✖ ${img.arquivo}: precisa de "categoria" válida e "alt"`)
            totalErros++
        }
    }

    const caminhoPauta = path.join(pasta, 'pauta.json')
    if (existsSync(caminhoPauta)) {
        const errosPauta = validarPauta(JSON.parse(readFileSync(caminhoPauta, 'utf8')), new Set(slugs.keys()))
        if (errosPauta.length) console.log('\npauta.json')
        errosPauta.forEach((e) => console.log(`  ✖ ${e}`))
        totalErros += errosPauta.length
    }

    const indiceSalvo = readFileSync(path.join(ROOT, 'api/_lib/blogSlugs.js'), 'utf8')
    if (indiceSalvo !== moduloIndice(indiceAtual())) {
        console.log('\napi/_lib/blogSlugs.js\n  ✖ desatualizado: rode `npm run blog:indice`')
        totalErros++
    }

    console.log(`\n${slugs.size} artigo(s) · ${totalErros} erro(s) · ${totalAvisos} aviso(s)`)
    if (totalErros) process.exit(1)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) principal()
