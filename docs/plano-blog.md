# Plano de implementação: Blog com artigos recorrentes + Painel de Controle

Status: Fases 1 e 2 concluídas, Fase 3 configurada, Fase 4 implementada (o controle passa a funcionar quando `GITHUB_TOKEN_BLOG` estiver na Vercel).
Data: 03/12/2026

## 1. Objetivo

1. Reativar o blog do site com **artigos (posts) recorrentes** em formato de guia prático, sempre assinados pela **Equipe Domingos**.
2. Os textos são escritos por uma **rotina automática do Claude** (tarefa agendada na nuvem). A rotina pesquisa, escreve, valida e abre um Pull Request. **A equipe aprova antes de qualquer publicação.**
3. Criar um **Painel de Controle** dentro do painel que já existe em `/painel`. Nele a equipe revisa, publica e recusa textos, cuida da pauta e acompanha o desempenho de cada post. Os dados vêm das métricas que o site já coleta.

## 2. Como está hoje (pontos de partida)

| Área | Situação atual | Consequência para o plano |
|---|---|---|
| Blog | `src/pages/Blog.jsx`, `BlogPost.jsx` e `src/data/blogData.js` com posts de exemplo, **autores fictícios** ("Dr. Domingos Santos", "Ricardo Almeida") e fotos do Unsplash | Os posts de exemplo e os autores fictícios saem. A autoria passa a ser só "Equipe Domingos" |
| Visibilidade | Link do blog comentado no `Header.jsx`/`Footer.jsx`. Blog fora do sitemap por decisão do dono (`scripts/generate-sitemap.js`) | O lançamento é um passo separado (Fase 5), que reverte essas três coisas |
| Pré-renderização | `scripts/prerender.js` gera HTML só para as rotas do sitemap | Os posts entram no sitemap e assim são pré-renderizados (bom para o Google e para a prévia do WhatsApp) |
| Métricas | `api/evento.js` + `api/_lib/analytics.js`: um hash por dia no Upstash Redis com campos `dimensão:valor`. Já registra `pagina:/blog/<slug>`, `entrada:`, `origem:` e `clique_pagina:` | A parte de desempenho do blog usa esses dados e acrescenta poucas dimensões novas |
| Painel | `/painel` com login por senha e cookie HMAC (`api/_lib/painelAuth.js`), seções em `src/pages/painel/secoes.jsx` | O Painel de Controle vira um novo grupo de seções na mesma barra lateral, com o mesmo login |
| Deploy | Vercel, com build a cada merge na `main`, e CI rodando lint, testes e build | Publicar = fazer merge do PR. Não precisa de CMS nem de banco de dados de conteúdo |

## 3. Visão geral da arquitetura

```
                 ┌────────────────────────────────────┐
 toda semana     │  Tarefa agendada do Claude (nuvem) │
 (cron) ───────▶ │  1. lê a pauta e o desempenho      │
                 │  2. pesquisa fontes oficiais       │
                 │  3. escreve o artigo (Markdown)    │
                 │  4. roda `npm run blog:validar`    │
                 │  5. abre PR rascunho "blog-auto"   │
                 └──────────────┬─────────────────────┘
                                │ GitHub
                                ▼
 ┌──────────────────────────────────────────────────────────────┐
 │ /painel → grupo "Controle"                                    │
 │  • Fila de revisão: lê os PRs "blog-auto" pela API do GitHub   │
 │      [Publicar] = merge   [Pedir ajuste] = comentário  [Recusar]│
 │  • Pauta: edita content/blog/pauta.json (commit pela API)      │
 │  • Publicados: lista e despublica                              │
 │  • Desempenho do blog: dados do Redis (mesma origem do painel) │
 └──────────────┬───────────────────────────────────────────────┘
                │ merge na main
                ▼
        Vercel faz o build → post pré-renderizado + sitemap + RSS
```

**Fonte da verdade do conteúdo: o próprio repositório.** Os posts ficam em Markdown, versionados, revisáveis em PR e sem custo de infraestrutura. O Redis continua só com métricas.

## 4. Formato dos artigos

### 4.1 Arquivo de cada post

`content/blog/AAAA-MM-DD-<slug>.md`:

