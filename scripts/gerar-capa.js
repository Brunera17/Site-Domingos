// Gera a capa de um artigo e registra na biblioteca de imagens:
//   npm run blog:capa -- --origem <arquivo ou URL> --nome <nome-sem-extensao> \
//     --categoria "Reforma Tributária" --alt "Descrição da foto" \
//     [--autor <nome> --link <url> --fonte Pixabay]
//
// - Ajusta para 1200×630 (mesmo tamanho da prévia do WhatsApp), WebP.
// - Grava em public/blog/imagens/<nome>.webp e atualiza imagens.json.
// - Com --autor/--link/--fonte, guarda o crédito (obrigatório para fotos de
//   banco de imagens) e mostra o trecho para colar no cabeçalho do artigo.

import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { CATEGORIAS } from '../src/data/categoriasBlog.js'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const PASTA = path.join(ROOT, 'public/blog/imagens')
const INDICE = path.join(PASTA, 'imagens.json')

function argumentos(lista) {
    const a = {}
    for (let i = 0; i < lista.length; i++) {
        if (lista[i].startsWith('--')) a[lista[i].slice(2)] = lista[i + 1]
    }
    return a
}

function falhar(msg) {
    console.error(msg)
    process.exit(1)
}

async function main() {
    const a = argumentos(process.argv.slice(2))
    if (!a.origem || !a.nome || !a.categoria || !a.alt) {
        falhar('Uso: npm run blog:capa -- --origem <arquivo|URL> --nome <nome> --categoria "<categoria>" --alt "<descrição>" [--autor --link --fonte]')
    }
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(a.nome)) falhar('--nome só com letras minúsculas, números e hífens')
    if (!CATEGORIAS.includes(a.categoria) && a.categoria !== 'Geral') falhar(`--categoria deve ser "Geral" ou uma de: ${CATEGORIAS.join(', ')}`)
    const credito = a.autor || a.link || a.fonte ? { autor: a.autor, link: a.link, fonte: a.fonte } : null
    if (credito && !(credito.autor && credito.link && credito.fonte)) falhar('crédito incompleto: informe --autor, --link e --fonte')

    let origem = a.origem
    let temp = null
    if (/^https:\/\//.test(origem)) {
        temp = mkdtempSync(path.join(os.tmpdir(), 'capa-'))
        const destino = path.join(temp, 'original')
        try {
            execFileSync('curl', ['-sfL', origem, '-o', destino])
        } catch {
            falhar(`não foi possível baixar ${origem}`)
        }
        origem = destino
    } else if (!existsSync(origem)) {
        falhar(`arquivo não encontrado: ${origem}`)
    }

    const arquivo = `${a.nome}.webp`
    const info = await sharp(origem)
        .rotate()
        .resize(1200, 630, { fit: 'cover', position: 'attention' })
        .webp({ quality: 78 })
        .toFile(path.join(PASTA, arquivo))
    if (temp) rmSync(temp, { recursive: true, force: true })

    const indice = existsSync(INDICE) ? JSON.parse(readFileSync(INDICE, 'utf8')) : []
    const registro = {
        arquivo,
        categoria: a.categoria,
        palavrasChave: (a.palavras || '').split(',').map((p) => p.trim()).filter(Boolean),
        alt: a.alt,
        ...(credito ? { credito: { ...credito, ...(credito.fonte === 'Pixabay' ? { licenca: 'Pixabay Content License' } : {}) } } : {}),
    }
    const i = indice.findIndex((r) => r.arquivo === arquivo)
    if (i >= 0) indice[i] = registro
    else indice.push(registro)
    writeFileSync(INDICE, JSON.stringify(indice, null, 2) + '\n')

    console.log(`capa gerada: public/blog/imagens/${arquivo} (${info.width}×${info.height}, ${Math.round(info.size / 1024)} KB)`)
    console.log(`\nNo cabeçalho do artigo:\ncapa: /blog/imagens/${arquivo}`)
    if (credito) console.log(`credito:\n  autor: ${credito.autor}\n  link: ${credito.link}\n  fonte: ${credito.fonte}`)
}

main()
