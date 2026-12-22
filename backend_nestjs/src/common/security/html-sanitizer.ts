/**
 * Defense-in-depth HTML sanitizer for admin-authored legal pages.
 * Strips executable tags, inline event handlers, and javascript: URIs.
 */
export function sanitizeLegalHtml(html: string): string {
  return html
    .replace(
      /<\s*(script|iframe|object|embed|form|style|meta|link)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi,
      '',
    )
    .replace(/<\s*(script|iframe|object|embed|form|meta|link)\b[^>]*\/?>/gi, '')
    .replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(
      /(href|src)\s*=\s*(["'])\s*(?:javascript|vbscript|data:text\/html)[^"']*\2/gi,
      '$1="#"',
    );
}