```markdown
---
slug: mei-declaracao-anual-dasn-simei
titulo: "Declaração anual do MEI (DASN-SIMEI) passo a passo"
resumo: "Quem precisa entregar, prazo, multa por atraso e como preencher em 10 minutos."
categoria: "MEI e Simples Nacional"
publicadoEm: 2027-01-12
atualizadoEm: 2027-01-12
leitura: "6 min"
publico: ["MEI"]
palavrasChave: ["DASN-SIMEI", "declaração MEI", "prazo MEI"]
fontes:
  - titulo: "Portal do Empreendedor — Declaração Anual"
    url: "https://www.gov.br/empresas-e-negocios/..."
    consultadoEm: 2027-01-05
capa: "/blog/capas/mei-declaracao-anual-dasn-simei.webp"
geradoPor: "rotina-claude"
---
```

O campo de autor **não existe no arquivo**. O site sempre mostra "Equipe Domingos". Assim nenhuma rotina, nem ninguém, consegue assinar com outro nome.

### 4.2 Estrutura obrigatória do texto (o validador confere)

1. **Em resumo**: 3 a 5 tópicos com a resposta direta.
2. **Para quem é**: perfil de empresa a que o texto se aplica.
3. **Passo a passo**: lista numerada.
4. **Prazos e valores**: tabela ou lista, com a data em que a informação foi consultada.
5. **Erros comuns**.
6. **Perguntas frequentes**: 3 a 5 perguntas (vira `FAQPage` no schema).
7. **Fontes oficiais**: links da seção `fontes`.
8. **Aviso fixo** (inserido pelo componente, não pelo texto): *"Conteúdo informativo preparado pela Equipe Domingos. Cada caso tem particularidades — fale com a gente antes de tomar uma decisão."* Ao lado, botão de WhatsApp.

### 4.3 Linhas editoriais (rodízio da pauta)

MEI e Simples Nacional · Reforma Tributária (CBS/IBS, transição 2026–2033) · Departamento Pessoal e eSocial · Abertura e alteração de empresas · Agronegócio e produtor rural (forte na região de Itaí) · Gestão financeira para pequenos negócios · Calendário de obrigações do mês.

### 4.3b Radar da Reforma Tributária como fonte da pauta

O escritório já produz o **Radar da Reforma Tributária**, e terá outros radares por área (ex.: Departamento Pessoal, Agronegócio), um boletim interno diário com "Leitura de 60 segundos", "O que mudou" (fato, impacto na empresa, leitura contábil, ação recomendada), "Agenda de prazos" e um grau de confirmação para cada item. A rotina do blog passa a usar o Radar como **principal fonte de temas**.

**Como cada item do Radar entra na pauta:**

| Grau de confirmação no Radar | O que a rotina faz |
|---|---|
| **Fonte oficial** (Receita Federal, Comitê Gestor do IBS, Diário Oficial, Congresso) | Pode virar artigo. A rotina vai ao ato oficial citado e usa **ele** como fonte do artigo, nunca o Radar. |
| **Confirmação secundária** (imprensa técnica, entidades) | Entra na pauta com status `aguardando-confirmacao`. Não é escrito até aparecer o ato oficial. A rotina reconfere a cada execução. |
| **Projeção de mercado** | Nunca vira afirmação no artigo. No máximo é citada como estimativa, com a fonte. |

**O que o artigo pode aproveitar do Radar:** o fato (já confirmado no ato oficial) e o "Impacto na empresa", reescritos para o cliente em linguagem simples. **O que fica sempre de fora:** "Leitura contábil", "Ação recomendada", orientações internas (ex.: "não comunicar à carteira…"), números de entidades ou da imprensa sem fonte oficial, nomes de pessoas e qualquer menção ao Radar.

**Prioridade:**
1. Prazos da "Agenda de prazos" que vencem em até 45 dias e afetam clientes (ex.: CNPJ técnico obrigatório em 01/01/2027, teto do MEI, desistência do regime de IBS/CBS no Simples) → prioridade **alta**, com `publicarEm` antes do prazo.
2. Mudanças com impacto direto em MEI, Simples Nacional, produtor rural e prestadores de serviço (o público do site) → **média**.
3. Mudanças técnicas de bastidor (ex.: APIs da NFS-e) → normalmente não viram artigo; no máximo entram num artigo-resumo mensal.

