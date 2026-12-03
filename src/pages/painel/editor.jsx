// Escrita manual de artigos e escolha da imagem de capa (ver
// docs/plano-blog.md, seção 4.4b). A equipe pode:
//   • escrever um artigo do zero, sem a rotina;
//   • editar um texto da rotina (fila de revisão) ou um já publicado;
//   • escolher a capa na biblioteca de fotos ou enviar uma foto nova.
// Todo artigo continua assinado só pela "Equipe Domingos".
//
// Tudo é gravado pelo servidor (/api/painel/controle) como PR com a label
// blog-auto: nada vai ao ar sem alguém clicar em Publicar na fila de revisão.

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Check, Images, Plus, Save, Search, Send, Trash2, Upload, X } from "lucide-react";
import { Cartao } from "./componentes";
import { ComControle, EmConstrucao } from "./usarControle";

export const MODELO_ARTIGO = `## Em resumo

-

## Para quem é



## Passo a passo

1.

## Prazos e valores



## Erros comuns

-

## Perguntas frequentes

### `;

// ── Seletor de imagem de capa ───────────────────────────────────────────────

// Banco de imagens externo usado na busca. Hoje é o Pixabay; para trocar de
// banco, muda só isto e buscarImagens em api/_lib/blogControle.js.
const BANCO_IMAGENS = { id: "pixabay", nome: "Pixabay", site: "https://pixabay.com" };

// Busca pelo backend (/api/painel/controle, acao "buscar-imagens"): a chave
// do banco (PIXABAY_API_KEY) fica só no servidor, nunca no navegador.
function BuscaBancoImagens({ escolhida, aoMarcar, termoInicial }) {
    const [termo, setTermo] = useState(termoInicial || "");
    const [fotos, setFotos] = useState(null);
    const [estado, setEstado] = useState("");

    async function buscar(e) {
        e?.preventDefault();
        if (!termo.trim()) return;
        setEstado("buscando");
        try {
            const r = await fetch("/api/painel/controle", {
                method: "POST",
                credentials: "same-origin",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ acao: "buscar-imagens", termo }),
            });
            const json = await r.json().catch(() => ({}));
            if (!r.ok) throw new Error(json.error);
            setFotos(json.fotos || []);
            setEstado("");
        } catch (e) {
            setEstado(e.message || "Não foi possível buscar agora.");
        }
    }

    return (
        <div>
            <form onSubmit={buscar} className="flex gap-2">
                <input
                    value={termo}
                    onChange={(e) => setTermo(e.target.value)}
                    placeholder="Ex.: documentos, calculadora, plantação, nota fiscal"
                    className="flex-1 rounded-lg bg-zinc-800 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-amber-500"
                />
                <button className="flex items-center gap-2 rounded-lg bg-zinc-100 text-black font-semibold px-4 py-2 text-sm">
                    <Search size={16} /> Buscar
                </button>
            </form>
            <p className="text-xs text-zinc-500 mt-2">
                Prefira objetos, documentos e lugares. Fotos com rostos de desconhecidos podem parecer que são a equipe.
            </p>
            {estado === "buscando" && <p className="text-sm text-zinc-400 mt-4">Buscando…</p>}
            {estado && estado !== "buscando" && <p className="text-sm text-red-400 mt-4">{estado}</p>}
            {fotos && fotos.length === 0 && <p className="text-sm text-zinc-400 mt-4">Nada encontrado. Tente outro termo.</p>}
            {fotos?.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 mt-4">
                    {fotos.map((f) => (
                        <Miniatura
                            key={f.id}
                            url={f.url}
                            nome={`${f.autor} · ${BANCO_IMAGENS.nome}`}
                            ativa={escolhida?.url === f.url}
                            aoClicar={() =>
                                aoMarcar({
                                    url: f.url,
                                    imagem: { pixabay: { url: f.original, autor: f.autor, link: f.link } },
                                    credito: { autor: f.autor, link: f.link, fonte: BANCO_IMAGENS.nome },
                                })
                            }
                        />
                    ))}
                </div>
            )}
            <p className="text-[11px] text-zinc-500 mt-4">
                Fotos do <a href={BANCO_IMAGENS.site} target="_blank" rel="noopener noreferrer" className="underline">{BANCO_IMAGENS.nome}</a>.
                Ao usar, uma cópia é guardada na biblioteca do site com o crédito do fotógrafo.
            </p>
        </div>
    );
}

