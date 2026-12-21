import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { ApiMarkdown, apiMarkdownToText } from './api-markdown';

const html = (text: string) => renderToStaticMarkup(<ApiMarkdown text={text} />);

describe('ApiMarkdown', () => {
  test('renders bold', () => {
    expect(html('**a**')).toContain('<strong>a</strong>');
  });

  test('keeps a single new line as a line break', () => {
    expect(html('a\nb')).toContain('<br/>');
  });

  test('splits paragraphs on a blank line', () => {
    expect(html('a\n\nb').match(/<p>/g)).toHaveLength(2);
  });

  test('renders lists', () => {
    expect(html('- x')).toContain('<ul>');
  });

  test('drops raw HTML', () => {
    expect(html('<script>alert(1)</script>')).not.toContain('<script');
  });
});

describe('apiMarkdownToText', () => {
  test('removes markdown syntax', () => {
    expect(apiMarkdownToText('**a** b')).toBe('a b');
  });
});