**Atualização em vez de duplicação:** se o tema do item já tem artigo publicado (ex.: um prazo mudou), a rotina cria um item `atualizacao` para o artigo existente em vez de um artigo novo.

**Onde a rotina lê os Radares:** cada Radar é um artefato do Claude, sempre no mesmo link. Os links ficam **só** em variáveis de ambiente, nunca no código, no repositório ou no site:

- Padrão de nome: `RADAR_<AREA>_URL` (ex.: `RADAR_REFORMA_TRIBUTARIA_URL`, `RADAR_DEPARTAMENTO_PESSOAL_URL`). A lista de nomes, sem valores, fica em `.env.example`.
- Localmente, os valores ficam em `.env`, que o `.gitignore` já exclui do GitHub.
- Na rotina agendada (sessão nova na nuvem a cada execução), o `.env` local não existe: as mesmas variáveis precisam ser cadastradas nas variáveis do ambiente da nuvem do Claude Code.
- **Nunca** usar o prefixo `VITE_`: o Vite embutiria o valor no JavaScript público do site. Na Vercel essas variáveis também não são necessárias, porque o site não lê os Radares.
- A rotina lê cada link com a ferramenta de artefatos do Claude, percorre todas as variáveis `RADAR_*_URL` e marca na pauta de qual radar veio cada tema.
- Nada do Radar é citado no artigo: a fonte publicada é sempre o ato oficial.

### 4.4 Regras de qualidade para a rotina

- Só afirmar números, prazos e alíquotas que tenham **fonte oficial** listada (gov.br, Receita Federal, Planalto, Sefaz-SP, eSocial).
- Não citar clientes, não inventar casos nem depoimentos, não prometer economia de imposto.
- Português claro, sem juridiquês, de 700 a 1.400 palavras.
- Não repetir tema publicado nos últimos 6 meses. Para atualizar um post antigo, usar `atualizadoEm` no mesmo arquivo em vez de criar outro.
- Capa: foto escolhida pela equipe (biblioteca ou enviada) ou sugerida pela rotina conforme a categoria (ver 4.4b e 2.4). Nada de banco de imagens genérico.

## 5. Fases de implementação

### Fase 1 — Fundação do blog (código)

> **Status: concluída.** Como publicar um artigo hoje:
> 1. Criar `content/blog/AAAA-MM-DD-<slug>.md` com o cabeçalho descrito em `scripts/lib/blog.js` (sem campo de autor; `rascunho: true` esconde, `destaque: true` põe no topo, data futura agenda).
> 2. Pôr a capa em `public/blog/imagens/` e registrar no `imagens.json`.
> 3. Rodar `npm run blog:indice` (atualiza `api/_lib/blogSlugs.js`; o teste falha se esquecer).
> 4. O blog só entra no menu, no sitemap, no RSS e no Google quando `BLOG_PUBLICO = true` em `src/data/empresa.js` (Fase 5).
>
> Diferenças em relação ao plano original: o Markdown é convertido no build por um plugin do Vite (`marked` + `yaml`, só no build), então o site não carrega nenhum leitor de Markdown; HTML escrito à mão no arquivo aparece como texto; os componentes 1.4 ficaram dentro de `BlogPost.jsx`.

