import { Helmet } from 'react-helmet-async';
import { empresa, SITE_URL } from '../../data/empresa';

/**
 * JSON-LD de um artigo do blog (BlogPosting) e, quando o artigo tem a seção
 * "Perguntas frequentes", também FAQPage.
 *
 * Autor e editor são sempre a organização: todo artigo é assinado pela
 * Equipe Domingos, nunca por uma pessoa.
 *
 * Usado em BlogPost.jsx.
 */
export default function ArticleSchema({ artigo }) {
    const url = `${SITE_URL}/blog/${artigo.slug}`;
    const organizacao = {
        "@type": "Organization",
        "@id": `${SITE_URL}/#organizacao`,
        "name": empresa.nome,
        "url": SITE_URL,
        "logo": { "@type": "ImageObject", "url": `${SITE_URL}/logo.png` },
    };

    const schemas = [
        {
            "@context": "https://schema.org",
            "@type": "BlogPosting",
            "headline": artigo.titulo,
            "description": artigo.resumo,
            "url": url,
            "mainEntityOfPage": { "@type": "WebPage", "@id": url },
            "datePublished": artigo.publicadoEm,
            "dateModified": artigo.atualizadoEm,
            "inLanguage": "pt-BR",
            "articleSection": artigo.categoria,
            "wordCount": artigo.palavras,
            ...(artigo.capa ? { "image": `${SITE_URL}${artigo.capa}` } : {}),
            "author": { ...organizacao, "name": `Equipe Domingos — ${empresa.nome}` },
            "publisher": organizacao,
            ...(artigo.fontes?.length ? { "citation": artigo.fontes.map((f) => f.url) } : {}),
        },
    ];

    if (artigo.faq?.length) {
        schemas.push({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            "mainEntity": artigo.faq.map((q) => ({
                "@type": "Question",
                "name": q.pergunta,
                "acceptedAnswer": { "@type": "Answer", "text": q.resposta },
            })),
        });
    }

    return (
        <Helmet>
            {schemas.map((s, i) => (
                <script key={i} type="application/ld+json">{JSON.stringify(s)}</script>
            ))}
        </Helmet>
    );
}
