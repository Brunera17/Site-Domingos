// Lê o .env da raiz (se existir) sem sobrescrever variáveis já definidas.
// O .env nunca vai para o GitHub; na nuvem as variáveis vêm do ambiente.

import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import process from 'node:process'

export function carregarEnv(raiz = process.cwd()) {
    const arquivo = path.join(raiz, '.env')
    if (!existsSync(arquivo)) return
    for (const linha of readFileSync(arquivo, 'utf8').split('\n')) {
        const m = linha.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/)
        if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '')
    }
}