| # | Tarefa | Arquivos |
|---|---|---|
| 1.1 | Pasta `content/blog/` e carregador com `import.meta.glob('/content/blog/*.md', { query: '?raw', eager: true })` + parser de frontmatter (`gray-matter`, ou um parser YAML mínimo próprio para evitar dependência) | `src/data/blog.js` (substitui `blogData.js`) |
| 1.2 | Filtrar posts com `publicadoEm` no futuro (permite deixar texto agendado já aprovado) | `src/data/blog.js` |
| 1.3 | Renderizar Markdown com `marked` + sanitização (ou estender o renderizador atual de `BlogPost.jsx` com tabelas, links, negrito e citações) | `src/pages/BlogPost.jsx` |
| 1.4 | Componentes do artigo: `CaixaResumo`, `ListaFontes`, `AvisoArtigo`, `AssinaturaEquipe` (logo da Domingos + "Equipe Domingos") | `src/components/blog/` |
| 1.5 | Remover os posts de exemplo, os autores fictícios e as fotos do Unsplash | `src/data/blogData.js`, `Blog.jsx` |
| 1.6 | SEO: `Article` com `author` e `publisher` = Organization "Domingos Assessoria"; `FAQPage`; `dateModified`; canonical por post | `src/components/seo/ArticleSchema.jsx` |
| 1.7 | Sitemap e RSS: incluir `/blog` e cada post (lastmod = `atualizadoEm`), gerar `public/blog/rss.xml`. **Fica atrás de uma chave** `BLOG_PUBLICO` em `src/data/empresa.js` até a Fase 5 | `scripts/generate-sitemap.js`, `scripts/generate-rss.js` |
| 1.8 | Métricas: `normalizarPagina` passa a aceitar só slugs que existem (lista gerada no build em `api/_lib/blogSlugs.js`) | `api/_lib/analytics.js` |
| 1.9 | Testes: carregador (frontmatter válido e inválido, filtro de data) e validação de slug | `src/data/__tests__/`, `api/_lib/__tests__/` |

### Fase 2 — Validador e modelo para a rotina

> **Status: concluída.** Ferramentas:
> - `npm run blog:validar` (`scripts/validar-blog.js`): erros barram a CI, avisos só informam. Limites ajustados: abaixo de 200 palavras é erro, de 200 a 699 é aviso. Domínios oficiais aceitos nas fontes: `gov.br`, `leg.br`, `jus.br`, `mp.br`.
> - `content/blog/pauta.json`, já com os temas do Radar de 01/12/2026; `content/blog/_MODELO.md` e `content/blog/_GUIA-EDITORIAL.md` (arquivos com `_` não são artigos).
> - `npm run blog:buscar-imagem -- "termos"` (Pixabay) e `npm run blog:capa -- --origem … --nome … --categoria … --alt …` (gera a capa 1200×630 e registra no `imagens.json`). A busca usa `curl` porque o Pixabay recusa o cliente HTTP padrão.
> - CI: roda `blog:validar` em todo PR e barra PR com label `blog-auto` que altere arquivo fora de `content/blog/`, `public/blog/imagens/` e `api/_lib/blogSlugs.js`.
> - Categorias num arquivo único: `src/data/categoriasBlog.js`.

| # | Tarefa |
|---|---|
| 2.1 | `scripts/validar-blog.js` (`npm run blog:validar`): frontmatter completo, slug único, seções obrigatórias, 700 a 1.400 palavras, todas as `fontes` com URL https de domínio oficial (lista permitida), nenhum campo de autor e nenhuma data no futuro além de 30 dias. Roda também na CI |
| 2.2 | `content/blog/pauta.json`: fila de temas `{ id, tema, categoria, publico, prioridade, status: "fila"|"aguardando-confirmacao"|"em-producao"|"publicado"|"descartado", origem: "equipe"|"radar"|"rotina", radar: { edicao, confirmacao, prazo }, observacoes }` |
| 2.3 | `content/blog/MODELO.md` + `content/blog/GUIA-EDITORIAL.md`: o modelo do artigo e as regras da seção 4. A rotina lê esses arquivos a cada execução, e mudar o estilo é só editar o guia |
| 2.4 | `scripts/gerar-capa.js`: converte a imagem de capa escolhida (biblioteca própria, foto enviada ou banco de imagens) para `public/blog/capas/<slug>.webp` 1200×630, que também serve de `og:image`, usando `sharp` (já é dependência). A biblioteca fica em `public/blog/imagens/` + `imagens.json` (`{ arquivo, categoria, palavrasChave, alt, credito? }`) |

### Fase 3 — Rotina automática (tarefa agendada do Claude)

> **Status: configurada.** O passo a passo de cada execução está em `docs/rotina-blog.md` (editar lá muda a rotina). A tarefa agendada "Blog — artigo semanal" roda toda terça às 10h41 (Brasília), numa sessão nova no ambiente `site-domingos`, e só manda seguir esse arquivo. Label `blog-auto` criada no repositório. Pré-requisitos para a primeira execução: PR das Fases 1–3 no `main` e `PIXABAY_API_KEY` nas variáveis do ambiente `site-domingos` (sem ela, a rotina usa só a biblioteca de fotos).

