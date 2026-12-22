import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { ApiMarkdown, apiMarkdownToText } from './api-markdown';

const html = (text: string) => renderToStaticMarkup(<ApiMarkdown text={text} />);

describe('ApiMarkdown', () => {
  test('renders bold', () => {
    expect(html('**a**')).toContain('<strong>a</strong>');
  });

  test('treats a single new line as a soft break', () => {
    expect(html('a\nb')).not.toContain('<br');
  });

  test('splits paragraphs on a blank line', () => {
    expect(html('a\n\nb').match(/<p>/g)).toHaveLength(2);
  });

  test('renders lists', () => {
    expect(html('- x')).toContain('<ul>');
  });

  test('renders safe HTML', () => {
    expect(html('<p>Retrieves a <b>pet</b></p>')).toContain('Retrieves a <b>pet</b>');
  });

  test('removes unsafe HTML', () => {
    const out = html('<script>alert(1)</script><img src="x.png" onerror="alert(1)">');
    expect(out).not.toContain('<script');
    expect(out).not.toContain('onerror');
  });

  test('removes data: links', () => {
    expect(html('[x](data:text/html,hi)')).not.toContain('data:');
  });

  test('does not crash on a number', () => {
    expect(html(1.5 as unknown as string)).toContain('1.5');
  });
});

describe('apiMarkdownToText', () => {
  test('removes markdown syntax', () => {
    expect(apiMarkdownToText('**a** b')).toBe('a b');
  });

  test('keeps the text of HTML', () => {
    expect(apiMarkdownToText('<p>Retrieves a pet</p>')).toBe('Retrieves a pet');
    expect(apiMarkdownToText('<b>Invalid</b> status')).toBe('Invalid status');
  });

  test('removes GFM syntax', () => {
    expect(apiMarkdownToText('~~old~~ new\n\n| a | b |\n|---|---|\n| 1 | 2 |')).toBe('old new a b 1 2');
  });

  test('puts a space between blocks and lines', () => {
    expect(apiMarkdownToText('a\nb\n\nc\n- d\n- e')).toBe('a b c d e');
  });
});

describe('ApiMarkdown callouts', () => {
  test.each([
    ['info', 'accent'],
    ['warning', 'attention'],
    ['danger', 'alert'],
    ['success', 'success'],
  ])(':::%s renders a %s callout', (name, type) => {
    const out = html(`:::${name}\nBody\n:::`);
    expect(out).toContain('Body');
    expect(out).toContain(type);
    expect(out).not.toContain(':::');
  });

  test('shows the title', () => {
    expect(html(':::warning[Rate limit]\nMax **10**.\n:::')).toContain('<strong>Rate limit</strong>');
  });

  test('keeps colons in normal text', () => {
    expect(html('Scope read:pets on host:8080')).toContain('read:pets on host:8080');
  });

  test('renders a blockquote as a callout', () => {
    const out = html('> quoted');
    expect(out).not.toContain('<blockquote');
    expect(out).toContain('quoted');
  });

  test('plain text has no directive syntax', () => {
    expect(apiMarkdownToText(':::warning[Rate limit]\nMax 10.\n:::')).toBe('Rate limit Max 10.');
  });
});
