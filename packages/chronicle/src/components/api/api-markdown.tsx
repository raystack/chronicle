import { createMarkdownRenderer } from 'fumadocs-core/content/md';
import type { Root } from 'mdast';
import { toString as mdastToString } from 'mdast-util-to-string';
import remarkBreaks from 'remark-breaks';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import { Link } from '@/components/mdx/link';
import styles from './api-markdown.module.css';

// No rehype-raw: raw HTML in a spec is dropped, so spec text cannot inject markup.
const { Markdown } = createMarkdownRenderer({ remarkPlugins: [remarkGfm, remarkBreaks] });
const parser = unified().use(remarkParse);

export function ApiMarkdown({ text, className }: { text: string; className?: string }) {
  return (
    <div className={className ? `${styles.root} ${className}` : styles.root}>
      <Markdown components={{ a: Link }}>{text}</Markdown>
    </div>
  );
}

export function apiMarkdownToText(text: string): string {
  return mdastToString(parser.parse(text) as Root);
}
