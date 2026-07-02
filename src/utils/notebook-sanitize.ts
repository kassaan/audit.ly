/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Raw-text import & sanitization for the Notebook editor.
 * Strips destructive HTML, scripts, and formatting anomalies, then converts
 * the safe DOM into standardized Markdown.
 */

const BLOCKED_TAGS = new Set([
  'script', 'style', 'iframe', 'object', 'embed', 'form', 'input', 'meta',
  'link', 'noscript', 'svg', 'canvas', 'button',
]);

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** Walk a sanitized DOM node tree and emit markdown. */
function nodeToMarkdown(node: Node, listDepth = 0): string {
  if (node.nodeType === Node.TEXT_NODE) {
    const text = (node.textContent || '').replace(/\s+/g, ' ');
    return text;
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return '';

  const el = node as HTMLElement;
  const tag = el.tagName.toLowerCase();

  const children = Array.from(el.childNodes)
    .map(c => nodeToMarkdown(c, listDepth))
    .join('');

  switch (tag) {
    case 'h1': return `\n# ${children.trim()}\n\n`;
    case 'h2': return `\n## ${children.trim()}\n\n`;
    case 'h3': return `\n### ${children.trim()}\n\n`;
    case 'h4': return `\n#### ${children.trim()}\n\n`;
    case 'h5': return `\n##### ${children.trim()}\n\n`;
    case 'h6': return `\n###### ${children.trim()}\n\n`;
    case 'strong':
    case 'b': return `**${children.trim()}**`;
    case 'em':
    case 'i': return `*${children.trim()}*`;
    case 'del':
    case 's': return `~~${children.trim()}~~`;
    case 'code': return `\`${children.trim()}\``;
    case 'pre': return `\n\`\`\`\n${el.textContent || ''}\n\`\`\`\n\n`;
    case 'blockquote': {
      const inner = children.trim().split('\n').map(l => `> ${l}`).join('\n');
      return `\n${inner}\n\n`;
    }
    case 'br': return '\n';
    case 'hr': return `\n---\n\n`;
    case 'a': {
      const href = el.getAttribute('href') || '';
      return href ? `[${children.trim()}](${href})` : children;
    }
    case 'img': {
      const alt = el.getAttribute('alt') || '';
      const src = el.getAttribute('src') || '';
      return src ? `![${alt}](${src})` : '';
    }
    case 'ul':
    case 'ol': {
      const items = Array.from(el.children).filter(li => li.tagName.toLowerCase() === 'li');
      const out = items
        .map((li, i) => {
          const prefix = tag === 'ol' ? `${i + 1}.` : '-';
          const indent = '  '.repeat(listDepth);
          const text = nodeToMarkdown(li, listDepth + 1).trim();
          return `${indent}${prefix} ${text}`;
        })
        .join('\n');
      return `\n${out}\n\n`;
    }
    case 'li': return children;
    case 'p':
    case 'div':
    case 'section':
    case 'article': return `\n${children}\n\n`;
    case 'span': return children;
    default:
      return children;
  }
}

/**
 * Accepts raw pasted/imported text (HTML or plain). Strips destructive
 * markup and returns uniform Markdown (or plain text if no HTML detected).
 */
export function sanitizePastedText(raw: string): string {
  if (!raw) return '';

  const trimmed = raw.trim();

  // Plain text passthrough (no html-like tags).
  if (!/[<>]/.test(trimmed)) {
    return trimmed;
  }

  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(`<div id="__root">${trimmed}</div>`, 'text/html');

    // Remove destructive elements entirely.
    BLOCKED_TAGS.forEach(t => {
      doc.querySelectorAll(t).forEach(n => n.remove());
    });
    // Strip event handlers + dangerous attributes.
    doc.querySelectorAll('*').forEach(el => {
      Array.from(el.attributes).forEach(attr => {
        const name = attr.name.toLowerCase();
        if (name.startsWith('on')) el.removeAttribute(attr.name);
        if (name === 'style' || name === 'class' || name === 'id') el.removeAttribute(attr.name);
        // Neutralize javascript: URIs.
        const val = (el.getAttribute(attr.name) || '').trim().toLowerCase();
        if (val.startsWith('javascript:')) el.removeAttribute(attr.name);
      });
    });

    const root = doc.getElementById('__root');
    if (!root) return escapeHtml(trimmed);

    const md = nodeToMarkdown(root)
      .replace(/\n{3,}/g, '\n\n') // collapse excessive blank lines
      .trim();

    return md;
  } catch {
    // If parsing fails, fall back to a naive strip of angle-bracket tags.
    return escapeHtml(trimmed.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
  }
}
