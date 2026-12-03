// Seções do blog no painel (ver docs/plano-blog.md, Fase 4):
//   • "Blog" (Análise)      → desempenho dos artigos, vem de /api/painel/dados (campo `blog`)
//   • grupo "Controle"      → fila de revisão, publicados, pauta e rotina, vem de /api/painel/controle
//   • escrita manual e escolha de capa ficam em ./editor.jsx
//
// PROTÓTIPO DE INTERFACE: os endpoints ainda não existem. Enquanto isso, cada
// seção mostra um aviso de "em construção" em vez de quebrar o painel.

import { useState } from "react";
import { Link } from "react-router-dom";
import {
    AlertTriangle, ArrowDown, ArrowUp, Bot, CheckCircle2, Clock, ExternalLink,
    Eye, Images, MessageSquare, PenLine, Plus, Radar, Send, Trash2, Users, XCircle,
} from "lucide-react";
import { Cartao, GraficoBarras, Kpi, Ranking } from "./componentes";
import { ComControle, EmConstrucao } from "./usarControle";
import { CapaEscolhida, SeletorImagem } from "./editor";

const numero = (v) => new Intl.NumberFormat("pt-BR").format(v || 0);
const pct = (v) => `${Math.round(v || 0)}%`;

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
                <Kpi rotulo="Contatos vindos do blog" valor={t.contatos} anterior={a.contatos} ajuda="Cliques em WhatsApp/telefone dentro de um artigo" />
                <Kpi rotulo="Parte do tráfego do site" valor={t.parte} anterior={a.parte} formato={pct} ajuda="Visitas que entraram pelo blog ÷ visitas do site" />
            </div>

            <Cartao titulo="Visualizações por semana" descricao="Passe o mouse para ver qual artigo saiu em cada semana.">
                <GraficoBarras dados={semanas} rotulo="Visualizações do blog por semana" marcarCada={1} />
            </Cartao>

            <Cartao titulo="Desempenho dos artigos">
                <div className="overflow-x-auto -mx-5 px-5">
                    <table className="w-full text-sm min-w-[620px]">
                        <thead className="text-zinc-400 text-xs text-left">
                            <tr>
                                <th className="pb-2 font-normal">Artigo</th>
                                <th className="pb-2 font-normal text-right">Vistas</th>
                                <th className="pb-2 font-normal text-right">Leitura completa</th>
                                <th className="pb-2 font-normal text-right">Contatos</th>
                                <th className="pb-2 font-normal pl-4">Origem principal</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-800">
                            {b.posts.map((p) => (
                                <tr key={p.titulo}>
                                    <td className="py-2.5 pr-3">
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
                <Cartao titulo="Precisam de atualização" descricao="Artigos sem leitura completa nos últimos 60 dias.">
                    {b.semLeitura.length === 0 ? (
                        <p className="text-sm text-zinc-400">Nenhuma. Tudo em dia.</p>
                    ) : (
                        <ul className="space-y-3 text-sm">
                            {b.semLeitura.map((p) => (
                                <li key={p.titulo} className="flex items-center gap-3">
                                    <AlertTriangle size={16} className="text-amber-500 shrink-0" />
                                    <span className="flex-1">{p.titulo}</span>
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

function ItemFila({ item, acao, imagens }) {
    const [ajuste, setAjuste] = useState("");
    const [pedindo, setPedindo] = useState(false);
    const [seletor, setSeletor] = useState(false);
    return (
        <Cartao>
            <div className="flex flex-wrap items-start gap-4">
                <CapaEscolhida url={item.capa} aoTrocar={() => setSeletor(true)} compacta />
                <div className="flex-1 min-w-[240px]">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                        {item.autoria === "equipe" ? <Selo cor="azul">escrito pela equipe</Selo> : <Selo><Bot size={12} /> rotina</Selo>}
                        {item.rascunho && <Selo cor="ambar">rascunho</Selo>}
                        <span>·</span>
                        <span>{item.categoria}</span>
                        <span>·</span>
                        <span>escrito em {item.criadoEm}</span>
                        <span>·</span>
                        <a href={item.url} target="_blank" rel="noopener noreferrer" className="hover:text-zinc-200 underline">PR #{item.pr}</a>
                    </div>
                    <h3 className="text-lg font-semibold mt-1">{item.titulo}</h3>
                    <p className="text-sm text-zinc-400 mt-1">{item.resumo}</p>
                    <div className="flex flex-wrap items-center gap-2 mt-3">
                        <SeloCi ci={item.ci} />
                        {item.slug && <Selo>{item.palavras} palavras</Selo>}
                        {item.slug && <Selo>{item.fontes} fontes oficiais</Selo>}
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
                    <Link
                        to={`?secao=escrever&pr=${item.pr}`}
                        className="flex items-center justify-center gap-2 rounded-lg border border-zinc-700 px-3 py-2 text-sm hover:bg-zinc-800"
                    >
                        <PenLine size={16} /> Editar texto
                    </Link>
                    <button
                        disabled={item.ci !== "ok"}
                        onClick={() => acao({ acao: "publicar", pr: item.pr }, `Publicar "${item.titulo}" no site?`)}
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
                        onClick={() => acao({ acao: "recusar", pr: item.pr }, `Recusar "${item.titulo}"? O tema vai para "descartado" na pauta.`)}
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
            {seletor && (
                <SeletorImagem
                    imagens={imagens}
                    valor={item.capa}
                    aoFechar={() => setSeletor(false)}
                    termoInicial={item.titulo}
                    aoEscolher={(esc) => {
                        acao({ acao: "trocar-capa", pr: item.pr, imagem: esc.imagem });
                        setSeletor(false);
                    }}
                />
            )}
        </Cartao>
    );
}

export function FilaRevisao() {
    return (
        <ComControle>
            {({ controle, acao }) => (
                <>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <p className="text-sm text-zinc-400">
                            Textos da rotina automática e da equipe. Nada vai para o site sem alguém clicar em <strong className="text-zinc-200">Publicar</strong>.
                        </p>
                        <Link
                            to="?secao=escrever"
                            className="flex items-center gap-2 rounded-lg bg-zinc-100 text-black font-semibold px-4 py-2 text-sm"
                        >
                            <PenLine size={16} /> Escrever artigo
                        </Link>
                    </div>
                    {controle.fila.length === 0 ? (
                        <Cartao><p className="text-sm text-zinc-400">Nenhum artigo esperando revisão.</p></Cartao>
                    ) : (
                        controle.fila.map((item) => <ItemFila key={item.pr} item={item} acao={acao} imagens={controle.imagens} />)
                    )}
                </>
            )}
        </ComControle>
    );
}

// ── Controle: Publicados ────────────────────────────────────────────────────

function LinhaPublicado({ p, acao, imagens }) {
    const [seletor, setSeletor] = useState(false);
    return (
        <li className="flex flex-wrap items-center gap-4 py-4">
            <button
                onClick={() => setSeletor(true)}
                className="group relative w-36 aspect-[1200/630] rounded-lg overflow-hidden bg-zinc-800 border border-zinc-700 shrink-0"
                aria-label={`Trocar imagem de "${p.titulo}"`}
            >
                {p.capa && <img src={p.capa} alt="" className="w-full h-full object-cover" />}
                <span className="absolute inset-0 flex items-center justify-center gap-1.5 bg-black/60 text-xs opacity-0 group-hover:opacity-100 transition-opacity">
                    <Images size={14} /> Trocar imagem
                </span>
            </button>
            <div className="flex-1 min-w-[220px]">
                <a href={`/blog/${p.slug}`} target="_blank" rel="noopener noreferrer" className="hover:text-amber-400 inline-flex items-center gap-1.5 font-medium">
                    {p.titulo} <ExternalLink size={12} className="text-zinc-500" />
                </a>
                <p className="text-xs text-zinc-500 mt-1">
                    {p.agendado ? (
                        <span className="text-amber-400 font-medium">Agendado: aparece no site em {p.publicadoEm}</span>
                    ) : (
                        <>Publicado em {p.publicadoEm}</>
                    )}{" "}
                    · {numero(p.vistas)} vistas · {numero(p.contatos)} contatos
                    {p.credito && ` · Foto: ${p.credito.autor} / ${p.credito.fonte}`}
                </p>
            </div>
            <div className="flex flex-wrap items-center gap-1">
                <Link
                    to={`?secao=escrever&slug=${p.slug}`}
                    className="flex items-center gap-1.5 text-xs text-zinc-200 px-3 py-1.5 rounded-lg border border-zinc-700 hover:bg-zinc-800"
                >
                    <PenLine size={14} /> Editar
                </Link>
                <button
                    onClick={() => setSeletor(true)}
                    className="flex items-center gap-1.5 text-xs text-zinc-200 px-3 py-1.5 rounded-lg border border-zinc-700 hover:bg-zinc-800"
                >
                    <Images size={14} /> Trocar imagem
                </button>
                <button
                    onClick={() =>
                        acao(
                            { acao: "atualizar", slug: p.slug },
                            `Pedir à rotina para revisar e atualizar "${p.titulo}" na próxima execução?`
                        )
                    }
                    className="text-xs text-zinc-300 hover:text-white px-2 py-1.5 rounded hover:bg-zinc-800"
                >
                    Pedir à rotina
                </button>
                <button
                    onClick={() => acao({ acao: "despublicar", slug: p.slug }, `Tirar "${p.titulo}" do site?`)}
                    className="text-xs text-red-400 px-2 py-1.5 rounded hover:bg-red-500/10"
                >
                    Despublicar
                </button>
            </div>
            {seletor && (
                <SeletorImagem
                    imagens={imagens}
                    valor={p.capa}
                    termoInicial={p.titulo}
                    aoFechar={() => setSeletor(false)}
                    aoEscolher={(esc) => {
                        acao(
                            { acao: "trocar-capa", slug: p.slug, imagem: esc.imagem },
                            `Trocar a imagem de "${p.titulo}"? A troca passa pela fila de revisão antes de ir para o site.`
                        );
                        setSeletor(false);
                    }}
                />
            )}
        </li>
    );
}

export function Publicados() {
    return (
        <ComControle>
            {({ controle, acao }) => (
                <Cartao titulo="Artigos no ar" descricao="Números dos últimos 30 dias. Edite o texto ou troque a imagem de qualquer artigo publicado.">
                    <ul className="divide-y divide-zinc-800">
                        {controle.publicados.map((p) => (
                            <LinhaPublicado key={p.slug} p={p} acao={acao} imagens={controle.imagens} />
                        ))}
                    </ul>
                </Cartao>
            )}
        </ComControle>
    );
}

// ── Controle: Pauta ─────────────────────────────────────────────────────────

const STATUS_PAUTA = {
    "em-producao": ["Em produção", "azul"],
    fila: ["Na fila", "zinc"],
    "aguardando-confirmacao": ["Aguardando ato oficial", "ambar"],
    publicado: ["Publicado", "verde"],
    descartado: ["Descartado", "vermelho"],
    atualizacao: ["Atualizar artigo", "ambar"],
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

const CONFIRMACAO = {
    oficial: ["fonte oficial", "verde"],
    secundaria: ["confirmação secundária", "ambar"],
    projecao: ["projeção de mercado", "vermelho"],
};

function Origem({ p }) {
    if (p.origem === "radar") {
        const [rotulo, cor] = CONFIRMACAO[p.radar?.confirmacao] || ["", "zinc"];
        return (
            <>
                <Selo cor="azul"><Radar size={12} /> Radar da Reforma · {p.radar?.edicao}</Selo>
                {rotulo && <Selo cor={cor}>{rotulo}</Selo>}
            </>
        );
    }
    if (p.origem === "rotina") return <Selo><Bot size={12} /> sugerido pela rotina</Selo>;
    return <Selo><Users size={12} /> equipe</Selo>;
}

export function Pauta() {
    return (
        <ComControle>
            {({ controle, acao }) => (
                <>
                    <Cartao titulo="Adicionar tema" descricao="A rotina escreve primeiro os temas no topo da fila. Temas do Radar da Reforma entram sozinhos; os que ainda não têm ato oficial ficam aguardando.">
                        <NovoTema categorias={controle.categorias} acao={acao} />
                    </Cartao>
                    <Cartao titulo="Pauta">
                        <ul className="divide-y divide-zinc-800">
                            {controle.pauta.map((p, i) => {
                                const [rotulo, cor] = STATUS_PAUTA[p.status] || [p.status, "zinc"];
                                const naFila = p.status === "fila";
                                const descartavel = naFila || p.status === "atualizacao";
                                return (
                                    <li key={p.id} className="flex flex-wrap items-center gap-3 py-3">
                                        <span className="text-zinc-500 text-sm tabular-nums w-6">{i + 1}.</span>
                                        <div className="flex-1 min-w-[200px]">
                                            <p className="text-sm">{p.tema}</p>
                                            <p className="text-xs text-zinc-500 mt-0.5">
                                                {p.categoria} · prioridade {(PRIORIDADES[p.prioridade] || p.prioridade || "—").toLowerCase()}
                                                {p.radar?.prazo && <span className="text-amber-400"> · prazo {p.radar.prazo}</span>}
                                            </p>
                                            <p className="text-xs text-zinc-500 mt-1 flex flex-wrap items-center gap-2">
                                                <Origem p={p} />
                                                {p.observacoes && <span>{p.observacoes}</span>}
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
                                            <button disabled={!descartavel} onClick={() => acao({ acao: "descartar", id: p.id }, `Descartar o tema "${p.tema}"?`)} className="p-1.5 rounded text-red-400 hover:bg-red-500/10 disabled:opacity-20" aria-label="Descartar">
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

function IconeStatus({ status, tamanho }) {
    if (status === "ok") return <CheckCircle2 size={tamanho} className="text-emerald-400" />;
    if (status === "aberto") return <Clock size={tamanho} className="text-amber-400" />;
    return <XCircle size={tamanho} className="text-red-400" />;
}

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
                                <p className="text-sm text-zinc-400">Último artigo da rotina</p>
                                {r.ultima ? (
                                    <>
                                        <p className="text-2xl font-bold mt-1 flex items-center gap-2">
                                            <IconeStatus status={r.ultima.status} />
                                            {r.ultima.em}
                                        </p>
                                        <p className="text-xs text-zinc-500 mt-1">{r.ultima.resultado}</p>
                                    </>
                                ) : (
                                    <p className="text-sm text-zinc-400 mt-2">A rotina ainda não abriu nenhum PR.</p>
                                )}
                            </Cartao>
                            <Cartao>
                                <p className="text-sm text-zinc-400">Temas na fila</p>
                                <p className="text-2xl font-bold mt-1">{controle.pauta.filter((p) => p.status === "fila").length}</p>
                                <p className="text-xs text-zinc-500 mt-1">≈ {controle.pauta.filter((p) => p.status === "fila").length} semanas de conteúdo</p>
                            </Cartao>
                        </div>
                        <Cartao titulo="Histórico" descricao="Últimos PRs do blog, da rotina e da equipe.">
                            {r.historico.length === 0 ? (
                                <p className="text-sm text-zinc-400">Nenhum PR do blog ainda.</p>
                            ) : (
                                <ul className="divide-y divide-zinc-800 text-sm">
                                    {r.historico.map((h, i) => (
                                        <li key={`${h.em}-${i}`} className="flex flex-wrap items-center gap-3 py-2.5">
                                            <IconeStatus status={h.status} tamanho={16} />
                                            <span className="text-zinc-400 w-36">{h.em}</span>
                                            <span className="flex-1">{h.resultado}</span>
                                            <Selo>{h.autoria === "equipe" ? "equipe" : "rotina"}</Selo>
                                        </li>
                                    ))}
                                </ul>
                            )}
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
