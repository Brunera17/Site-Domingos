// Busca fotos no Pixabay para capas do blog:
//   npm run blog:buscar-imagem -- "calculadora impostos" [quantidade]
// Mostra as opções (prévia, autor, link) em JSON. Depois de escolher, gere a
// capa com `npm run blog:capa` usando a "url" da foto.
//
// Precisa de PIXABAY_API_KEY (no .env local ou nas variáveis do ambiente).
// Usa o curl de propósito: respeita o proxy da nuvem e não é bloqueado pelo
// Pixabay como o cliente HTTP padrão do Node/Python às vezes é.

import { execFileSync } from 'node:child_process'
import process from 'node:process'
import { carregarEnv } from './lib/env.js'

carregarEnv()
const termo = process.argv[2]
const quantidade = Math.min(Math.max(Number(process.argv[3]) || 12, 3), 50)
const chave = process.env.PIXABAY_API_KEY

if (!termo) {
    console.error('Uso: npm run blog:buscar-imagem -- "termos de busca" [quantidade]')
    process.exit(1)
}
if (!chave) {
    console.error('Falta PIXABAY_API_KEY (no .env ou nas variáveis do ambiente).')
    process.exit(1)
}

const params = new URLSearchParams({
    key: chave,
    q: termo,
    lang: 'pt',
    image_type: 'photo',
    orientation: 'horizontal',
    safesearch: 'true',
    min_width: '1200',
    per_page: String(quantidade),
})

let resposta
try {
    resposta = JSON.parse(execFileSync('curl', ['-sf', `https://pixabay.com/api/?${params}`], { encoding: 'utf8' }))
} catch {
    console.error('A busca no Pixabay falhou (chave inválida, sem rede ou limite atingido).')
    process.exit(1)
}

const fotos = resposta.hits.map((h) => ({
    id: h.id,
    previa: h.webformatURL,
    url: h.largeImageURL,
    autor: h.user,
    link: h.pageURL,
    tags: h.tags,
}))
console.log(JSON.stringify({ termo, total: resposta.totalHits, fotos }, null, 2))