**Configuração:**

- Tarefa agendada na nuvem do Claude Code, criando **uma sessão nova a cada execução**, com o repositório `brunera17/site-domingos`.
- Frequência sugerida: **1 artigo por semana**, terça-feira por volta das 10h40 (horário de Brasília) → `CRON_TZ=America/Sao_Paulo 41 10 * * 2`. Dá para subir para 2 por semana depois que o fluxo de revisão estiver rodando bem.
- Notificação por push quando o PR estiver pronto.

**O que a rotina faz em cada execução (prompt autossuficiente):**

1. Ler `GUIA-EDITORIAL.md`, `MODELO.md`, `pauta.json` e a lista de posts publicados.
1b. Ler as edições do **Radar da Reforma Tributária** dos últimos 7 dias e atualizar a pauta conforme a seção 4.3b: incluir temas novos com `origem: "radar"`, promover para `fila` os que estavam `aguardando-confirmacao` e já têm ato oficial, e criar itens `atualizacao` quando um prazo de artigo publicado mudar.
2. Ler o resumo de desempenho (`GET https://www.domingosassessoria.com.br/api/blog/resumo`, ver 4.4 do painel) para pesar a escolha. Por exemplo: priorizar categorias que geram contato e evitar temas que não tiveram leitura.
3. Escolher o próximo tema `fila` de maior prioridade (prazos próximos do Radar primeiro). Se a fila estiver vazia, propor um tema do calendário fiscal do mês seguinte e marcar `"origem": "rotina"`.
4. Pesquisar só em fontes oficiais e registrar cada uma em `fontes` com a data da consulta.
5. Escrever o Markdown, gerar a capa e atualizar `pauta.json` (status `em-producao`, slug).
6. Rodar `npm run blog:validar`, `npm run lint` e `npm run test:all`, e corrigir o que falhar.
7. Criar o branch `blog/AAAA-MM-DD-<slug>`, abrir o **PR rascunho** com a label `blog-auto` e, na descrição: tema, público, fontes, um checklist de revisão para a equipe e os pontos em que a rotina teve dúvida.
8. **Nunca** fazer merge, nunca publicar e nunca mexer em arquivos fora de `content/blog/`, `public/blog/capas/` e `pauta.json` (o validador e a CI barram qualquer outro arquivo em PR com a label `blog-auto`).

**Requisitos do ambiente da nuvem:** acesso de rede ao domínio do site (para o resumo de desempenho) e o token de leitura `ROTINA_BLOG_TOKEN` cadastrado como credencial do ambiente, nunca no repositório.

### Fase 4 — Painel de Controle integrado ao painel de acessos

Mesmo app (`/painel`), mesmo login e mesma barra lateral. Entra um grupo novo, **"Controle"**, e uma seção de análise nova, **"Blog"**:

```
Análise      Visão geral · Regiões · Raio · Páginas · Origem · Dispositivos · Horários · Blog (novo)
Resultados   Conversões
Controle     Fila de revisão · Escrever artigo · Publicados · Pauta · Rotina   (novo)
Sistema      Segurança
```

#### 4.1 Fila de revisão
- Lista os PRs abertos com a label `blog-auto`: título, categoria, data, status da CI e prévia (o link de preview da Vercel que cada PR já ganha).
- Ações:
  - **Publicar**: marca o PR como pronto e faz merge (squash). Pode receber uma data de publicação futura, que vira `publicadoEm` (commit no branch antes do merge).
  - **Pedir ajuste**: caixa de texto que vira comentário no PR. Na execução seguinte, a rotina lê os comentários dos PRs abertos e corrige antes de escrever um texto novo.
  - **Recusar**: fecha o PR, e o tema vai para `descartado` na pauta, com o motivo.
- Toda ação vai para o registro de segurança que já existe (`seg:acessos`).

#### 4.2 Publicados
- Tabela dos posts no ar: título, data, visualizações (30 dias), leituras completas e contatos gerados.
- Ações: **Despublicar** (commit que coloca `rascunho: true`) e **Pedir atualização** (vira item de pauta do tipo `atualizacao` com o slug).

