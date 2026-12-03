// Carrega /api/painel/controle e oferece `acao()` para as seções do grupo
// "Controle do blog".

import { useCallback, useEffect, useState } from "react";
import { CircleDashed } from "lucide-react";
import { Cartao } from "./componentes";
import { chamarControle, estadoDaResposta, mensagemDeErro } from "./apiControle";

export function EmConstrucao({ titulo = "Controle do blog indisponível", texto }) {
    return (
        <Cartao>
            <div className="flex items-start gap-3 text-sm text-zinc-300">
                <CircleDashed className="text-amber-500 shrink-0 mt-0.5" size={18} />
                <div>
                    <p className="font-semibold">{titulo}</p>
                    <p className="text-zinc-400 mt-1">{texto || "Não foi possível carregar agora. Tente atualizar a página."}</p>
                </div>
            </div>
        </Cartao>
    );
}

function useControle() {
    const [controle, setControle] = useState(null);
    const [estado, setEstado] = useState({ tipo: "carregando" });
    const [aviso, setAviso] = useState(null);

    const aplicar = useCallback((resposta) => {
        if (resposta.ok) setControle(resposta.json);
        setEstado(estadoDaResposta(resposta));
    }, []);

    const carregar = useCallback(async () => aplicar(await chamarControle()), [aplicar]);

    useEffect(() => {
        let ativo = true;
        chamarControle().then((resposta) => ativo && aplicar(resposta));
        return () => {
            ativo = false;
        };
    }, [aplicar]);

    // Executa uma ação; devolve o JSON de sucesso (ou null) e mostra o aviso.
    const acao = useCallback(
        async (corpo, confirmacao) => {
            if (confirmacao && !window.confirm(confirmacao)) return null;
            setAviso({ tipo: "info", texto: "Enviando…" });
            const { ok, json } = await chamarControle(corpo);
            const avisos = json?.avisos?.length ? ` Avisos: ${json.avisos.join(" · ")}` : "";
            setAviso(ok ? { tipo: "ok", texto: `${json.mensagem || "Feito."}${avisos}` } : { tipo: "erro", texto: mensagemDeErro(json) });
            if (ok) carregar();
            return ok ? json : null;
        },
        [carregar]
    );

    return { controle, estado, aviso, acao };
}

const CORES_AVISO = { ok: "text-emerald-400", erro: "text-red-400", info: "text-zinc-400" };

export function ComControle({ children }) {
    const ctx = useControle();
    if (ctx.estado.tipo === "carregando") return <p className="text-zinc-400 text-sm">Carregando…</p>;
    if (ctx.estado.tipo === "erro") return <EmConstrucao titulo={ctx.estado.titulo} texto={ctx.estado.texto} />;
    return (
        <div className="space-y-4">
            {ctx.aviso && <p className={`text-sm ${CORES_AVISO[ctx.aviso.tipo]}`} role="status">{ctx.aviso.texto}</p>}
            {children(ctx)}
        </div>
    );
}
