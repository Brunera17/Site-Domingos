# Procedimento da rotina automática do blog

Este arquivo é lido pela tarefa agendada do Claude a cada execução (toda terça,
10h41, horário de Brasília). Para mudar o que a rotina faz, edite aqui; a
tarefa agendada só manda seguir este arquivo. Regras de conteúdo ficam em
`content/blog/_GUIA-EDITORIAL.md`.

**Resultado de cada execução:** no máximo **um** PR rascunho com a label
`blog-auto`, contendo um artigo novo ou a atualização de um artigo existente.
A rotina **nunca** faz merge, nunca publica e nunca mexe em arquivos fora de
`content/blog/`, `public/blog/imagens/` e `api/_lib/blogSlugs.js`.

## 0. Preparação

1. No repositório `brunera17/site-domingos`: `git fetch origin` e `git checkout --detach origin/main` (o branch de trabalho é criado no passo 3, quando o tema estiver escolhido).
2. Rode `npm ci`.
3. Leia `content/blog/_GUIA-EDITORIAL.md`, `content/blog/_MODELO.md`, `content/blog/pauta.json` e a lista de artigos em `content/blog/`.

## 1. Ajustes pedidos pela equipe (antes de qualquer texto novo)

1. Liste os PRs abertos com a label `blog-auto` (`gh api "repos/Brunera17/Site-Domingos/issues?labels=blog-auto&state=open"`).
2. Se algum tiver comentário de pessoa da equipe pedindo ajuste e ainda não atendido, faça o ajuste **nesse PR** (no branch dele), rode as verificações do passo 6, responda no PR o que foi mudado e **encerre a execução** sem escrever artigo novo.
3. Se houver 2 ou mais PRs `blog-auto` abertos sem revisão, não escreva outro: avise no resumo da execução que a fila de revisão está cheia e encerre.

## 2. Atualizar a pauta

**Sempre** (com ou sem Radar): temas `em-producao` cujo artigo já está no `main` (o PR foi aprovado) passam a `publicado`.

**Radares:** a leitura de artefatos do Claude exige aprovação de uma pessoa. Em execução **automática** (agendada), **pule** os itens 1 e 2 abaixo e siga com a pauta atual; a pauta é alimentada pelos Radares em sessão acompanhada (ver "Atualizar a pauta pelo Radar" no fim deste arquivo). Em execução **acompanhada**, faça os itens abaixo.

1. Para cada variável de ambiente `RADAR_<AREA>_URL`, leia o artefato do Claude com a ferramenta de artefatos (ação `read`). Leia o Radar inteiro, inclusive a agenda de prazos.
2. Aplique as regras da seção "Radar como fonte de pauta" do guia:
   - item novo com **fonte oficial** → tema `fila`, `origem: "radar"`, `radar.area`, `radar.edicao`, `radar.confirmacao`, `radar.prazo`;
   - item só com **confirmação secundária** → `aguardando-confirmacao`;
   - item que já estava `aguardando-confirmacao` e agora tem ato oficial → `fila`;
   - prazo de artigo publicado que mudou → tema `atualizacao` com o `slug` do artigo;
   - projeção de mercado → não entra.
3. Não duplique temas: compare com os `tema`/`slug` já existentes na pauta.
4. **Nunca** copie para o repositório o link do Radar, a "Leitura contábil", a "Ação recomendada" ou orientações internas.
5. Se nenhuma variável `RADAR_*_URL` existir ou a leitura falhar, siga só com a pauta atual e registre isso no resumo.

## 3. Escolher o tema

1. Primeiro, temas `atualizacao`. Depois, temas `fila` por prioridade (`alta` → `media` → `baixa`) e, dentro da mesma prioridade, pelo prazo mais próximo.
2. Consulte o desempenho dos artigos com `curl -s https://www.domingosassessoria.com.br/api/blog/resumo` (exatamente assim, sem pipes nem outras opções). A senha não aparece no comando: o ambiente acrescenta o cabeçalho `Authorization` sozinho, a partir do segredo de rede cadastrado para esse domínio.
   - A resposta traz, dos últimos 90 dias, os totais, as categorias ordenadas por contatos e vistas, os números de cada artigo e os artigos sem leitura.
   - Use esses números só para **desempatar** temas da mesma prioridade, priorizando as categorias que geram mais contatos. Prazo e prioridade continuam valendo antes.
   - Um artigo antigo com muitas vistas e nenhuma leitura é um bom candidato a tema `atualizacao`. Registre isso no resumo da execução, mas não crie o tema sozinho.
   - Se a resposta for 401, 403, 429 ou a rede recusar, siga sem os números e diga no resumo da execução que o desempenho não estava disponível.
