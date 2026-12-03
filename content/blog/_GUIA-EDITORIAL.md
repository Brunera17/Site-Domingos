# Guia editorial do blog

Regras para quem escreve no blog da Domingos Assessoria: a rotina automática do
Claude e a equipe. A rotina lê este arquivo a cada execução; para mudar o
estilo dos artigos, edite aqui. Modelo de artigo: `_MODELO.md`.

## Quem assina

Todo artigo é assinado pela **Equipe Domingos**. Não existe campo de autor e
nenhum nome de pessoa aparece como autor (o build recusa o campo `autor`).

## Público e tom

- Donos de pequenas empresas, MEIs, produtores rurais e autônomos da região de Itaí - SP.
- Português claro, frases curtas, sem juridiquês. Explique siglas na primeira vez.
- Tom de quem orienta, não de quem vende. Termine sempre convidando a falar com a equipe quando houver decisão a tomar.
- De 700 a 1.400 palavras (o validador avisa fora disso e barra abaixo de 200).

## Estrutura obrigatória

Na ordem: **Em resumo** · **Para quem é** · **Passo a passo** · **Prazos** (recomendada) · **Erros comuns** · **Perguntas frequentes** (pelo menos 2, cada uma com `### Pergunta?` e um parágrafo de resposta). O aviso fixo, a assinatura e o botão de WhatsApp entram sozinhos pela página.

## Fontes

- Só afirmar prazo, valor, alíquota ou regra que esteja numa **fonte oficial**: domínios `gov.br`, `leg.br`, `jus.br` ou `mp.br` (Receita Federal, Portal do Simples Nacional, Comitê Gestor do IBS, Planalto, Câmara, Senado, Diário Oficial, Sefaz-SP, eSocial).
- Cada fonte vai em `fontes`, com `consultadoEm`. Pelo menos 1 (o validador barra sem fonte), de preferência 2 ou mais.
- Imprensa, entidades e blogs podem ajudar a pesquisa, mas **nunca** entram como fonte nem como afirmação.
- Projeções e estimativas só aparecem como estimativa, dizendo de quem é.

## O que nunca publicar

- Nomes de clientes, casos reais, depoimentos inventados ou números de clientes.
- Promessa de economia de imposto ou de resultado.
- Expectativa de mudança que ainda não saiu em ato oficial (adiamentos, projetos não aprovados).
- Conteúdo do Radar que não seja fato confirmado (ver abaixo).

## Radar como fonte de pauta

Os Radares do escritório (links em variáveis `RADAR_<AREA>_URL`, nunca no código) são a principal fonte de temas. Regras:

| Grau no Radar | O que fazer |
|---|---|
| Fonte oficial | Pode virar artigo. Vá ao ato oficial citado e use **ele** como fonte. |
| Confirmação secundária | Entra na pauta como `aguardando-confirmacao`. Só escreva quando achar o ato oficial. |
| Projeção de mercado | Nunca como fato. |

- Pode aproveitar do Radar: o fato (já conferido no ato oficial) e o "Impacto na empresa", reescritos para o cliente.
- **Nunca** aproveitar: "Leitura contábil", "Ação recomendada", orientações internas, números de entidades ou da imprensa, nomes de pessoas, e qualquer menção ao próprio Radar.
- Prioridade: prazos que vencem em até 45 dias e afetam clientes (prioridade alta, publicar antes do prazo); depois mudanças para MEI, Simples Nacional, produtor rural e prestadores de serviço; mudanças técnicas de bastidor normalmente não viram artigo.
- Se o tema já tem artigo publicado e algo mudou (um prazo, um valor), crie um item `atualizacao` na pauta com o `slug` do artigo, em vez de um artigo novo.

## Pauta (`content/blog/pauta.json`)

- Cada tema: `id`, `tema`, `categoria`, `prioridade` (alta, media, baixa), `status` (fila, aguardando-confirmacao, em-producao, publicado, descartado, atualizacao), `origem` (equipe, radar, rotina), `slug` a partir de `em-producao` (e em `publicado`/`atualizacao`), `radar` (`area`, `edicao`, `confirmacao`, `prazo`) quando vier do Radar, `observacoes`.
- Categorias válidas: `src/data/categoriasBlog.js`.
- Não repetir tema publicado nos últimos 6 meses.

## Imagem de capa

1. Primeiro a biblioteca própria (`public/blog/imagens/imagens.json`), pela categoria, sem repetir a capa dos últimos posts.
2. Se não houver foto adequada: `npm run blog:buscar-imagem -- "termos em português"` (Pixabay, precisa de `PIXABAY_API_KEY`). Prefira objetos, documentos e lugares; evite rostos em destaque.
3. Gere a capa com `npm run blog:capa` (ajusta para 1200×630 WebP, grava na biblioteca e registra no `imagens.json` com o crédito). Se a foto for do Pixabay, copie o `credito` para o artigo.

## Antes de abrir o PR

1. `npm run blog:indice` (atualiza a lista de artigos usada pelo painel de acessos).
2. `npm run blog:validar`, `npm run lint` e `npm run test:all`. Corrija todos os erros; explique os avisos no PR.
3. O PR da rotina só pode mexer em `content/blog/`, `public/blog/imagens/` e `api/_lib/blogSlugs.js`, e leva a label `blog-auto`.
4. Na descrição do PR: tema, público, fontes, checklist de revisão para a equipe e os pontos em que houve dúvida.
