// Artigos do blog. Cada arquivo em content/blog/*.md é convertido em dados no
// build (ver artigosDoBlog em vite.config.js e scripts/lib/blog.js). Para
// publicar um artigo novo basta adicionar o arquivo: nada a mudar aqui.
//
// Todo artigo é assinado pela Equipe Domingos (ver EQUIPE): não existe campo
// de autor por artigo.

const modulos = import.meta.glob('/content/blog/*.md', { eager: true, import: 'default' })

export const EQUIPE = {
    nome: 'Equipe Domingos',
    papel: 'Domingos Assessoria · Itaí - SP',
}

export const AVISO_ARTIGO =
    'Conteúdo informativo preparado pela Equipe Domingos. Cada caso tem particularidades — fale com a gente antes de tomar uma decisão.'

export const CATEGORIAS = [
    'MEI e Simples Nacional',
    'Reforma Tributária',
    'Departamento Pessoal',
    'Abertura de Empresas',
    'Agronegócio',
    'Gestão Financeira',
]

// Data de hoje no fuso de Brasília, no formato AAAA-MM-DD.
export function hojeBrasilia(data = new Date()) {
    return data.toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' })
}

// 2026-12-01 → 01/12/2026
export function formatarData(iso) {
    if (!iso) return ''
    const [a, m, d] = iso.split('-')
    return `${d}/${m}/${a}`
}

export function ordenar(lista) {
    return [...lista].sort((x, y) => y.publicadoEm.localeCompare(x.publicadoEm) || x.titulo.localeCompare(y.titulo))
}

// Visível no site: não é rascunho e a data de publicação já chegou.
export function filtrarVisiveis(lista, hoje = hojeBrasilia()) {
    return ordenar(lista.filter((a) => !a.rascunho && a.publicadoEm <= hoje))
}

export const artigos = filtrarVisiveis(Object.values(modulos))

export function buscarArtigo(slug) {
    return artigos.find((a) => a.slug === slug) || null
}