#### 4.3 Pauta
- Lista ordenável da `pauta.json`: adicionar tema, mudar prioridade, descartar. Cada tema mostra a origem (equipe, Radar da Reforma com a data da edição, ou sugestão da rotina) e, quando vier do Radar, o prazo relacionado. Temas `aguardando-confirmacao` aparecem separados, com o motivo. Cada alteração é um commit na `main` com a mensagem `pauta: <ação>` (só esse arquivo, sem rebuild pesado).

#### 4.4 Rotina
- Mostra a próxima execução, o resultado da última e o link do último PR (lidos da API do GitHub: último PR `blog-auto` e status da CI).
- Pausar ou retomar a rotina **não** é feito pelo painel: isso fica na conta do Claude, e o painel mostra o atalho.

#### 4.4b Escrever artigo (manual) e imagem de capa

A rotina não é o único caminho. A equipe pode:

- **Escrever um artigo do zero** em "Escrever artigo": título, categoria, data de publicação (opcional), resumo, texto já com o modelo do artigo preenchido, fontes oficiais e capa. "Salvar rascunho" grava sem enviar para revisão. "Enviar para revisão" abre um PR igual ao da rotina, marcado como "escrito pela equipe", que passa pela mesma fila, prévia e botão Publicar.
- **Editar o texto da rotina** antes de publicar ("Editar texto" em cada item da fila). A alteração vira um commit no mesmo PR.
- **Editar um artigo já publicado** ("Editar" em Publicados). Abre um PR novo, e a versão no ar só muda quando ele for publicado.
- **Escolher a imagem de capa** em qualquer um desses pontos:
  - Biblioteca: fotos do escritório, da equipe e dos setores que já estão no site, mais as fotos enviadas antes (`public/blog/imagens/`).
  - Enviar foto: JPG, PNG ou WebP de até 8 MB. O servidor converte para WebP 1200×630 com `sharp` e grava na biblioteca.
  - A rotina sugere uma capa da biblioteca pela categoria, e a equipe pode trocar na fila ("Trocar imagem"), o que vira um commit no PR.
- A assinatura continua fixa em "Equipe Domingos", inclusive nos textos escritos à mão.

Ações novas no `POST /api/painel/controle`: `salvar-rascunho`, `enviar-revisao`, `editar`, `trocar-capa` e `enviar-imagem`. Todas ficam restritas a `content/blog/` e `public/blog/imagens/`.

#### 4.4c Imagens de capa: biblioteca própria + Pixabay

Para o site não ficar com cara de banco de imagens, a ordem de escolha é:

1. **Biblioteca própria** (fotos do escritório, da equipe, da região e as enviadas pelo painel), filtrada pela categoria do artigo, sem repetir a capa dos últimos posts.
2. **Pixabay**, só quando a biblioteca não tem foto adequada. A rotina busca com palavras-chave do tema (a API aceita termos em português, `lang=pt`), pede fotos horizontais (`image_type=photo`, `orientation=horizontal`, `safesearch=true`), prefere objetos, documentos e lugares, evita rostos em destaque, baixa uma cópia para `public/blog/imagens/` (as regras do Pixabay pedem que a foto seja hospedada no próprio site, não usada pelo link deles) e registra autor, link e "Pixabay" no `imagens.json`. O crédito não é obrigatório pela licença, mas a página do artigo mostra "Foto de capa: autor / Pixabay" por transparência.
3. A equipe pode trocar a capa a qualquer momento: na fila de revisão, no editor ou em **Publicados → Trocar imagem**. O seletor tem duas abas: "Fotos do escritório" (padrão) e "Buscar no Pixabay". Trocar a capa de um artigo publicado passa pela fila, como qualquer edição.

**Banco trocável:** o servidor fala com o banco por um adaptador (`api/_lib/bancoImagens.js`, função `buscarImagens(termo)` que devolve `{ id, url, autor, link }`). O Pexels foi a primeira escolha, mas a emissão de chaves da API dele está pausada; se voltar, basta um adaptador novo.

**Chave do Pixabay (gratuita, em pixabay.com/api/docs, depois de criar a conta):**
- **Vercel:** variável `PIXABAY_API_KEY`, lida só pelo `api/painel/controle.js` (ação `buscar-imagens`). Nunca com prefixo `VITE_`.
- **Rotina na nuvem:** ambiente `site-domingos` do Claude Code, que libera `pixabay.com` e `cdn.pixabay.com`. Como o Pixabay recebe a chave no endereço (`?key=`), e não num cabeçalho, ela entra como **variável de ambiente** `PIXABAY_API_KEY` nas configurações do ambiente (não como Network secret).
- Limite da API: 100 buscas por minuto, mais que suficiente; os resultados podem ser guardados em cache por 24 h.

