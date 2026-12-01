// Gera public/blog/rss.xml com os artigos visíveis do blog. Só existe quando
// BLOG_PUBLICO = true em src/data/empresa.js; enquanto o blog não foi lançado
// o arquivo é apagado, para não ser publicado por engano.
//
// Rodado automaticamente antes de cada build (ver "prebuild" em package.json).

import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import path from 'node:path'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const DESTINO = path.join(ROOT, 'public/blog/rss.xml')

const xml = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

async function main() {
    const { BLOG_PUBLICO, SITE_URL } = await import(pathToFileURL(path.join(ROOT, 'src/data/empresa.js')))
    if (!BLOG_PUBLICO) {
        if (existsSync(DESTINO)) rmSync(DESTINO)
        console.log('rss.xml não gerado (BLOG_PUBLICO = false)')
        return
    }
    const { lerTodos, visivel } = await import(pathToFileURL(path.join(ROOT, 'scripts/lib/blog.js')))
    const artigos = lerTodos(ROOT)
        .filter((a) => visivel(a))
        .sort((a, b) => b.publicadoEm.localeCompare(a.publicadoEm))
        .slice(0, 30)

    const itens = artigos
        .map(
            (a) => `    <item>
      <title>${xml(a.titulo)}</title>
      <link>${SITE_URL}/blog/${a.slug}</link>
      <guid isPermaLink="true">${SITE_URL}/blog/${a.slug}</guid>
      <description>${xml(a.resumo)}</description>
      <category>${xml(a.categoria)}</category>
      <author>sucessodocliente@domingosassessoria.com.br (Equipe Domingos)</author>
      <pubDate>${new Date(`${a.publicadoEm}T12:00:00-03:00`).toUTCString()}</pubDate>
    </item>`
        )
        .join('\n')

    const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Blog da Domingos Assessoria</title>
    <link>${SITE_URL}/blog</link>
    <atom:link href="${SITE_URL}/blog/rss.xml" rel="self" type="application/rss+xml" />
    <description>Guias práticos da Equipe Domingos sobre MEI, impostos, departamento pessoal e agronegócio.</description>
    <language>pt-BR</language>
${itens}
  </channel>
</rss>
`
    mkdirSync(path.dirname(DESTINO), { recursive: true })
    writeFileSync(DESTINO, rss)
    console.log(`rss.xml gerado com ${artigos.length} artigos`)
}

main()
