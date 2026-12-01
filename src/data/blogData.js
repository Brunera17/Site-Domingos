// Cartilha Domingos — PROTÓTIPO VISUAL. Os textos abaixo são exemplos para
// mostrar como o blog vai ficar; serão substituídos pelos arquivos em
// content/blog/ (ver docs/plano-blog-cartilha.md) e revisados pela equipe.
//
// Todo post é assinado pela Equipe Domingos (ver EQUIPE abaixo): não existe
// campo de autor por post.

import fotoComercio from '../assets/setor-comercio.webp'
import fotoServicos from '../assets/setor-servicos.webp'
import fotoRural from '../assets/setor-rural.webp'
import fotoAtacado from '../assets/setor-atacado.webp'
import fotoEquipe from '../assets/FOTO_COM_TODOS_GRANDE.webp'
import fotoEscritorio from '../assets/espaco/area_trabalho.webp'
import fotoRecepcao from '../assets/espaco/recepcao.webp'

export const EQUIPE = {
    nome: 'Equipe Domingos',
    papel: 'Domingos Assessoria · Itaí - SP',
}

export const AVISO_CARTILHA =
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
        id: 'mei-declaracao-anual-dasn-simei',
        edicao: 12,
        category: 'MEI e Simples Nacional',
        title: 'Declaração anual do MEI (DASN-SIMEI) passo a passo',
        description: 'Quem precisa entregar, prazo, multa por atraso e como preencher em poucos minutos.',
        date: '12/01/2027',
        readTime: '6 min',
        image: fotoComercio,
        featured: true,
        fontes: [
            { titulo: 'Portal do Empreendedor — Declaração Anual de Faturamento', url: 'https://www.gov.br/empresas-e-negocios/pt-br/empreendedor', consultadoEm: '05/01/2027' },
            { titulo: 'Receita Federal — Simples Nacional', url: 'https://www8.receita.fazenda.gov.br/SimplesNacional/', consultadoEm: '05/01/2027' },
        ],
        content: `
## Em resumo

- Todo MEI entrega a declaração uma vez por ano, mesmo sem ter faturado nada.
- O prazo vai até 31 de maio, sobre o faturamento do ano anterior.
- Entregar fora do prazo gera multa.
- O envio é online, gratuito e leva poucos minutos.

## Para quem é

Microempreendedores individuais (MEI) ativos em qualquer momento do ano anterior — inclusive quem abriu ou fechou o CNPJ no meio do ano.

## Passo a passo

1. Separe o total vendido no ano, dividindo comércio/indústria e serviços.
2. Acesse o Portal do Empreendedor e entre em "Declaração Anual".
3. Informe o CNPJ e escolha o ano-calendário.
4. Preencha o faturamento e diga se teve funcionário registrado.
5. Confira os valores e transmita.
6. Guarde o recibo de entrega.

## Erros comuns

- Achar que quem não faturou está dispensado.
- Misturar o dinheiro pessoal com o da empresa na hora de somar o faturamento.
- Deixar para o último dia e enfrentar instabilidade no sistema.

## Perguntas frequentes

### Passei do limite de faturamento. E agora?

A declaração mostra o excesso e pode ser preciso migrar para Microempresa. Fale com a gente antes de enviar.

### Tive um funcionário. Muda alguma coisa?

Sim: a declaração pergunta isso, e é preciso estar em dia com o eSocial do empregado.
        `.trim(),
    },
    {
        id: 'reforma-tributaria-o-que-muda-2027',
        edicao: 11,
        category: 'Reforma Tributária',
        title: 'Reforma Tributária: o que muda para sua empresa em 2027',
        description: 'CBS, IBS e o calendário de transição explicados sem juridiquês.',
        date: '05/01/2027',
        readTime: '7 min',
        image: fotoEscritorio,
        featured: false,
        content: '## Em resumo\n\n- Conteúdo de exemplo do protótipo.',
    },
    {
        id: 'esocial-pequenas-empresas',
        edicao: 10,
        category: 'Departamento Pessoal',
        title: 'eSocial para pequenas empresas: guia rápido',
        description: 'O que enviar, quando enviar e como evitar multas na folha de pagamento.',
        date: '29/12/2026',
        readTime: '5 min',
        image: fotoEquipe,
        featured: false,
        content: '## Em resumo\n\n- Conteúdo de exemplo do protótipo.',
    },
    {
        id: 'itr-produtor-rural',
        edicao: 9,
        category: 'Agronegócio',
        title: 'ITR do produtor rural: prazos e cuidados',
        description: 'Quem declara, como calcular o valor da terra nua e os erros que mais geram autuação.',
        date: '22/12/2026',
        readTime: '5 min',
        image: fotoRural,
        featured: false,
        content: '## Em resumo\n\n- Conteúdo de exemplo do protótipo.',
    },
    {
        id: 'abrir-empresa-itai',
        edicao: 8,
        category: 'Abertura de Empresas',
        title: 'Abrir empresa em Itaí: documentos e etapas',
        description: 'Do contrato social ao alvará: o caminho completo e quanto tempo cada etapa leva.',
        date: '15/12/2026',
        readTime: '6 min',
        image: fotoRecepcao,
        featured: false,
        content: '## Em resumo\n\n- Conteúdo de exemplo do protótipo.',
    },
    {
        id: 'pro-labore-ou-distribuicao-de-lucros',
        edicao: 7,
        category: 'Gestão Financeira',
        title: 'Pró-labore ou distribuição de lucros?',
        description: 'Entenda a diferença, os impostos de cada um e como os sócios devem se remunerar.',
        date: '08/12/2026',
        readTime: '5 min',
        image: fotoAtacado,
        featured: false,
        content: '## Em resumo\n\n- Conteúdo de exemplo do protótipo.',
    },
    {
        id: 'decimo-terceiro-como-calcular',
        edicao: 6,
        category: 'Departamento Pessoal',
        title: '13º salário: como calcular e quando pagar',
        description: 'Datas das duas parcelas, cálculo proporcional e o que entra na conta.',
        date: '01/12/2026',
        readTime: '4 min',
        image: fotoServicos,
        featured: false,
        content: '## Em resumo\n\n- Conteúdo de exemplo do protótipo.',
    },
]
