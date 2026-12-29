// The teacher guide's words are docs/teacher-guide.md, the approved text, and nowhere else. This
// turns the few kinds of Markdown it uses into blocks for the page.

import text from '../../docs/teacher-guide.md?raw';

export type Block =
  | { kind: 'h1' | 'h2' | 'h3' | 'p' | 'formula'; text: string }
  | { kind: 'ul' | 'ol'; items: string[] }
  | { kind: 'table'; heads: string[]; rows: string[][] };

const cells = (line: string) =>
  line
    .replace(/^\||\|$/g, '')
    .split('|')
    .map((c) => c.trim());

export function blocks(markdown: string): Block[] {
  return markdown
    .replace(/\r/g, '')
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean)
    .map((b): Block => {
      const lines = b.split('\n');
      const head = /^(#{1,3}) (.*)$/.exec(b);
      if (head) return { kind: `h${head[1].length}` as 'h1' | 'h2' | 'h3', text: head[2] };
      if (b.startsWith('```')) return { kind: 'formula', text: lines.slice(1, -1).join(' ') };
      if (b.startsWith('|')) {
        const [heads, , ...rows] = lines.map(cells);
        return { kind: 'table', heads, rows };
      }
      if (b.startsWith('- ')) return { kind: 'ul', items: lines.map((l) => l.slice(2)) };
      if (/^\d+\. /.test(b))
        return { kind: 'ol', items: lines.map((l) => l.replace(/^\d+\. /, '')) };
      return { kind: 'p', text: lines.join(' ') };
    });
}

export const GUIDE = blocks(text);