3. Se a fila estiver vazia, proponha um tema do calendário fiscal do mês seguinte, com `origem: "rotina"`.
4. Crie o branch de trabalho a partir de `origin/main`: `git checkout -b blog/<data-da-execução>-<slug>` (ex.: `blog/2026-12-08-simples-fim-regime-caixa`). Um branch por execução; nunca reaproveite branch de execução anterior. Se a execução só mexer na pauta, use `blog/<data-da-execução>-pauta`.
5. Marque o tema escolhido como `em-producao` na pauta.

## 4. Pesquisar e escrever

1. Confirme cada fato, prazo e valor **na fonte oficial** (domínios `gov.br`, `leg.br`, `jus.br`, `mp.br`). Use a busca na web só para chegar às fontes oficiais.
   - Abra as fontes com `curl -sL -A "Mozilla/5.0" <url>` no terminal. O leitor de páginas (WebFetch) não passa pela rede do ambiente e falha nos sites do governo. Hosts liberados: `www.gov.br`, `www8.receita.fazenda.gov.br`, `normas.receita.fazenda.gov.br`, `www.planalto.gov.br`, `www.in.gov.br` e `www.cgibs.gov.br`. O Planalto costuma não responder fora do Brasil; nesse caso use a mesma norma publicada no DOU (`www.in.gov.br`) ou na Receita.
   - Use exatamente esse formato de comando (`curl -sL -A "Mozilla/5.0" https://<host>/...`), sem pipes nem outras opções: é o que `.claude/settings.json` autoriza sem aprovação manual.
   - Se a fonte oficial existe mas a rede não deixa abrir, **não mexa na pauta** e encerre sem PR. No resumo, diga qual host falhou.
2. Se não achar fonte oficial para o ponto principal, **não escreva**: volte o tema para `aguardando-confirmacao` com o motivo em `observacoes` e encerre (sem PR; diga no resumo).
3. Escreva `content/blog/<publicadoEm>-<slug>.md` seguindo `_MODELO.md` e o guia (estrutura, tom, 700 a 1.400 palavras, sem campo de autor).
   - `publicadoEm`: a data da execução + 7 dias (dá uma semana para a revisão). Se o prazo do tema vencer antes disso, use a data da execução + 2 dias e destaque a urgência no PR. Nunca uma data passada.
   - Para atualização: edite o arquivo existente, mude `atualizadoEm` e as fontes.
4. Na pauta: deixe o tema `em-producao` e preencha `slug` agora (o `slug` acompanha o tema desde `em-producao`). Ele passa a `publicado` na execução seguinte ao merge (passo 2).

## 5. Capa

1. Procure na biblioteca (`public/blog/imagens/imagens.json`) uma foto da mesma categoria que não seja a capa dos 3 artigos mais recentes. Enquanto a biblioteca for pequena, isso quase nunca acha foto: vá direto ao item 2.
2. Se não houver, busque no Pixabay: `npm run blog:buscar-imagem -- "termos em português"`. Escolha foto horizontal de objetos, documentos ou lugares, sem rostos em destaque. Se `PIXABAY_API_KEY` não existir, reutilize a foto da biblioteca usada há mais tempo (da mesma categoria, se houver) e avise no PR que a capa precisa ser trocada.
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

## Atualizar a pauta pelo Radar (sessão acompanhada)

Como a leitura dos Radares exige aprovação, ela é feita numa sessão com alguém da equipe presente, quando houver edição nova relevante (ex.: uma vez por semana, antes da rotina). Peça ao Claude: "atualize a pauta do blog pelo Radar". Ele lê os `RADAR_<AREA>_URL`, aplica o passo 2 acima e abre um PR com a label `blog-auto` alterando só `content/blog/pauta.json`.
