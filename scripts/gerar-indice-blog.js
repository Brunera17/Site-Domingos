// Gera api/_lib/blogSlugs.json: a lista de endereços de artigos que existem.
// O registro de visitas (api/_lib/analytics.js) só conta /blog/<slug> que
// estejam nessa lista, para ninguém encher o painel com endereços inventados.
//
// Rode `npm run blog:indice` depois de adicionar, renomear ou apagar um
// artigo. O teste api/_lib/__tests__/blog.test.mjs falha se a lista estiver
// desatualizada.

import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import process from 'node:process'
import { lerTodos } from './lib/blog.js'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

export function indiceAtual() {
    return lerTodos(ROOT)
        .map((a) => ({ slug: a.slug, categoria: a.categoria }))
        .sort((a, b) => a.slug.localeCompare(b.slug))
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const indice = indiceAtual()
    writeFileSync(path.join(ROOT, 'api/_lib/blogSlugs.json'), JSON.stringify(indice, null, 2) + '\n')
    console.log(`blogSlugs.json: ${indice.length} artigos`)
}
