// Seções do blog no painel (ver docs/plano-blog-cartilha.md, Fase 4):
//   • "Blog" (Análise)      → desempenho das cartilhas, vem de /api/painel/dados (campo `blog`)
//   • grupo "Controle"      → fila de revisão, publicados, pauta e rotina, vem de /api/painel/controle
//
// PROTÓTIPO DE INTERFACE: os endpoints ainda não existem. Enquanto isso, cada
// seção mostra um aviso de "em construção" em vez de quebrar o painel.

import { useCallback, useEffect, useState } from "react";
import {
    AlertTriangle, ArrowDown, ArrowUp, Bot, CheckCircle2, CircleDashed, Clock, ExternalLink,
    Eye, MessageSquare, Plus, Send, Trash2, XCircle,
} from "lucide-react";
import { Cartao, GraficoBarras, Kpi, Ranking } from "./componentes";

const numero = (v) => new Intl.NumberFormat("pt-BR").format(v || 0);
const pct = (v) => `${Math.round(v || 0)}%`;

function EmConstrucao({ titulo = "Em construção" }) {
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

function Selo({ cor = "zinc", children }) {
    const cores = {
        zinc: "bg-zinc-800 text-zinc-300",
        verde: "bg-emerald-500/10 text-emerald-400",
        vermelho: "bg-red-500/10 text-red-400",
        ambar: "bg-amber-500/10 text-amber-400",
        azul: "bg-sky-500/10 text-sky-400",
    };
    return <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs ${cores[cor]}`}>{children}</span>;
}

function SeloCi({ ci }) {
    if (ci === "ok") return <Selo cor="verde"><CheckCircle2 size={12} /> Verificações ok</Selo>;
    if (ci === "falhou") return <Selo cor="vermelho"><XCircle size={12} /> Verificação falhou</Selo>;
    return <Selo cor="ambar"><Clock size={12} /> Verificando…</Selo>;
}

// ── Dados do controle ───────────────────────────────────────────────────────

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

function ComControle({ children }) {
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

// ── Análise: Blog ───────────────────────────────────────────────────────────

export function BlogAnalise({ dados }) {
    const b = dados.blog;
    if (!b) return <EmConstrucao titulo="Os dados do blog começam a ser coletados quando o blog for lançado" />;
    const { totais: t, anterior: a } = b;
    const semanas = b.semanas.map((s) => ({
        chave: s.semana,
        legenda: `${s.semana}${s.publicou ? ` · ${s.publicou}` : ""}`,
        curta: s.semana,
        valor: s.vistas,
    }));
    return (
        <div className="space-y-6">
            <div className="grid gap-4 grid-cols-2 xl:grid-cols-4">
                <Kpi rotulo="Visualizações do blog" valor={t.vistas} anterior={a.vistas} />
                <Kpi rotulo="Leitura completa" valor={t.leitura} anterior={a.leitura} formato={pct} ajuda="Rolou 75% do texto e ficou mais de 30 s" />
                <Kpi rotulo="Contatos vindos do blog" valor={t.contatos} anterior={a.contatos} ajuda="Cliques em WhatsApp/telefone dentro de uma cartilha" />
                <Kpi rotulo="Parte do tráfego do site" valor={t.parte} anterior={a.parte} formato={pct} ajuda="Visitas que entraram pelo blog ÷ visitas do site" />
            </div>

            <Cartao titulo="Visualizações por semana" descricao="Passe o mouse para ver qual cartilha saiu em cada semana.">
                <GraficoBarras dados={semanas} rotulo="Visualizações do blog por semana" marcarCada={1} />
            </Cartao>

            <Cartao titulo="Desempenho das cartilhas">
                <div className="overflow-x-auto -mx-5 px-5">
                    <table className="w-full text-sm min-w-[620px]">
                        <thead className="text-zinc-400 text-xs text-left">
                            <tr>
                                <th className="pb-2 font-normal">Cartilha</th>
                                <th className="pb-2 font-normal text-right">Vistas</th>
                                <th className="pb-2 font-normal text-right">Leitura completa</th>
                                <th className="pb-2 font-normal text-right">Contatos</th>
                                <th className="pb-2 font-normal pl-4">Origem principal</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-800">
                            {b.posts.map((p) => (
                                <tr key={p.edicao}>
                                    <td className="py-2.5 pr-3">
                                        <span className="text-zinc-500 mr-2 tabular-nums">nº {p.edicao}</span>
                                        {p.titulo}
                                    </td>
                                    <td className="py-2.5 text-right tabular-nums">{numero(p.vistas)}</td>
                                    <td className="py-2.5 text-right tabular-nums">{pct(p.leitura)}</td>
                                    <td className="py-2.5 text-right tabular-nums font-semibold">{numero(p.contatos)}</td>
                                    <td className="py-2.5 pl-4 text-zinc-300">{p.origem}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </Cartao>

            <div className="grid gap-6 lg:grid-cols-2">
                <Cartao titulo="Visualizações por categoria" descricao="A rotina usa isso para escolher os próximos temas.">
                    <Ranking itens={b.categorias} />
                </Cartao>
                <Cartao titulo="Precisam de atualização" descricao="Cartilhas sem leitura completa nos últimos 60 dias.">
                    {b.semLeitura.length === 0 ? (
                        <p className="text-sm text-zinc-400">Nenhuma. Tudo em dia.</p>
                    ) : (
                        <ul className="space-y-3 text-sm">
                            {b.semLeitura.map((p) => (
                                <li key={p.edicao} className="flex items-center gap-3">
                                    <AlertTriangle size={16} className="text-amber-500 shrink-0" />
                                    <span className="flex-1">nº {p.edicao} · {p.titulo}</span>
                                    <span className="text-zinc-500 text-xs">publicada há {p.dias} dias</span>
                                </li>
                            ))}
                        </ul>
                    )}
                </Cartao>
            </div>
        </div>
    );
}

// ── Controle: Fila de revisão ───────────────────────────────────────────────

function ItemFila({ item, acao }) {
    const [ajuste, setAjuste] = useState("");
    const [pedindo, setPedindo] = useState(false);
    return (
        <Cartao>
            <div className="flex flex-wrap items-start gap-3">
                <div className="flex-1 min-w-[240px]">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                        <span className="text-amber-400 font-semibold">Cartilha nº {item.edicao}</span>
                        <span>·</span>
                        <span>{item.categoria}</span>
                        <span>·</span>
                        <span>escrita em {item.criadoEm}</span>
                    </div>
                    <h3 className="text-lg font-semibold mt-1">{item.titulo}</h3>
                    <p className="text-sm text-zinc-400 mt-1">{item.resumo}</p>
                    <div className="flex flex-wrap items-center gap-2 mt-3">
                        <SeloCi ci={item.ci} />
                        <Selo>{item.palavras} palavras</Selo>
                        <Selo>{item.fontes} fontes oficiais</Selo>
                    </div>
                    {item.duvidas?.length > 0 && (
                        <div className="mt-3 text-sm bg-amber-500/5 border border-amber-500/20 rounded-lg p-3">
                            <p className="text-amber-400 text-xs font-semibold mb-1 flex items-center gap-1.5">
                                <Bot size={14} /> Pontos para a equipe conferir
                            </p>
                            <ul className="list-disc pl-5 text-zinc-300 space-y-0.5">
                                {item.duvidas.map((d) => <li key={d}>{d}</li>)}
                            </ul>
                        </div>
                    )}
                </div>
                <div className="flex flex-col gap-2 w-full sm:w-44">
                    <a
                        href={item.previa}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-center gap-2 rounded-lg border border-zinc-700 px-3 py-2 text-sm hover:bg-zinc-800"
                    >
                        <Eye size={16} /> Ver prévia
                    </a>
                    <button
                        disabled={item.ci !== "ok"}
                        onClick={() => acao({ acao: "publicar", pr: item.pr }, `Publicar a Cartilha nº ${item.edicao} no site?`)}
                        className="flex items-center justify-center gap-2 rounded-lg bg-amber-500 text-black font-semibold px-3 py-2 text-sm disabled:opacity-40"
                    >
                        <Send size={16} /> Publicar
                    </button>
                    <button
                        onClick={() => setPedindo((v) => !v)}
                        className="flex items-center justify-center gap-2 rounded-lg border border-zinc-700 px-3 py-2 text-sm hover:bg-zinc-800"
                    >
                        <MessageSquare size={16} /> Pedir ajuste
                    </button>
                    <button
                        onClick={() => acao({ acao: "recusar", pr: item.pr }, `Recusar a Cartilha nº ${item.edicao}? O tema vai para "descartado" na pauta.`)}
                        className="flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm text-red-400 hover:bg-red-500/10"
                    >
                        <XCircle size={16} /> Recusar
                    </button>
                </div>
            </div>
            {pedindo && (
                <form
                    className="mt-4 flex flex-col sm:flex-row gap-2"
                    onSubmit={(e) => {
                        e.preventDefault();
                        acao({ acao: "ajuste", pr: item.pr, texto: ajuste });
                        setAjuste("");
                        setPedindo(false);
                    }}
                >
                    <input
                        value={ajuste}
                        onChange={(e) => setAjuste(e.target.value)}
                        placeholder="Ex.: incluir o valor da multa mínima e citar o prazo de 2027"
                        className="flex-1 rounded-lg bg-zinc-800 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-amber-500"
                    />
                    <button disabled={!ajuste.trim()} className="rounded-lg bg-zinc-100 text-black font-semibold px-4 py-2 text-sm disabled:opacity-40">
                        Enviar para a rotina
                    </button>
                </form>
            )}
        </Cartao>
    );
}

export function FilaRevisao() {
    return (
        <ComControle>
            {({ controle, acao }) => (
                <>
                    <p className="text-sm text-zinc-400">
                        Textos escritos pela rotina automática. Nada vai para o site sem alguém clicar em <strong className="text-zinc-200">Publicar</strong>.
                    </p>
                    {controle.fila.length === 0 ? (
                        <Cartao><p className="text-sm text-zinc-400">Nenhuma cartilha esperando revisão.</p></Cartao>
                    ) : (
                        controle.fila.map((item) => <ItemFila key={item.pr} item={item} acao={acao} />)
                    )}
                </>
            )}
        </ComControle>
    );
}

// ── Controle: Publicados ────────────────────────────────────────────────────

export function Publicados() {
    return (
        <ComControle>
            {({ controle, acao }) => (
                <Cartao titulo="Cartilhas no ar" descricao="Números dos últimos 30 dias.">
                    <div className="overflow-x-auto -mx-5 px-5">
                        <table className="w-full text-sm min-w-[680px]">
                            <thead className="text-zinc-400 text-xs text-left">
                                <tr>
                                    <th className="pb-2 font-normal">Cartilha</th>
                                    <th className="pb-2 font-normal">Publicada</th>
                                    <th className="pb-2 font-normal text-right">Vistas</th>
                                    <th className="pb-2 font-normal text-right">Contatos</th>
                                    <th className="pb-2" />
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-zinc-800">
                                {controle.publicados.map((p) => (
                                    <tr key={p.slug}>
                                        <td className="py-2.5 pr-3">
                                            <a href={`/blog/${p.slug}`} target="_blank" rel="noopener noreferrer" className="hover:text-amber-400 inline-flex items-center gap-1.5">
                                                <span className="text-zinc-500 tabular-nums">nº {p.edicao}</span> {p.titulo} <ExternalLink size={12} className="text-zinc-500" />
                                            </a>
                                        </td>
                                        <td className="py-2.5 text-zinc-400 whitespace-nowrap">{p.publicadoEm}</td>
                                        <td className="py-2.5 text-right tabular-nums">{numero(p.vistas)}</td>
                                        <td className="py-2.5 text-right tabular-nums">{numero(p.contatos)}</td>
                                        <td className="py-2.5 pl-4 text-right whitespace-nowrap">
                                            <button
                                                onClick={() => acao({ acao: "atualizar", slug: p.slug })}
                                                className="text-xs text-zinc-300 hover:text-white px-2 py-1 rounded hover:bg-zinc-800"
                                            >
                                                Pedir atualização
                                            </button>
                                            <button
                                                onClick={() => acao({ acao: "despublicar", slug: p.slug }, `Tirar a Cartilha nº ${p.edicao} do site?`)}
                                                className="text-xs text-red-400 px-2 py-1 rounded hover:bg-red-500/10"
                                            >
                                                Despublicar
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </Cartao>
            )}
        </ComControle>
    );
}

// ── Controle: Pauta ─────────────────────────────────────────────────────────

const STATUS_PAUTA = {
    "em-producao": ["Em produção", "azul"],
    fila: ["Na fila", "zinc"],
    publicado: ["Publicado", "verde"],
    descartado: ["Descartado", "vermelho"],
};
const PRIORIDADES = { alta: "Alta", media: "Média", baixa: "Baixa" };

function NovoTema({ categorias, acao }) {
    const [tema, setTema] = useState("");
    const [categoria, setCategoria] = useState(categorias[0]);
    return (
        <form
            className="flex flex-col md:flex-row gap-2"
            onSubmit={(e) => {
                e.preventDefault();
                acao({ acao: "adicionar-tema", tema, categoria });
                setTema("");
            }}
        >
            <input
                value={tema}
                onChange={(e) => setTema(e.target.value)}
                placeholder="Novo tema (ex.: Como emitir nota fiscal de serviço em Itaí)"
                className="flex-1 rounded-lg bg-zinc-800 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-amber-500"
            />
            <select
                value={categoria}
                onChange={(e) => setCategoria(e.target.value)}
                className="rounded-lg bg-zinc-800 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-amber-500"
            >
                {categorias.map((c) => <option key={c}>{c}</option>)}
            </select>
            <button disabled={!tema.trim()} className="flex items-center justify-center gap-2 rounded-lg bg-amber-500 text-black font-semibold px-4 py-2 text-sm disabled:opacity-40">
                <Plus size={16} /> Adicionar tema
            </button>
        </form>
    );
}

export function Pauta() {
    return (
        <ComControle>
            {({ controle, acao }) => (
                <>
                    <Cartao titulo="Adicionar tema" descricao="A rotina escreve primeiro os temas no topo da fila.">
                        <NovoTema categorias={controle.categorias} acao={acao} />
                    </Cartao>
                    <Cartao titulo="Pauta">
                        <ul className="divide-y divide-zinc-800">
                            {controle.pauta.map((p, i) => {
                                const [rotulo, cor] = STATUS_PAUTA[p.status];
                                const naFila = p.status === "fila";
                                return (
                                    <li key={p.id} className="flex flex-wrap items-center gap-3 py-3">
                                        <span className="text-zinc-500 text-sm tabular-nums w-6">{i + 1}.</span>
                                        <div className="flex-1 min-w-[200px]">
                                            <p className="text-sm">{p.tema}</p>
                                            <p className="text-xs text-zinc-500 mt-0.5">
                                                {p.categoria} · prioridade {PRIORIDADES[p.prioridade].toLowerCase()}
                                                {p.sugerido && " · sugerido pela rotina"}
                                            </p>
                                        </div>
                                        <Selo cor={cor}>{rotulo}</Selo>
                                        <div className="flex items-center gap-1">
                                            <button disabled={!naFila} onClick={() => acao({ acao: "subir", id: p.id })} className="p-1.5 rounded text-zinc-400 hover:bg-zinc-800 disabled:opacity-20" aria-label="Subir">
                                                <ArrowUp size={16} />
                                            </button>
                                            <button disabled={!naFila} onClick={() => acao({ acao: "descer", id: p.id })} className="p-1.5 rounded text-zinc-400 hover:bg-zinc-800 disabled:opacity-20" aria-label="Descer">
                                                <ArrowDown size={16} />
                                            </button>
                                            <button disabled={!naFila} onClick={() => acao({ acao: "descartar", id: p.id }, `Descartar o tema "${p.tema}"?`)} className="p-1.5 rounded text-red-400 hover:bg-red-500/10 disabled:opacity-20" aria-label="Descartar">
                                                <Trash2 size={16} />
                                            </button>
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    </Cartao>
                </>
            )}
        </ComControle>
    );
}

// ── Controle: Rotina ────────────────────────────────────────────────────────

export function Rotina() {
    return (
        <ComControle>
            {({ controle }) => {
                const r = controle.rotina;
                return (
                    <>
                        <div className="grid gap-4 grid-cols-1 sm:grid-cols-3">
                            <Cartao>
                                <p className="text-sm text-zinc-400">Próxima execução</p>
                                <p className="text-2xl font-bold mt-1">{r.proxima}</p>
                                <p className="text-xs text-zinc-500 mt-1">{r.frequencia}</p>
                            </Cartao>
                            <Cartao>
                                <p className="text-sm text-zinc-400">Última execução</p>
                                <p className="text-2xl font-bold mt-1 flex items-center gap-2">
                                    {r.ultima.status === "ok" ? <CheckCircle2 className="text-emerald-400" /> : <XCircle className="text-red-400" />}
                                    {r.ultima.em}
                                </p>
                                <p className="text-xs text-zinc-500 mt-1">{r.ultima.resultado}</p>
                            </Cartao>
                            <Cartao>
                                <p className="text-sm text-zinc-400">Temas na fila</p>
                                <p className="text-2xl font-bold mt-1">{controle.pauta.filter((p) => p.status === "fila").length}</p>
                                <p className="text-xs text-zinc-500 mt-1">≈ {controle.pauta.filter((p) => p.status === "fila").length} semanas de conteúdo</p>
                            </Cartao>
                        </div>
                        <Cartao titulo="Histórico">
                            <ul className="divide-y divide-zinc-800 text-sm">
                                {r.historico.map((h) => (
                                    <li key={h.em} className="flex flex-wrap items-center gap-3 py-2.5">
                                        {h.status === "ok" ? <CheckCircle2 size={16} className="text-emerald-400" /> : <XCircle size={16} className="text-red-400" />}
                                        <span className="text-zinc-400 w-36">{h.em}</span>
                                        <span className="flex-1">{h.resultado}</span>
                                    </li>
                                ))}
                            </ul>
                        </Cartao>
                        <p className="text-xs text-zinc-500">
                            Pausar ou mudar o horário da rotina é feito na conta do Claude, não por aqui.
                        </p>
                    </>
                );
            }}
        </ComControle>
    );
}