function Miniatura({ url, nome, ativa, aoClicar, selo }) {
    return (
        <button
            onClick={aoClicar}
            aria-pressed={ativa}
            className={`group relative aspect-[1200/630] rounded-lg overflow-hidden border-2 ${ativa ? "border-amber-500" : "border-transparent hover:border-zinc-600"}`}
        >
            <img src={url} alt={nome} className="w-full h-full object-cover" />
            {selo && <span className="absolute top-2 left-2 rounded-full bg-black/75 px-2 py-0.5 text-[10px]">{selo}</span>}
            <span className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/90 to-transparent text-[11px] text-left px-2 pt-4 pb-1 truncate">
                {nome}
            </span>
            {ativa && (
                <span className="absolute top-2 right-2 w-6 h-6 rounded-full bg-amber-500 text-black flex items-center justify-center">
                    <Check size={14} />
                </span>
            )}
        </button>
    );
}

export function SeletorImagem({ imagens, valor, aoEscolher, aoFechar, termoInicial }) {
    const [aba, setAba] = useState("propria");
    const [enviadas, setEnviadas] = useState([]);
    const [escolhida, setEscolhida] = useState(valor ? { url: valor } : null);
    const [erro, setErro] = useState("");
    const arquivo = useRef(null);
    const todas = [...enviadas, ...imagens];

    // A foto vai junto com o artigo; o servidor converte para WebP 1200×630 e
    // grava em public/blog/imagens/ no mesmo PR.
    function enviar(e) {
        const f = e.target.files?.[0];
        if (!f) return;
        if (f.size > 3 * 1024 * 1024) {
            setErro("A foto passa de 3 MB. Reduza o tamanho e tente de novo.");
            return;
        }
        setErro("");
        const leitor = new FileReader();
        leitor.onload = () => {
            const nova = { id: `nova-${Date.now()}`, url: leitor.result, nome: f.name, nova: true };
            setEnviadas((l) => [nova, ...l]);
            setEscolhida({ url: nova.url, imagem: { upload: leitor.result } });
        };
        leitor.readAsDataURL(f);
    }

    const abas = [
        ["propria", "Fotos do escritório"],
        ["banco", `Buscar no ${BANCO_IMAGENS.nome}`],
    ];

    return (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Escolher imagem de capa">
            <div className="w-full max-w-4xl max-h-[90vh] flex flex-col bg-zinc-950 border border-zinc-800 rounded-2xl">
                <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800">
                    <div>
                        <h2 className="font-semibold">Imagem de capa</h2>
                        <p className="text-xs text-zinc-400">Aparece no card do blog, no topo do artigo e na prévia do WhatsApp.</p>
                    </div>
                    <button onClick={aoFechar} className="p-1 text-zinc-400 hover:text-white" aria-label="Fechar">
                        <X size={20} />
                    </button>
                </div>

                <div className="flex gap-1 px-5 pt-4" role="tablist">
                    {abas.map(([id, rotulo]) => (
                        <button
                            key={id}
                            role="tab"
                            aria-selected={aba === id}
                            onClick={() => setAba(id)}
                            className={`rounded-full px-4 py-1.5 text-sm ${aba === id ? "bg-amber-500 text-black font-semibold" : "text-zinc-300 hover:bg-zinc-800"}`}
                        >
                            {rotulo}
                        </button>
                    ))}
                </div>

                <div className="overflow-y-auto p-5">
                    {aba === "propria" ? (
                        <>
                            <button
                                onClick={() => arquivo.current?.click()}
                                className="w-full flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-zinc-700 hover:border-amber-500 py-5 text-sm text-zinc-300"
                            >
                                <Upload size={18} /> Enviar foto do computador ou celular
                                <span className="text-zinc-500">(JPG, PNG ou WebP · até 3 MB)</span>
                            </button>
                            <input ref={arquivo} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={enviar} />
                            {erro && <p className="text-sm text-red-400 mt-2">{erro}</p>}

                            <p className="text-xs uppercase tracking-wider text-zinc-500 mt-6 mb-3">Biblioteca de fotos</p>
                            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                                {todas.map((img) => (
                                    <Miniatura
                                        key={img.id}
                                        url={img.url}
                                        nome={`${img.nova ? "Enviada agora · " : ""}${img.nome}`}
                                        selo={img.credito ? img.credito.fonte : null}
                                        ativa={escolhida?.url === img.url}
                                        aoClicar={() =>
                                            setEscolhida(img.nova ? { url: img.url, imagem: { upload: img.url } } : { url: img.url, imagem: { biblioteca: img.url }, credito: img.credito })
                                        }
                                    />
                                ))}
                            </div>
                        </>
                    ) : (
                        <BuscaBancoImagens escolhida={escolhida} aoMarcar={setEscolhida} termoInicial={termoInicial} />
                    )}
                </div>

                <div className="flex items-center justify-between gap-2 px-5 py-4 border-t border-zinc-800">
                    <p className="text-xs text-zinc-500 truncate">
                        {escolhida?.credito ? `Foto: ${escolhida.credito.autor} / ${escolhida.credito.fonte}` : imagens.length === 0 ? "A biblioteca ainda está vazia: envie uma foto ou busque no banco." : ""}
                    </p>
                    <div className="flex gap-2 shrink-0">
                        <button onClick={aoFechar} className="rounded-lg px-4 py-2 text-sm text-zinc-300 hover:bg-zinc-800">Cancelar</button>
                        <button
                            disabled={!escolhida?.imagem}
                            onClick={() => aoEscolher(escolhida)}
                            className="rounded-lg bg-amber-500 text-black font-semibold px-4 py-2 text-sm disabled:opacity-40"
                        >
                            Usar esta imagem
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

export function CapaEscolhida({ url, aoTrocar, compacta = false }) {
    return (
        <div className={compacta ? "w-full sm:w-44" : ""}>
            <div className="relative aspect-[1200/630] rounded-lg overflow-hidden bg-zinc-800 border border-zinc-700">
                {url ? (
                    <img src={url} alt="Capa do artigo" className="w-full h-full object-cover" />
                ) : (
                    <div className="w-full h-full flex items-center justify-center text-zinc-500 text-xs">Sem imagem</div>
                )}
            </div>
            <button onClick={aoTrocar} className="mt-2 w-full flex items-center justify-center gap-2 rounded-lg border border-zinc-700 px-3 py-2 text-sm hover:bg-zinc-800">
                <Images size={16} /> {url ? "Trocar imagem" : "Escolher imagem"}
            </button>
        </div>
    );
}

// ── Editor ──────────────────────────────────────────────────────────────────

const VAZIA = { titulo: "", categoria: "", resumo: "", conteudo: MODELO_ARTIGO, capa: "", fontes: [{ titulo: "", url: "" }], publicarEm: "" };

// O que vai para o servidor: só os campos do artigo (a capa nova vai em `imagem`).
function paraEnvio(c) {
    const { titulo, categoria, resumo, conteudo, publicarEm, fontes } = c;
    return { titulo, categoria, resumo, conteudo, publicarEm, fontes: fontes.filter((f) => f.titulo || f.url) };
}

function Campo({ rotulo, ajuda, children }) {
    return (
        <label className="block text-sm">
            <span className="font-medium">{rotulo}</span>
            {ajuda && <span className="block text-xs text-zinc-500 mt-0.5">{ajuda}</span>}
            <div className="mt-1.5">{children}</div>
        </label>
    );
}

const entrada = "w-full rounded-lg bg-zinc-800 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-amber-500";

function Formulario({ controle, acao, inicial, origem, pr, slug }) {
    const [c, setC] = useState(() => ({ ...VAZIA, categoria: controle.categorias[0], ...inicial }));
    const [seletor, setSeletor] = useState(false);
    const mudar = (campo) => (e) => setC((x) => ({ ...x, [campo]: e.target.value }));
    const mudarFonte = (i, campo) => (e) =>
        setC((x) => ({ ...x, fontes: x.fontes.map((f, j) => (j === i ? { ...f, [campo]: e.target.value } : f)) }));
    const palavras = c.conteudo
        .split("\n")
        .filter((linha) => !linha.trim().startsWith("#"))
        .join(" ")
        .split(/\s+/)
        .filter((p) => /\p{L}/u.test(p)).length;
    const pronto = c.titulo.trim() && c.resumo.trim() && (c.capa || c.imagem) && palavras >= 150;
    const enviarComo = (tipo, confirmacao) =>
        acao(
            {
                acao: tipo,
                artigo: paraEnvio(c),
                ...(c.imagem ? { imagem: c.imagem } : {}),
                ...(pr ? { pr: Number(pr) } : {}),
                ...(slug ? { slug } : {}),
            },
            confirmacao
        );

    return (
        <div className="grid gap-6 xl:grid-cols-[1fr_320px] items-start">
            <div className="space-y-6">
                {origem && <p className="text-sm text-zinc-400">{origem}</p>}
                <Cartao>
                    <div className="space-y-4">
                        <Campo rotulo="Título">
                            <input value={c.titulo} onChange={mudar("titulo")} className={entrada} placeholder="Ex.: Como emitir nota fiscal de serviço em Itaí" />
                        </Campo>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Campo rotulo="Categoria">
                                <select value={c.categoria} onChange={mudar("categoria")} className={entrada}>
                                    {controle.categorias.map((x) => <option key={x}>{x}</option>)}
                                </select>
                            </Campo>
                            <Campo rotulo="Publicar em" ajuda={slug ? "Artigo já publicado: a data original é mantida" : "Vazio = data de hoje; uma data futura agenda o artigo"}>
                                <input type="date" value={c.publicarEm} onChange={mudar("publicarEm")} className={entrada} disabled={Boolean(slug)} />
                            </Campo>
                        </div>
                        <Campo rotulo="Resumo" ajuda="Uma ou duas frases. Aparece no card do blog e no Google.">
                            <textarea value={c.resumo} onChange={mudar("resumo")} rows={2} className={entrada} />
                        </Campo>
                    </div>
                </Cartao>

                <Cartao titulo="Texto" descricao="Use ## para títulos de seção, - para listas e 1. para passo a passo. O modelo do artigo já vem preenchido.">
                    <textarea
                        value={c.conteudo}
                        onChange={mudar("conteudo")}
                        rows={22}
                        className={`${entrada} font-mono leading-relaxed`}
                        spellCheck
                    />
                    <p className="text-xs text-zinc-500 mt-2">{palavras} palavras · recomendado de 700 a 1.400</p>
                </Cartao>

                <Cartao titulo="Fontes oficiais" descricao="Links de gov.br, Receita Federal, Planalto, Sefaz-SP ou eSocial.">
                    <div className="space-y-2">
                        {c.fontes.map((f, i) => (
                            <div key={i} className="flex flex-col sm:flex-row gap-2">
                                <input value={f.titulo} onChange={mudarFonte(i, "titulo")} placeholder="Nome da fonte" className={`${entrada} sm:w-64`} />
                                <input value={f.url} onChange={mudarFonte(i, "url")} placeholder="https://www.gov.br/..." className={entrada} />
                                <button
                                    onClick={() => setC((x) => ({ ...x, fontes: x.fontes.filter((_, j) => j !== i) }))}
                                    className="p-2 rounded text-red-400 hover:bg-red-500/10 self-start"
                                    aria-label="Remover fonte"
                                >
                                    <Trash2 size={16} />
                                </button>
                            </div>
                        ))}
                        <button
                            onClick={() => setC((x) => ({ ...x, fontes: [...x.fontes, { titulo: "", url: "" }] }))}
                            className="flex items-center gap-2 text-sm text-amber-400 hover:text-amber-300"
                        >
                            <Plus size={16} /> Adicionar fonte
                        </button>
                    </div>
                </Cartao>
            </div>

            <div className="space-y-6 xl:sticky xl:top-24">
                <Cartao titulo="Imagem de capa">
                    <CapaEscolhida url={c.capa} aoTrocar={() => setSeletor(true)} />
                </Cartao>
                <Cartao>
                    <p className="text-xs text-zinc-400 mb-3">
                        Assinatura: <strong className="text-zinc-200">Equipe Domingos</strong>
                    </p>
                    <div className="space-y-2">
                        <button
                            onClick={() => enviarComo("salvar-rascunho")}
                            className="w-full flex items-center justify-center gap-2 rounded-lg border border-zinc-700 px-3 py-2 text-sm hover:bg-zinc-800"
                        >
                            <Save size={16} /> Salvar rascunho
                        </button>
                        <button
                            disabled={!pronto}
                            onClick={() => enviarComo("enviar-revisao", "Enviar para a fila de revisão? Ele ganha uma prévia antes de ir para o site.")}
                            className="w-full flex items-center justify-center gap-2 rounded-lg bg-amber-500 text-black font-semibold px-3 py-2 text-sm disabled:opacity-40"
                        >
                            <Send size={16} /> Enviar para revisão
                        </button>
                    </div>
                    {!pronto && (
                        <p className="text-xs text-zinc-500 mt-3">Para enviar: título, resumo, imagem de capa e pelo menos 150 palavras.</p>
                    )}
                </Cartao>
            </div>

            {seletor && (
                <SeletorImagem
                    imagens={controle.imagens}
                    valor={c.capa}
                    aoFechar={() => setSeletor(false)}
                    termoInicial={c.titulo}
                    aoEscolher={(esc) => {
                        setC((x) => ({ ...x, capa: esc.url, credito: esc.credito || null, imagem: esc.imagem }));
                        setSeletor(false);
                    }}
                />
            )}
        </div>
    );
}

// Carrega o texto completo de um artigo (PR da fila ou publicado) para editar.
function useArtigoParaEditar(pr, slug) {
    const chave = pr ? `pr:${pr}` : slug;
    const [estado, setEstado] = useState({ chave: null });
    useEffect(() => {
        if (!chave) return undefined;
        let ativo = true;
        fetch(`/api/painel/controle?editar=${encodeURIComponent(chave)}`, { credentials: "same-origin" })
            .then(async (r) => ({ ok: r.ok, json: await r.json().catch(() => ({})) }))
            .catch(() => ({ ok: false, json: { error: "Falha de conexão." } }))
            .then(({ ok, json }) => ativo && setEstado({ chave, artigo: ok ? json : null, erro: ok ? "" : json.error }));
        return () => {
            ativo = false;
        };
    }, [chave]);
    if (!chave) return { pronto: true, artigo: null };
    return estado.chave === chave ? { pronto: true, ...estado } : { pronto: false };
}

export function EscreverArtigo() {
    const [params] = useSearchParams();
    const slug = params.get("slug");
    const pr = params.get("pr");
    const carregado = useArtigoParaEditar(pr, slug);
    return (
        <ComControle>
            {({ controle, acao }) => {
                if (!carregado.pronto) return <p className="text-zinc-400 text-sm">Carregando o artigo…</p>;
                if (carregado.erro) return <EmConstrucao titulo="Não foi possível abrir o artigo" texto={carregado.erro} />;
                const a = carregado.artigo;
                const origem = a
                    ? slug
                        ? `Editando "${a.titulo}", que já está no ar. A alteração passa pela fila de revisão antes de substituir a versão publicada.`
                        : `Editando o texto do PR #${pr}: "${a.titulo}". As mudanças entram no mesmo PR.`
                    : "Novo artigo escrito pela equipe. Ele segue o mesmo caminho da rotina: fila de revisão, prévia e Publicar.";
                const inicial = a ? { ...a, fontes: a.fontes?.length ? a.fontes : VAZIA.fontes } : {};
                return <Formulario key={slug || pr || "nova"} controle={controle} acao={acao} inicial={inicial} origem={origem} pr={pr} slug={slug} />;
            }}
        </ComControle>
    );
}