#### 4.5 Seção "Blog" (análise), com dados do Redis

Novas dimensões no hash diário (mesmo padrão, sem dado pessoal):

| Campo | Quando soma | Onde |
|---|---|---|
| `blog_vista:<slug>` | página do post vista (já existe como `pagina:/blog/<slug>`, só é reagrupado) | `api/evento.js` |
| `blog_leitura:<slug>` | visitante rolou 75% do texto **e** ficou mais de 30 s na página | novo evento `leitura` em `src/utils/rastreamento.js` |
| `blog_cta:<slug>` | clique no WhatsApp/telefone **dentro** do post (já existe como `clique_pagina:`) | reagrupado |
| `blog_origem:<slug>\|<origem>` | sessão que **entrou** pelo post | `api/evento.js` |
| `blog_cat:<categoria>` | vista agregada por categoria | `api/evento.js` (categoria vem da lista de slugs) |

Painel:
- Cards: visualizações do blog, % do tráfego total que vem do blog, taxa de leitura completa, contatos com origem no blog, e comparação com o período anterior (o mesmo componente que a Visão geral usa).
- Ranking de posts (vistas, leitura completa, contatos, origem principal).
- Desempenho por categoria, que alimenta a escolha de pauta.
- Gráfico de vistas por semana, marcando o dia de publicação de cada artigo.
- Alerta de "posts sem leitura há 60 dias", candidatos a atualizar.

Endpoints novos:

| Rota | Autenticação | Uso |
|---|---|---|
| `GET /api/painel/dados` (campo `blog`) | cookie do painel | dados da seção Blog (sem endpoint separado) |
| `GET /api/painel/controle` | cookie do painel | fila, publicados, pauta, rotina (via GitHub) |
| `POST /api/painel/controle` | cookie do painel + rate limit + confirmação do lado do cliente | publicar, pedir ajuste, recusar, despublicar, editar pauta |
| `GET /api/blog/resumo` | `Authorization: Bearer ROTINA_BLOG_TOKEN` | resumo agregado (90 dias) para a rotina; somente leitura, sem cidades |

Novas variáveis na Vercel:

| Variável | Conteúdo |
|---|---|
| `GITHUB_TOKEN_BLOG` | token *fine-grained* restrito a `brunera17/site-domingos`, permissões **Contents**, **Pull requests** e **Issues** (read/write) e **Checks** (read), com validade de 1 ano |
| `GITHUB_REPO` | opcional; padrão `Brunera17/Site-Domingos` |
| `ROTINA_BLOG_TOKEN` | segredo aleatório, também cadastrado como credencial do ambiente da rotina |
| `PIXABAY_API_KEY` | chave da API do Pixabay, usada só pelo servidor para a busca de imagens no painel (ver 4.4c) |

Segurança do controle:
- O endpoint só aceita ações sobre PRs com a label `blog-auto` e arquivos dentro de `content/blog/`. Não dá para usar o painel como porta de escrita genérica no repositório.
- O merge só acontece com a CI verde.
- Toda escrita usa o rate limit que já existe (`excedeuLimite`) e fica no registro de segurança.
- Recomendado: proteção de branch na `main` exigindo a CI, o que vale também para merges feitos pelo painel.

#### 4.9 Como ficou implementado (03/12/2026)
- Servidor: `api/painel/controle.js` (GET com fila, publicados, pauta, rotina e biblioteca de imagens; `?editar=pr:N|slug` para o editor; POST com as ações), `api/_lib/blogControle.js` (regras), `api/_lib/github.js` (cliente REST, mais GraphQL só para tirar o PR do rascunho), `api/_lib/blogMetricas.js` (seção Blog) e `api/blog/resumo.js` (resumo para a rotina).
- Métricas novas: evento `leitura` (30 s na página e 75% do texto rolado) e origem da visita por artigo.
- Sem `GITHUB_TOKEN_BLOG`, as telas de controle mostram o aviso "Controle do blog não configurado" e a análise continua funcionando.
- Textos do painel vão em PR com a label `blog-auto` e a marca `<!-- origem: painel -->`; publicar exige a CI verde e faz *squash merge*.
- Imagens: biblioteca do site, busca no Pixabay ou envio do computador (até 3 MB, convertido para WebP 1200×630).

