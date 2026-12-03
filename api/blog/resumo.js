// Resumo do desempenho do blog nos últimos 90 dias, para a rotina automática
// escolher temas (docs/rotina-blog.md, passo 3). Somente leitura, sem cidades
// nem dados pessoais. Protegido por token: Authorization: Bearer ROTINA_BLOG_TOKEN.

import { createHash, timingSafeEqual } from 'node:crypto'
import { agruparDia, chaveDia, ultimosDias } from '../_lib/analytics.js'
import { calcularBlog, resumoParaRotina } from '../_lib/blogMetricas.js'
import { isRedisConfigured, pipeline } from '../_lib/redis.js'
import { excedeuLimite } from '../_lib/seguranca.js'

const PERIODO = 90

export function tokenRotinaValido(cabecalho, esperado = process.env.ROTINA_BLOG_TOKEN) {
    if (!esperado || typeof cabecalho !== 'string') return false
    const recebido = cabecalho.replace(/^Bearer\s+/i, '')
    const a = createHash('sha256').update(recebido).digest()
    const b = createHash('sha256').update(esperado).digest()
    return timingSafeEqual(a, b)
}

export default async function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('X-Robots-Tag', 'noindex, nofollow')
    if (req.method !== 'GET') {
        res.setHeader('Allow', 'GET')
        return res.status(405).json({ error: 'Método não permitido.' })
    }
    if (await excedeuLimite(req, 'blog-resumo', { max: 30, janelaS: 3600 })) {
        return res.status(429).json({ error: 'Muitas requisições.' })
    }
    if (!tokenRotinaValido(req.headers.authorization)) {
        return res.status(401).json({ error: 'Token inválido.' })
    }
    if (!isRedisConfigured()) {
        return res.status(500).json({ error: 'Banco de dados não configurado no servidor.' })
    }
    const dias = ultimosDias(PERIODO * 2)
    try {
        const resultados = await pipeline(dias.map((d) => ['HGETALL', chaveDia(d)]))
        const blog = calcularBlog(resultados.map(agruparDia), dias, PERIODO)
        return res.status(200).json({ periodoDias: PERIODO, ...resumoParaRotina(blog) })
    } catch (error) {
        console.error('Falha ao montar o resumo do blog:', error)
        return res.status(500).json({ error: 'Não foi possível carregar os dados.' })
    }
}
