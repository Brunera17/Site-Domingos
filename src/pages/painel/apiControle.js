// Chamadas à rota de controle do blog (/api/painel/controle).

// GET sem corpo; POST com corpo. Devolve { ok, status, json }.
export async function chamarControle(corpo) {
    try {
        const r = await fetch("/api/painel/controle", {
            method: corpo ? "POST" : "GET",
            credentials: "same-origin",
            headers: corpo ? { "Content-Type": "application/json" } : undefined,
            body: corpo ? JSON.stringify(corpo) : undefined,
        });
        const json = await r.json().catch(() => ({}));
        return { ok: r.ok, status: r.status, json };
    } catch {
        return { ok: false, status: 0, json: { error: "Falha de conexão." } };
    }
}

export function mensagemDeErro(json) {
    const base = json?.error || "Não foi possível concluir.";
    return json?.detalhes?.length ? `${base} ${json.detalhes.join(" · ")}` : base;
}

// Converte a resposta do GET no estado da tela.
export function estadoDaResposta({ ok, status, json }) {
    if (ok) return { tipo: "pronto" };
    if (status === 503 && json.naoConfigurado) {
        return { tipo: "erro", titulo: "Controle do blog ainda não configurado", texto: "Falta cadastrar GITHUB_TOKEN_BLOG nas variáveis da Vercel (ver docs/plano-blog.md, Fase 4)." };
    }
    if (status === 401) return { tipo: "erro", titulo: "Sessão expirada", texto: "Saia e entre de novo no painel." };
    return { tipo: "erro", texto: json.error };
}
