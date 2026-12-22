import { createMarkdownRenderer } from 'fumadocs-core/content/md';
// Subpath import: the mdx-plugins index pulls remark-image, which needs node:url and breaks the client.
import { remarkDirectiveAdmonition } from 'fumadocs-core/mdx-plugins/remark-directive-admonition';
import type { Element } from 'hast';
import type { Root } from 'mdast';
import type { MdxJsxFlowElement } from 'mdast-util-mdx-jsx';
import { toString as mdastToString } from 'mdast-util-to-string';
import type { ComponentProps } from 'react';
import rehypeRaw from 'rehype-raw';
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize';
import remarkDirective from 'remark-directive';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import { visit } from 'unist-util-visit';
import {
  CalloutContainer,
  CalloutDescription,
  CalloutTitle,
  MdxBlockquote,
} from '@/components/common/callout';
import { Link } from '@/components/mdx/link';
import { ADMONITION_TAGS, ADMONITION_TYPES } from '@/lib/admonition';
import remarkUnusedDirectives from '@/lib/remark-unused-directives';
import styles from './api-markdown.module.css';

// The admonition plugin makes MDX JSX nodes; this markdown renderer has no MDX, so turn them into marked divs.
const calloutHandler = (state: { all: (node: MdxJsxFlowElement) => unknown[] }, jsx: MdxJsxFlowElement) => {
  const type = jsx.attributes.find(a => a.type === 'mdxJsxAttribute' && a.name === 'type')?.value;
  const element: Element = {
    type: 'element',
    tagName: 'div',
    properties: { dataCallout: jsx.name, dataType: typeof type === 'string' ? type : undefined },
    children: state.all(jsx) as Element['children'],
  };
  return element;
};

// HTML in a spec is parsed, then sanitized (GitHub schema: no scripts or event handlers,
// href only http/https/mailto/relative/#, img src only http/https). Callout markers are allowed;
// a spec can fake one with raw HTML, which only changes the style.
const schema = {
  ...defaultSchema,
  attributes: {
    ...defaultSchema.attributes,
    div: [...(defaultSchema.attributes?.div ?? []), 'dataCallout', 'dataType'],
  },
};

const { Markdown } = createMarkdownRenderer({
  remarkPlugins: [
    remarkGfm,
    remarkDirective,
    [remarkDirectiveAdmonition, { tags: ADMONITION_TAGS, types: ADMONITION_TYPES }],
    remarkUnusedDirectives,
  ],
  remarkRehypeOptions: { allowDangerousHtml: true, handlers: { mdxJsxFlowElement: calloutHandler } },
  rehypePlugins: [rehypeRaw, [rehypeSanitize, schema]],
});
const parser = unified().use(remarkParse).use(remarkGfm).use(remarkDirective).use(remarkUnusedDirectives);

type DivProps = ComponentProps<'div'> & { 'data-callout'?: string; 'data-type'?: string };

function CalloutDiv({ 'data-callout': callout, 'data-type': type, children, ...props }: DivProps) {
  if (callout === ADMONITION_TAGS.CalloutContainer) {
    return (
      <CalloutContainer type={type as ComponentProps<typeof CalloutContainer>['type']}>{children}</CalloutContainer>
    );
  }
  if (callout === ADMONITION_TAGS.CalloutTitle) return <CalloutTitle>{children}</CalloutTitle>;
  if (callout === ADMONITION_TAGS.CalloutDescription) return <CalloutDescription>{children}</CalloutDescription>;
  return <div {...props}>{children}</div>;
}

const components = { a: Link, blockquote: MdxBlockquote, div: CalloutDiv };

export function ApiMarkdown({ text, className }: { text: string; className?: string }) {
  return (
    <div className={className ? `${styles.root} ${className}` : styles.root}>
      {/* String(): YAML can give a number or a boolean here. */}
      <Markdown components={components}>{String(text)}</Markdown>
    </div>
  );
}

// Join text blocks with a space: mdast-util-to-string alone runs paragraphs and list items together.
export function apiMarkdownToText(text: string): string {
  const parts: string[] = [];
  const tree = parser.runSync(parser.parse(String(text))) as Root;
  visit(tree, ['paragraph', 'heading', 'code', 'tableCell', 'html'], (node) => {
    // Block HTML: remove tags, keep text. Inline HTML tags are left out by includeHtml: false.
    parts.push(node.type === 'html' ? node.value.replace(/<[^>]*>/g, ' ') : mdastToString(node, { includeHtml: false }));
    return 'skip';
  });
  return parts.join(' ').replace(/\s+/g, ' ').trim();
}
