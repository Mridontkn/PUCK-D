const SUPABASE_URL = "https://otnnyxtttsiypjskrshw.supabase.co";
const SUPABASE_KEY = "sb_publishable_cM5C9YCHNKdz8DvjFSJ_PQ_eA-wQ76P";

function escapeHtml(value) {
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/"/g, "&quot;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
}

function updateMeta(html, attribute, name, content) {
    const escapedName = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const namePattern = new RegExp(`\\b${attribute}\\s*=\\s*(["'])${escapedName}\\1`, "i");
    const contentPattern = /\bcontent\s*=\s*(["'])(.*?)\1/i;

    return html.replace(/<meta\b[^>]*>/gi, tag => {
        if (!namePattern.test(tag)) return tag;
        return tag.replace(contentPattern, () => `content="${escapeHtml(content)}"`);
    });
}

function updateTitle(html, title) {
    return html.replace(/<title\b[^>]*>[\s\S]*?<\/title>/i, () => `<title>${escapeHtml(title)}</title>`);
}

function updateCanonical(html, url) {
    return html.replace(/<link\b[^>]*>/gi, tag => {
        if (!/\brel\s*=\s*(["'])canonical\1/i.test(tag)) return tag;
        return tag.replace(/\bhref\s*=\s*(["'])(.*?)\1/i, () => `href="${escapeHtml(url)}"`);
    });
}

export default async function articleMeta(request, context) {
    const response = await context.next();
    const url = new URL(request.url);
    const slug = url.searchParams.get("slug");
    if (request.method !== "GET" || !slug || !response.ok) return response;
    const fallbackResponse = response.clone();

    try {
        const query = new URLSearchParams({
            select: "title,summary,image_url,web_link",
            web_link: `eq.${slug}`,
            limit: "1"
        });
        const articleResponse = await fetch(`${SUPABASE_URL}/rest/v1/article?${query}`, {
            headers: { apikey: SUPABASE_KEY, accept: "application/json" }
        });
        if (!articleResponse.ok) {
            throw new Error(`Supabase article lookup failed: ${articleResponse.status}`);
        }

        const articles = await articleResponse.json();
        const article = articles[0];
        if (!article) return response;

        const title = article.title || "PUCK'D | Article";
        const description = article.summary || "NHL news and analysis from PUCK'D.";
        let image = article.image_url;
        if (image) {
            try {
                image = new URL(image).protocol === "https:" ? image : null;
            } catch {
                image = null;
            }
        }
        const canonicalUrl = `https://puckd.blog/article.html?slug=${encodeURIComponent(article.web_link || slug)}`;

        let html = await response.text();
        html = updateTitle(html, `${title} | PUCK'D`);
        html = updateCanonical(html, canonicalUrl);
        html = updateMeta(html, "name", "description", description);
        html = updateMeta(html, "property", "og:title", `${title} | PUCK'D`);
        html = updateMeta(html, "property", "og:description", description);
        html = updateMeta(html, "property", "og:url", canonicalUrl);
        html = updateMeta(html, "property", "og:image:alt", title);
        html = updateMeta(html, "name", "twitter:title", `${title} | PUCK'D`);
        html = updateMeta(html, "name", "twitter:description", description);
        html = updateMeta(html, "name", "twitter:image:alt", title);

        if (image) {
            html = updateMeta(html, "property", "og:image", image);
            html = updateMeta(html, "name", "twitter:image", image);
            html = html.replace(/<meta\b(?=[^>]*\bproperty=["']og:image:(?:width|height)["'])[^>]*>\s*/gi, "");
        }

        const headers = new Headers(response.headers);
        headers.delete("content-length");
        headers.delete("content-encoding");
        return new Response(html, {
            status: response.status,
            statusText: response.statusText,
            headers
        });
    } catch (error) {
        console.error("Failed to generate article social metadata", error);
        return fallbackResponse;
    }
}
