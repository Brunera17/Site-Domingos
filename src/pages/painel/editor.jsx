// Escrita manual de cartilhas e escolha da imagem de capa (ver
// docs/plano-blog-cartilha.md, seção 4.6). A equipe pode:
//   • escrever uma cartilha do zero, sem a rotina;
//   • editar um texto da rotina (fila de revisão) ou um já publicado;
//   • escolher a capa na biblioteca de fotos ou enviar uma foto nova.
// Toda cartilha continua assinada só pela "Equipe Domingos".
//
// PROTÓTIPO DE INTERFACE: usa /api/painel/controle, que ainda não existe.

import { useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Check, Images, Plus, Save, Send, Trash2, Upload, X } from "lucide-react";
import { Cartao } from "./componentes";
import { ComControle } from "./usarControle";

export const MODELO_CARTILHA = `## Em resumo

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

export function SeletorImagem({ imagens, valor, aoEscolher, aoFechar }) {
    const [enviadas, setEnviadas] = useState([]);
    const [escolhida, setEscolhida] = useState(valor);
    const arquivo = useRef(null);
    const todas = [...enviadas, ...imagens];

    function enviar(e) {
        const f = e.target.files?.[0];
        if (!f) return;
        // No backend: POST /api/painel/controle { acao: "enviar-imagem" }, que
        // converte para WebP 1200×630 e grava em public/blog/imagens/.
        const nova = { id: `nova-${Date.now()}`, url: URL.createObjectURL(f), nome: f.name, nova: true };
        setEnviadas((l) => [nova, ...l]);
        setEscolhida(nova.url);
    }

    return (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Escolher imagem de capa">
            <div className="w-full max-w-4xl max-h-[90vh] flex flex-col bg-zinc-950 border border-zinc-800 rounded-2xl">
                <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800">
                    <div>
                        <h2 className="font-semibold">Imagem de capa</h2>
                        <p className="text-xs text-zinc-400">Aparece no card do blog, no topo da cartilha e na prévia do WhatsApp.</p>
                    </div>
                    <button onClick={aoFechar} className="p-1 text-zinc-400 hover:text-white" aria-label="Fechar">
                        <X size={20} />
                    </button>
                </div>

                <div className="overflow-y-auto p-5">
                    <button
                        onClick={() => arquivo.current?.click()}
                        className="w-full flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-zinc-700 hover:border-amber-500 py-5 text-sm text-zinc-300"
                    >
                        <Upload size={18} /> Enviar foto do computador ou celular
                        <span className="text-zinc-500">(JPG, PNG ou WebP · até 8 MB)</span>
                    </button>
                    <input ref={arquivo} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={enviar} />

                    <p className="text-xs uppercase tracking-wider text-zinc-500 mt-6 mb-3">Biblioteca de fotos</p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                        {todas.map((img) => {
                            const ativa = escolhida === img.url;
                            return (
                                <button
                                    key={img.id}
                                    onClick={() => setEscolhida(img.url)}
                                    aria-pressed={ativa}
                                    className={`group relative aspect-[1200/630] rounded-lg overflow-hidden border-2 ${ativa ? "border-amber-500" : "border-transparent hover:border-zinc-600"}`}
                                >
                                    <img src={img.url} alt={img.nome} className="w-full h-full object-cover" />
                                    <span className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/90 to-transparent text-[11px] text-left px-2 pt-4 pb-1 truncate">
                                        {img.nova ? "Enviada agora · " : ""}{img.nome}
                                    </span>
                                    {ativa && (
                                        <span className="absolute top-2 right-2 w-6 h-6 rounded-full bg-amber-500 text-black flex items-center justify-center">
                                            <Check size={14} />
                                        </span>
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </div>

                <div className="flex justify-end gap-2 px-5 py-4 border-t border-zinc-800">
                    <button onClick={aoFechar} className="rounded-lg px-4 py-2 text-sm text-zinc-300 hover:bg-zinc-800">Cancelar</button>
                    <button
                        disabled={!escolhida}
                        onClick={() => aoEscolher(escolhida)}
                        className="rounded-lg bg-amber-500 text-black font-semibold px-4 py-2 text-sm disabled:opacity-40"
                    >
                        Usar esta imagem
                    </button>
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
                    <img src={url} alt="Capa da cartilha" className="w-full h-full object-cover" />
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

const VAZIA = { titulo: "", categoria: "", resumo: "", conteudo: MODELO_CARTILHA, capa: "", fontes: [{ titulo: "", url: "" }], publicarEm: "" };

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

function Formulario({ controle, acao, inicial, origem }) {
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
    const pronto = c.titulo.trim() && c.resumo.trim() && c.capa && palavras >= 150;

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
                            <Campo rotulo="Publicar em" ajuda="Vazio = assim que for aprovada">
                                <input type="date" value={c.publicarEm} onChange={mudar("publicarEm")} className={entrada} />
                            </Campo>
                        </div>
                        <Campo rotulo="Resumo" ajuda="Uma ou duas frases. Aparece no card do blog e no Google.">
                            <textarea value={c.resumo} onChange={mudar("resumo")} rows={2} className={entrada} />
                        </Campo>
                    </div>
                </Cartao>

                <Cartao titulo="Texto" descricao="Use ## para títulos de seção, - para listas e 1. para passo a passo. O modelo da cartilha já vem preenchido.">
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
                            onClick={() => acao({ acao: "salvar-rascunho", cartilha: c })}
                            className="w-full flex items-center justify-center gap-2 rounded-lg border border-zinc-700 px-3 py-2 text-sm hover:bg-zinc-800"
                        >
                            <Save size={16} /> Salvar rascunho
                        </button>
                        <button
                            disabled={!pronto}
                            onClick={() => acao({ acao: "enviar-revisao", cartilha: c }, "Enviar para a fila de revisão? Ela ganha uma prévia antes de ir para o site.")}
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
                    aoEscolher={(url) => {
                        setC((x) => ({ ...x, capa: url }));
                        setSeletor(false);
                    }}
                />
            )}
        </div>
    );
}

export function EscreverCartilha() {
    const [params] = useSearchParams();
    const slug = params.get("slug");
    const pr = params.get("pr");
    return (
        <ComControle>
            {({ controle, acao }) => {
                const existente =
                    (slug && controle.publicados.find((p) => p.slug === slug)) ||
                    (pr && controle.fila.find((f) => String(f.pr) === pr)) ||
                    null;
                const origem = existente
                    ? slug
                        ? `Editando a Cartilha nº ${existente.edicao}, que já está no ar. A alteração passa pela fila de revisão antes de substituir a versão publicada.`
                        : `Editando o texto da rotina para a Cartilha nº ${existente.edicao}.`
                    : "Nova cartilha escrita pela equipe. Ela segue o mesmo caminho da rotina: fila de revisão, prévia e Publicar.";
                return <Formulario key={slug || pr || "nova"} controle={controle} acao={acao} inicial={existente || {}} origem={origem} />;
            }}
        </ComControle>
    );
}
