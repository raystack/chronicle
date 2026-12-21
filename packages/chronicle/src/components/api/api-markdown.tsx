import { createMarkdownRenderer } from 'fumadocs-core/content/md';
import type { Root } from 'mdast';
import { toString as mdastToString } from 'mdast-util-to-string';
import rehypeRaw from 'rehype-raw';
import rehypeSanitize from 'rehype-sanitize';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import { visit } from 'unist-util-visit';
import { Link } from '@/components/mdx/link';
import styles from './api-markdown.module.css';

// HTML in a spec is parsed, then sanitized (GitHub schema: no scripts or event handlers,
// href only http/https/mailto/relative/#, img src only http/https).
const { Markdown } = createMarkdownRenderer({
  remarkPlugins: [remarkGfm],
  remarkRehypeOptions: { allowDangerousHtml: true },
  rehypePlugins: [rehypeRaw, rehypeSanitize],
});
const parser = unified().use(remarkParse).use(remarkGfm);

export function ApiMarkdown({ text, className }: { text: string; className?: string }) {
  return (
    <div className={className ? `${styles.root} ${className}` : styles.root}>
      {/* String(): YAML can give a number or a boolean here. */}
      <Markdown components={{ a: Link }}>{String(text)}</Markdown>
    </div>
  );
}

// Join text blocks with a space: mdast-util-to-string alone runs paragraphs and list items together.
export function apiMarkdownToText(text: string): string {
  const parts: string[] = [];
  visit(parser.parse(String(text)) as Root, ['paragraph', 'heading', 'code', 'tableCell', 'html'], (node) => {
    // Block HTML: remove tags, keep text. Inline HTML tags are left out by includeHtml: false.
    parts.push(node.type === 'html' ? node.value.replace(/<[^>]*>/g, ' ') : mdastToString(node, { includeHtml: false }));
    return 'skip';
  });
  return parts.join(' ').replace(/\s+/g, ' ').trim();
}
