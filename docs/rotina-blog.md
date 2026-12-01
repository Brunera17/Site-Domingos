# Procedimento da rotina automática do blog

Este arquivo é lido pela tarefa agendada do Claude a cada execução (toda terça,
10h41, horário de Brasília). Para mudar o que a rotina faz, edite aqui; a
tarefa agendada só manda seguir este arquivo. Regras de conteúdo ficam em
`content/blog/_GUIA-EDITORIAL.md`.

**Resultado de cada execução:** no máximo **um** PR rascunho com a label
`blog-auto`, contendo um artigo novo ou a atualização de um artigo existente.
A rotina **nunca** faz merge, nunca publica e nunca mexe em arquivos fora de
`content/blog/`, `public/blog/imagens/` e `api/_lib/blogSlugs.json`.

## 0. Preparação

1. Trabalhe no repositório `brunera17/site-domingos`, a partir do `main` atualizado, no branch que a sessão indicar.
2. Rode `npm ci`.
3. Leia `content/blog/_GUIA-EDITORIAL.md`, `content/blog/_MODELO.md`, `content/blog/pauta.json` e a lista de artigos em `content/blog/`.

## 1. Ajustes pedidos pela equipe (antes de qualquer texto novo)

1. Liste os PRs abertos com a label `blog-auto` (`gh api "repos/Brunera17/Site-Domingos/issues?labels=blog-auto&state=open"`).
2. Se algum tiver comentário de pessoa da equipe pedindo ajuste e ainda não atendido, faça o ajuste **nesse PR** (no branch dele), rode as verificações do passo 6, responda no PR o que foi mudado e **encerre a execução** sem escrever artigo novo.
3. Se houver 2 ou mais PRs `blog-auto` abertos sem revisão, não escreva outro: avise no resumo da execução que a fila de revisão está cheia e encerre.

## 2. Atualizar a pauta com os Radares

1. Para cada variável de ambiente `RADAR_<AREA>_URL`, leia o artefato do Claude com a ferramenta de artefatos (ação `read`). Leia o Radar inteiro, inclusive a agenda de prazos.
2. Aplique as regras da seção "Radar como fonte de pauta" do guia:
   - item novo com **fonte oficial** → tema `fila`, `origem: "radar"`, `radar.area`, `radar.edicao`, `radar.confirmacao`, `radar.prazo`;
   - item só com **confirmação secundária** → `aguardando-confirmacao`;
   - item que já estava `aguardando-confirmacao` e agora tem ato oficial → `fila`;
   - prazo de artigo publicado que mudou → tema `atualizacao` com o `slug` do artigo;
   - projeção de mercado → não entra.
3. Não duplique temas: compare com os `tema`/`slug` já existentes na pauta.
3b. Temas `em-producao` cujo artigo já está no `main` (o PR foi aprovado) passam a `publicado`.
4. **Nunca** copie para o repositório o link do Radar, a "Leitura contábil", a "Ação recomendada" ou orientações internas.
5. Se nenhuma variável `RADAR_*_URL` existir ou a leitura falhar, siga só com a pauta atual e registre isso no resumo.

## 3. Escolher o tema

1. Primeiro, temas `atualizacao`. Depois, temas `fila` por prioridade (`alta` → `media` → `baixa`) e, dentro da mesma prioridade, pelo prazo mais próximo.
2. Se existir `GET https://domingosassessoria.com.br/api/blog/resumo` (Fase 4 do plano), use os números para desempatar: categorias que geram contato primeiro. Se não existir, ignore.
3. Se a fila estiver vazia, proponha um tema do calendário fiscal do mês seguinte, com `origem: "rotina"`.
4. Marque o tema escolhido como `em-producao` na pauta.

## 4. Pesquisar e escrever

1. Confirme cada fato, prazo e valor **na fonte oficial** (domínios `gov.br`, `leg.br`, `jus.br`, `mp.br`). Use a busca na web só para chegar às fontes oficiais.
2. Se não achar fonte oficial para o ponto principal, **não escreva**: volte o tema para `aguardando-confirmacao` com o motivo em `observacoes` e encerre (sem PR; diga no resumo).
3. Escreva `content/blog/<publicadoEm>-<slug>.md` seguindo `_MODELO.md` e o guia (estrutura, tom, 700 a 1.400 palavras, sem campo de autor).
   - `publicadoEm`: a próxima terça-feira, ou antes do prazo do tema se ele vencer antes disso.
   - Para atualização: edite o arquivo existente, mude `atualizadoEm` e as fontes.
4. Na pauta: `status: "publicado"` só depois do merge (a equipe ou o painel faz isso); deixe `em-producao` e preencha `slug`.

## 5. Capa

1. Procure na biblioteca (`public/blog/imagens/imagens.json`) uma foto da mesma categoria que não seja a capa dos 3 artigos mais recentes.
2. Se não houver, busque no Pixabay: `npm run blog:buscar-imagem -- "termos em português"`. Escolha foto horizontal de objetos, documentos ou lugares, sem rostos em destaque. Se `PIXABAY_API_KEY` não existir, use a biblioteca mesmo repetindo e avise no PR.
3. Gere a capa: `npm run blog:capa -- --origem <url-ou-arquivo> --nome <slug> --categoria "<categoria>" --alt "<descrição>" [--autor … --link … --fonte Pixabay]`.
4. Copie `capa` (e `credito`, se a foto for do Pixabay) para o cabeçalho do artigo.

## 6. Verificar

1. `npm run blog:indice`
2. `npm run blog:validar` — corrija todos os erros.
3. `npm run lint` e `npm run test:all` — corrija o que for do artigo; se uma falha não tiver relação com o blog, não mexa e registre no PR.
4. Confira com `git status` que só mudaram arquivos permitidos.

## 7. Abrir o PR

1. Commit com mensagem `Blog: <título do artigo>` e push do branch.
2. Abra um PR **rascunho** contra `main` e coloque a label `blog-auto`.
3. Título: `Blog: <título do artigo>`.
4. Descrição:
   - tema, categoria, público e data de publicação prevista;
   - de onde veio o tema (equipe, Radar com área e data da edição, ou sugestão da rotina) — sem link do Radar;
   - fontes oficiais consultadas;
   - capa escolhida e crédito;
   - avisos do validador e por que ficaram;
   - **pontos para a equipe conferir** (dúvidas, interpretações, números que merecem segunda leitura);
   - checklist: `[ ] Fatos e datas conferidos` · `[ ] Tom e clareza` · `[ ] Capa adequada` · `[ ] Pode publicar`.

## 8. Resumo da execução

Termine com um resumo curto: o que mudou na pauta, qual artigo foi escrito (ou por que não), link do PR e qualquer problema (Radar inacessível, sem chave do Pixabay, CI vermelha).
