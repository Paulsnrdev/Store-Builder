import sanitizeHtml from "sanitize-html";

/**
 * Product descriptions are HTML from the dashboard's rich text editor (or a CSV import) and
 * are rendered as HTML on the storefront, which shares an origin with /dashboard and /dist.
 * Anything beyond the editor's own formatting could run script as the person viewing it, so
 * only those tags survive, with no attributes. Unknown tags are unwrapped, keeping their text.
 */
export function cleanDescription(html: string | null | undefined): string | null {
  if (!html) return null;
  const clean = sanitizeHtml(html, {
    allowedTags: ["p", "div", "br", "b", "strong", "i", "em", "u", "ul", "ol", "li"],
    allowedAttributes: {},
  }).trim();
  return clean || null;
}
