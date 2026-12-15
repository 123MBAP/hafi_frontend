import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { RichText, stripRichText } from '../richText';

const html = (text: string, links = true) => renderToStaticMarkup(<RichText text={text} links={links} />);

describe('RichText', () => {
  it('shows plain old descriptions unchanged', () => {
    expect(html('Photographers for weddings and events.')).toContain('<p>Photographers for weddings and events.</p>');
  });

  it('renders bold, italic and strikethrough', () => {
    const out = html('**Fast** and *reliable*, ~~expensive~~');
    expect(out).toContain('<strong class="font-bold">Fast</strong>');
    expect(out).toContain('<em class="italic">reliable</em>');
    expect(out).toContain('<s>expensive</s>');
  });

  it('renders headings, bullet and numbered lists', () => {
    const out = html('## What you get\n- Editing\n- Prints\n\n1. Book\n2. Pay');
    expect(out).toContain('<p class="font-bold');
    expect(out).toMatch(/<ul[^>]*><li>Editing<\/li><li>Prints<\/li><\/ul>/);
    expect(out).toMatch(/<ol[^>]*><li>Book<\/li><li>Pay<\/li><\/ol>/);
  });

  it('keeps single line breaks and splits paragraphs on blank lines', () => {
    const out = html('Line one\nLine two\n\nNew paragraph');
    expect(out).toContain('<p>Line one<br/>Line two</p><p>New paragraph</p>');
  });

  it('never turns typed HTML into markup', () => {
    const out = html('<img src=x onerror=alert(1)> <script>alert(1)</script>');
    expect(out).not.toContain('<img');
    expect(out).not.toContain('<script');
    expect(out).toContain('&lt;img');
  });

  it('only links to http(s) and mailto addresses', () => {
    expect(html('[Site](https://hafi.example)')).toContain('href="https://hafi.example"');
    expect(html('[Bad](javascript:alert(1))')).not.toContain('href=');
  });

  it('shows links as plain text inside a clickable card', () => {
    const out = html('[Site](https://hafi.example)', false);
    expect(out).not.toContain('<a');
    expect(out).toContain('Site');
  });

  it('does not treat a lone asterisk or snake_case as formatting', () => {
    const out = html('5 * 3 = 15 and file_name_here');
    expect(out).not.toContain('<em');
  });
});

describe('stripRichText', () => {
  it('removes the marks for previews and search', () => {
    expect(stripRichText('## Offer\n**Fast** *reliable* [site](https://x.io)\n- one\n- two')).toBe(
      'Offer Fast reliable site • one • two'
    );
  });

  it('leaves plain text alone', () => {
    expect(stripRichText('Plain description')).toBe('Plain description');
  });
});
