// Gera api/_lib/blogSlugs.js: a lista de artigos que existem (endereço,
// título, categoria, data, capa). Usada pelas métricas e pelo painel.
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

// Módulo JS (e não .json) para ser empacotado junto com as funções da Vercel.
export function moduloIndice(indice) {
    return `// Gerado por \`npm run blog:indice\` (scripts/gerar-indice-blog.js). Não edite à mão.\nexport default ${JSON.stringify(indice, null, 4)}\n`
}

export function indiceAtual() {
    return lerTodos(ROOT)
        .map((a) => ({
            slug: a.slug,
            titulo: a.titulo,
            categoria: a.categoria,
            publicadoEm: a.publicadoEm,
            capa: a.capa,
            ...(a.credito ? { credito: a.credito } : {}),
            ...(a.rascunho ? { rascunho: true } : {}),
        }))
        .sort((a, b) => a.slug.localeCompare(b.slug))
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const indice = indiceAtual()
    writeFileSync(path.join(ROOT, 'api/_lib/blogSlugs.js'), moduloIndice(indice))
    console.log(`blogSlugs.js: ${indice.length} artigos`)
}
