// Carrega /api/painel/controle e oferece `acao()` para as seções do grupo
// "Controle do blog". Sem o endpoint, as seções mostram "em construção".

import { useCallback, useEffect, useState } from "react";
import { CircleDashed } from "lucide-react";
import { Cartao } from "./componentes";

export function EmConstrucao({ titulo = "Em construção" }) {
    return (
        <Cartao>
            <div className="flex items-start gap-3 text-sm text-zinc-300">
                <CircleDashed className="text-amber-500 shrink-0 mt-0.5" size={18} />
                <div>
                    <p className="font-semibold">{titulo}</p>
                    <p className="text-zinc-400 mt-1">
                        Esta área passa a funcionar quando o blog e a rotina automática forem ativados (Fase 4 do plano).
                    </p>
                </div>
            </div>
        </Cartao>
    );
}

function useControle() {
    const [controle, setControle] = useState(null);
    const [estado, setEstado] = useState("carregando"); // carregando | pronto | indisponivel
    const [aviso, setAviso] = useState("");

    const carregar = useCallback(async () => {
        try {
            const r = await fetch("/api/painel/controle", { credentials: "same-origin" });
            if (!r.ok) throw new Error();
            setControle(await r.json());
            setEstado("pronto");
        } catch {
            setEstado("indisponivel");
        }
    }, []);

    useEffect(() => {
        carregar();
    }, [carregar]);

    const acao = useCallback(
        async (corpo, confirmacao) => {
            if (confirmacao && !window.confirm(confirmacao)) return;
            setAviso("");
            try {
                const r = await fetch("/api/painel/controle", {
                    method: "POST",
                    credentials: "same-origin",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(corpo),
                });
                const json = await r.json().catch(() => ({}));
                setAviso(r.ok ? json.mensagem || "Feito." : json.error || "Não foi possível concluir.");
                if (r.ok) carregar();
            } catch {
                setAviso("Falha de conexão.");
            }
        },
        [carregar]
    );

    return { controle, estado, aviso, acao };
}

export function ComControle({ children }) {
    const ctx = useControle();
    if (ctx.estado === "carregando") return <p className="text-zinc-400 text-sm">Carregando…</p>;
    if (ctx.estado === "indisponivel") return <EmConstrucao />;
    return (
        <div className="space-y-4">
            {ctx.aviso && <p className="text-sm text-amber-400">{ctx.aviso}</p>}
            {children(ctx)}
        </div>
    );
}