### Fase 5 — Lançamento

1. Produzir de 4 a 6 artigos iniciais (rotina executada manualmente), revisadas pela equipe.
2. Ligar `BLOG_PUBLICO`: descomentar o link no `Header`/`Footer`, colocar o blog no sitemap e no RSS e remover o aviso de "em desenvolvimento" do comentário do `generate-sitemap.js`.
3. Enviar o sitemap no Google Search Console.
4. Ativar a tarefa agendada semanal.
5. Depois de 30 dias: revisar a seção Blog do painel e ajustar a frequência e as linhas editoriais.

## 6. Ordem e estimativa

| Fase | Entregável | Esforço estimado |
|---|---|---|
| 1 | Blog em Markdown, autoria fixa "Equipe Domingos", SEO, sitemap/RSS atrás de chave | 1 PR médio |
| 2 | Validador, pauta, modelo, gerador de capa | 1 PR pequeno |
| 3 | Tarefa agendada + primeiro artigo via PR | configuração + 1 execução de teste |
| 4a | Seção "Blog" (análise) + novas métricas | 1 PR médio |
| 4b | Grupo "Controle" (fila, publicados, pauta, rotina) + integração com o GitHub | 1 PR grande |
| 5 | Lançamento | 1 PR pequeno + Search Console |

As Fases 1 e 2 não dependem de nenhuma credencial. As Fases 3 e 4b dependem dos tokens da seção 4.5.

## 7. Riscos e cuidados

| Risco | Mitigação |
|---|---|
| Informação fiscal errada publicada em nome da empresa | Revisão humana obrigatória (PR + botão Publicar), fontes oficiais obrigatórias, data de consulta visível e aviso fixo em todo post |
| Conteúdo em massa visto como baixa qualidade pelo Google | Frequência moderada (1/semana), formato útil e original, atualização de posts antigos em vez de duplicar |
| Token do GitHub vazado | Token *fine-grained* de um único repositório, só na Vercel, endpoint restrito à label e à pasta do blog, validade de 1 ano |
| Rotina fora do ar ou com falha | O painel mostra a data da última execução. Se a fila esvaziar ou a execução falhar, nada é publicado (falha segura) |
| LGPD | Nenhuma métrica nova guarda IP ou dado pessoal. Tudo continua agregado por dia, igual ao painel atual |

## 8. Decisões em aberto (com recomendação)

1. **Revisão humana obrigatória ou publicação automática?** Recomendação: obrigatória, pelo menos nos primeiros 3 meses.
2. **Frequência:** 1 por semana (recomendado) ou 2.
3. **Quem revisa:** definir uma pessoa da equipe responsável pela fila (o painel tem um único login hoje; usuários individuais podem vir depois).
4. ~~Nome da série~~: decidido — os textos se chamam simplesmente "artigos"/"posts", sem numeração.
5. **Mostrar "Revisado por <nome>"** além de "Equipe Domingos"? Ajuda na credibilidade (E-E-A-T), mas o pedido foi assinar tudo em nome da equipe. Por isso, padrão = só a equipe.
6. ~~Onde o Radar fica salvo~~: decidido — link fixo do artefato em variável `RADAR_<AREA>_URL` (ver 4.3b). `RADAR_REFORMA_TRIBUTARIA_URL` já cadastrada no ambiente `site-domingos` do Claude Code; os próximos radares seguem o mesmo padrão. Pendente: conferir se os artefatos dos Radares estão restritos (hoje o da Reforma Tributária está público para quem tiver o link).
7. **Chave do Pixabay:** criar em pixabay.com/api/docs e cadastrar na Vercel e no ambiente `site-domingos` do Claude Code, nos dois como variável `PIXABAY_API_KEY` (ver 4.4c). Sem ela, a rotina usa só a biblioteca própria. (O Pexels foi descartado porque a emissão de chaves está pausada.)
