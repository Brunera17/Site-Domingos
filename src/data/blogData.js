// Blog — RASCUNHOS. Os posts abaixo foram escritos a partir do Radar da
// Reforma Tributária (edição de 01/12/2026), usando só itens confirmados em
// fonte oficial. Ainda precisam da revisão da equipe antes de o blog ir ao ar.
// Na Fase 1 viram arquivos em content/blog/ (ver docs/plano-blog.md).
// Capas: public/blog/imagens/ (biblioteca, índice em imagens.json).
//
// Todo post é assinado pela Equipe Domingos (ver EQUIPE abaixo): não existe
// campo de autor por post.

export const EQUIPE = {
    nome: 'Equipe Domingos',
    papel: 'Domingos Assessoria · Itaí - SP',
}

export const AVISO_ARTIGO =
    'Conteúdo informativo preparado pela Equipe Domingos. Cada caso tem particularidades — fale com a gente antes de tomar uma decisão.'

export const categories = [
    'Todos',
    'MEI e Simples Nacional',
    'Reforma Tributária',
    'Departamento Pessoal',
    'Abertura de Empresas',
    'Agronegócio',
    'Gestão Financeira',
]

export const blogPosts = [
    {
        id: 'simples-nacional-desistir-ibs-cbs-fora-do-das',
        category: 'Reforma Tributária',
        title: 'Simples Nacional: até 20 de dezembro para desistir do IBS e da CBS fora do DAS',
        description: 'Quem optou por pagar IBS e CBS pelo regime regular em 2027 ainda pode voltar atrás, mas só até 20/12/2026 e sem chance de arrependimento.',
        date: '01/12/2026',
        readTime: '5 min',
        image: '/blog/imagens/simples-ibs-cbs-calculadora.webp',
        credito: { autor: 'stevepb', link: 'https://pixabay.com/pt/photos/calculadora-c%C3%A1lculo-seguro-finan%C3%A7a-385506/', fonte: 'Pixabay' },
        featured: true,
        fontes: [
            { titulo: 'Receita Federal — Manual da opção pelo regime regular do IBS e da CBS no Simples Nacional', url: 'https://www8.receita.fazenda.gov.br/SimplesNacional/Arquivos/manual/Manual%20op%C3%A7%C3%A3o%20regime%20regular%20IBS%20e%20CBS%20no%20Simples%20Nacional.pdf', consultadoEm: '01/12/2026' },
            { titulo: 'Receita Federal — Simples Nacional 2027: entenda os novos prazos', url: 'https://www.gov.br/receitafederal/pt-br/assuntos/noticias/2026/setembro/simples-nacional-2027-entenda-os-novos-prazos-e-faca-sua-escolha-com-consciencia-e-tranquilidade', consultadoEm: '01/12/2026' },
            { titulo: 'Comitê Gestor do IBS — Opção pelo Simples Nacional ou pelo regime regular de CBS e IBS para 2027', url: 'https://www.cgibs.gov.br/embora-os-periodos-sejam-parecidos-tratam-de-escolhas-diferentes-por-isso-e-importante-entender-cada-situacao', consultadoEm: '01/12/2026' },
        ],
        content: `
## Em resumo

- Empresas do Simples Nacional puderam escolher, até 30/10/2026, pagar o IBS e a CBS fora do DAS (regime regular) no primeiro semestre de 2027.
- Quem fez essa escolha pode cancelá-la de 03/11 até 20/12/2026.
- O cancelamento é definitivo: depois de cancelar, não dá para optar de novo para o mesmo período.
- 20/12/2026 cai num domingo. Não deixe para o último dia.

## Para quem é

Microempresas e empresas de pequeno porte do Simples Nacional que pediram, entre setembro e outubro de 2026, para recolher o IBS e a CBS pelo regime regular a partir de janeiro de 2027.

Quem não fez essa opção não precisa fazer nada: continua pagando tudo pelo DAS.

## Por que alguém escolheria o regime regular

Pagando o IBS e a CBS fora do DAS, a empresa passa a gerar crédito integral desses tributos para quem compra dela. Isso costuma interessar a quem vende para outras empresas que aproveitam créditos.

Em troca, a apuração fica mais trabalhosa e o valor pago pode mudar. Para quem vende principalmente para consumidor final, a vantagem costuma ser menor.

## Passo a passo para cancelar

1. Converse com a equipe contábil e compare os dois cenários para o seu caso.
2. Acesse o Portal do Simples Nacional com certificado digital ou código de acesso.
3. No menu da Reforma Tributária, abra o serviço da opção pelo regime regular do IBS e da CBS.
4. Solicite o cancelamento da opção.
5. Guarde o comprovante do pedido.

## Prazos

- 30/10/2026: fim do prazo para fazer a opção pelo regime regular (primeiro semestre de 2027).
- 03/11/2026 a 20/12/2026: prazo para cancelar a opção, em caráter irretratável.

## Erros comuns

- Confundir esta opção com a opção pelo próprio Simples Nacional. São escolhas diferentes, com regras e prazos próprios.
- Cancelar sem comparar os números e depois descobrir que não dá mais para voltar.
- Deixar para o fim de semana do prazo.

## Perguntas frequentes

### Se eu cancelar, saio do Simples Nacional?

Não. O cancelamento só faz o IBS e a CBS voltarem a ser pagos dentro do DAS.

### Posso cancelar e optar de novo depois?

Não para o mesmo período. A Receita Federal informa que, uma vez cancelada, a opção não pode ser refeita para o mesmo período de apuração.
        `.trim(),
    },
    {
        id: 'cnpj-pessoa-fisica-autonomos-locadores-2027',
        category: 'Reforma Tributária',
        title: 'CNPJ para pessoa física: autônomos e locadores precisam se cadastrar a partir de 2027',
        description: 'Profissionais liberais, autônomos e pessoas físicas com operações com imóveis vão precisar de CNPJ para emitir documentos fiscais do IBS e da CBS.',
        date: '01/12/2026',
        readTime: '5 min',
        image: '/blog/imagens/cnpj-pessoa-fisica-casa-chaves.webp',
        credito: { autor: 'OleksandrPidvalnyi', link: 'https://pixabay.com/pt/photos/im%C3%B3veis-casa-pr%C3%B3pria-compra-de-casa-6688945/', fonte: 'Pixabay' },
        featured: false,
        fontes: [
            { titulo: 'Receita Federal — CNPJ da Pessoa Física', url: 'https://www.gov.br/receitafederal/pt-br/acesso-a-informacao/acoes-e-programas/programas-e-atividades/cnpj-da-pessoa-fisica', consultadoEm: '01/12/2026' },
            { titulo: 'Receita Federal — Emissão do CNPJ e de documentos fiscais por pessoas físicas começará em 1º de janeiro de 2027', url: 'https://www.gov.br/receitafederal/pt-br/assuntos/noticias/emissao-do-cnpj-e-de-documentos-fiscais-por-pessoas-fisicas-contribuintes-da-cbs-comecara-em-1o-de-janeiro-de-2027', consultadoEm: '01/12/2026' },
            { titulo: 'Ministério da Fazenda — Receita prorroga obrigatoriedade de inscrição de pessoas físicas no CNPJ', url: 'https://www.gov.br/fazenda/pt-br/assuntos/noticias/2026/junho/receita-prorroga-obrigatoriedade-de-inscricao-de-pessoas-fisicas-no-cnpj-para-emissao-de-documentos-fiscais', consultadoEm: '01/12/2026' },
        ],
        content: `
## Em resumo

- Com a Reforma Tributária, algumas pessoas físicas passam a ser contribuintes do IBS e da CBS.
- A partir de 01/01/2027, elas precisam ter CNPJ para emitir os documentos fiscais desses tributos.
- O cadastro já está aberto desde 30/11/2026, é gratuito e feito com a conta gov.br.
- Ter esse CNPJ não transforma a pessoa física em empresa.

## Para quem é

Pessoas físicas que exercem atividade econômica sujeita ao IBS e à CBS, como:

- profissionais liberais e autônomos;
- pessoas físicas com operações com imóveis acima dos limites da lei (por exemplo, quem tem vários imóveis alugados);
- titulares de cartórios (serviços notariais e de registro).

Nanoempreendedores e pessoas físicas que não são contribuintes estão dispensados até 31/12/2028, salvo se optarem pelo regime regular. O produtor rural pessoa física tem regra própria.

## Passo a passo

1. Confira com a equipe contábil se a sua atividade e o seu faturamento exigem o cadastro.
2. Entre no Portal de Serviços da Receita Federal com a conta gov.br.
3. Abra o serviço "CNPJ Pessoa Física com Atividade Econômica".
4. Preencha os dados da atividade e envie o pedido.
5. Depois do CNPJ, veja com a prefeitura se o cadastro municipal de autônomo também precisa ser atualizado.

## Prazos

- Desde 30/11/2026: cadastro disponível, de forma voluntária.
- 01/01/2027: início da obrigatoriedade do CNPJ e da emissão de documentos fiscais para quem é contribuinte.
- Até 31/12/2028: dispensa para nanoempreendedores e não contribuintes.

## Erros comuns

- Achar que o cadastro abre uma empresa ou um MEI. Não abre.
- Achar que muda o Imposto de Renda da pessoa física. O cadastro, sozinho, não altera o IRPF.
- Deixar para janeiro e ficar sem conseguir emitir documento fiscal.

## Perguntas frequentes

### Vou virar pessoa jurídica?

Não. A Receita Federal informa que a inscrição não transforma a pessoa física em pessoa jurídica.

### Tem custo?

A inscrição no CNPJ para pessoa física é gratuita.
        `.trim(),
    },
    {
        id: 'mei-novo-teto-110-mil-2027',
        category: 'MEI e Simples Nacional',
        title: 'MEI: teto de faturamento sobe para R$ 110 mil em 2027',
        description: 'Nova lei aumenta o limite do MEI, permite até dois empregados e perdoa dívidas federais antigas de quem pagar o DAS em dia.',
        date: '01/12/2026',
        readTime: '4 min',
        image: '/blog/imagens/mei-maquininha-cartao.webp',
        credito: { autor: 'Obsahovka', link: 'https://pixabay.com/pt/photos/frota-registros-eletr%C3%B4nicos-vendas-4762567/', fonte: 'Pixabay' },
        featured: false,
        fontes: [
            { titulo: 'Planalto — Lula sanciona lei que amplia benefícios para MEIs', url: 'https://www.gov.br/planalto/pt-br/acompanhe-o-planalto/noticias/2026/10/lula-sanciona-lei-que-amplia-beneficios-para-meis-e-envia-ao-congresso-pec-sobre-tarifa-zero-no-transporte-coletivo', consultadoEm: '01/12/2026' },
            { titulo: 'Ministério do Empreendedorismo — Sancionada lei que amplia medidas para MEIs', url: 'https://www.gov.br/memp/pt-br/assuntos/noticias/lula-sanciona-lei-que-amplia-beneficios-para-meis-e-envia-ao-congresso-pec-sobre-tarifa-zero-no-transporte-coletivo', consultadoEm: '01/12/2026' },
            { titulo: 'Câmara dos Deputados — Sancionada lei que reajusta limite de enquadramento de MEIs', url: 'https://www.camara.leg.br/radio/radioagencia/1312940-sancionada-lei-que-reajusta-limite-de-enquadramento-de-meis-e-perdoa-dividas-dos-microempreendedores', consultadoEm: '01/12/2026' },
        ],
        content: `
## Em resumo

- O limite de faturamento do MEI passa de R$ 81 mil para R$ 110 mil por ano em 2027 e para R$ 140 mil em 2028.
- O MEI poderá ter até dois empregados.
- Dívidas federais do MEI vencidas até 13/10/2026 serão perdoadas, desde que o DAS seja pago em dia nos seis meses seguintes.
- As regras vêm da Lei Complementar 238/2026, sancionada em 21/10/2026.

## Para quem é

Microempreendedores individuais (MEI) e quem pensa em abrir um MEI em 2027.

## O que muda

### Limite de faturamento

- 2026: continua R$ 81 mil por ano.
- 2027: R$ 110 mil por ano.
- 2028: R$ 140 mil por ano.

### Empregados

O MEI poderá contratar até dois empregados, cada um recebendo um salário mínimo ou o piso da categoria.

### Perdão de dívidas

As dívidas federais do MEI vencidas até 13/10/2026 serão perdoadas. A medida vale a partir de 01/01/2027, e para manter o benefício é preciso pagar o DAS em dia nos seis meses seguintes.

## Passo a passo

1. Confira quanto você faturou em 2026: o limite deste ano ainda é R$ 81 mil.
2. Se tiver DAS atrasado, fale com a equipe contábil para organizar os pagamentos a partir de janeiro.
3. Planeje 2027 já considerando o novo limite de R$ 110 mil.
4. Se pensa em contratar, veja com a gente o custo de um ou dois empregados.

## Erros comuns

- Achar que o novo limite já vale para 2026.
- Perder o perdão das dívidas por atrasar o DAS no primeiro semestre de 2027.

## Perguntas frequentes

### Quem faturou mais de R$ 81 mil em 2026 pode continuar MEI?

O novo limite só vale a partir de 2027. Quem passou do limite de 2026 deve falar com a equipe contábil antes da declaração anual.

### Preciso pedir o perdão das dívidas?

A lei prevê o perdão das dívidas vencidas até 13/10/2026, com a condição de manter o DAS em dia por seis meses. Confira com a equipe como fica o seu caso.
        `.trim(),
    },
]
