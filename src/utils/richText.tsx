import { Fragment, type ReactNode } from 'react';

/**
 * Formatted descriptions are stored as plain text with a small set of markdown-style marks:
 *
 *   **bold**   *italic*   ~~strikethrough~~   [link text](https://example.com)
 *   ## Heading            - bullet item        1. numbered item
 *   A blank line starts a new paragraph; a single line break is kept as a line break.
 *
 * Storing plain text (not HTML) keeps old descriptions working unchanged, keeps search and
 * the chatbot readable, and means nothing typed into a description can inject HTML or
 * scripts: <RichText> builds React elements and never uses innerHTML.
 */

type Block =
  | { kind: 'heading'; text: string }
  | { kind: 'paragraph'; lines: string[] }
  | { kind: 'ul' | 'ol'; items: string[] };

const HEADING = /^\s*#{1,3}\s+(.+)$/;
const BULLET = /^\s*[-*•]\s+(.+)$/;
const NUMBERED = /^\s*\d+[.)]\s+(.+)$/;

function parseBlocks(source: string): Block[] {
  const blocks: Block[] = [];

  for (const rawLine of source.replace(/\r\n?/g, '\n').split('\n')) {
    const line = rawLine.trimEnd();
    const last = blocks[blocks.length - 1];
    if (!line.trim()) {
      // A blank line ends the current paragraph or list.
      if (last && last.kind !== 'heading') blocks.push({ kind: 'paragraph', lines: [] });
      continue;
    }
    const heading = line.match(HEADING);
    const listItem = line.match(BULLET) ?? line.match(NUMBERED);

    if (heading) {
      blocks.push({ kind: 'heading', text: heading[1] });
    } else if (listItem) {
      const kind = BULLET.test(line) ? 'ul' : 'ol';
      if (last && last.kind === kind) last.items.push(listItem[1]);
      else blocks.push({ kind, items: [listItem[1]] });
    } else if (last && last.kind === 'paragraph') {
      last.lines.push(line.trim());
    } else {
      blocks.push({ kind: 'paragraph', lines: [line.trim()] });
    }
  }
  // Drop the empty paragraphs left behind by blank lines.
  return blocks.filter((b) => b.kind !== 'paragraph' || b.lines.length > 0);
}

// Order matters: links first, then bold before italic so "**" is not read as two "*".
const INLINE =
  /\[([^\]\n]+)\]\(((?:https?:\/\/|mailto:)[^\s)]+)\)|\*\*(?=\S)(.+?)(?<=\S)\*\*|~~(?=\S)(.+?)(?<=\S)~~|(?<![\w*])\*(?=[^\s*])(.+?)(?<=[^\s*])\*(?![\w*])|(?<![\w])_(?=\S)(.+?)(?<=\S)_(?![\w])/g;

function renderInline(text: string, allowLinks: boolean, keyPrefix = ''): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  let index = 0;
  for (const match of text.matchAll(INLINE)) {
    const start = match.index ?? 0;
    if (start > last) out.push(text.slice(last, start));
    const key = `${keyPrefix}${index++}`;
    const [, linkText, href, bold, strike, italicStar, italicUnderscore] = match;

    if (linkText !== undefined) {
      out.push(
        allowLinks ? (
          <a
            key={key}
            href={href}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="underline decoration-1 underline-offset-2 text-[#E5252A] hover:opacity-80"
          >
            {renderInline(linkText, false, `${key}-`)}
          </a>
        ) : (
          <span key={key} className="underline decoration-1 underline-offset-2">
            {renderInline(linkText, false, `${key}-`)}
          </span>
        )
      );
    } else if (bold !== undefined) {
      out.push(<strong key={key} className="font-bold">{renderInline(bold, allowLinks, `${key}-`)}</strong>);
    } else if (strike !== undefined) {
      out.push(<s key={key}>{renderInline(strike, allowLinks, `${key}-`)}</s>);
    } else {
      const italic = italicStar ?? italicUnderscore ?? '';
      out.push(<em key={key} className="italic">{renderInline(italic, allowLinks, `${key}-`)}</em>);
    }
    last = start + match[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

interface RichTextProps {
  text?: string | null;
  className?: string;
  /**
   * Render links as real links. Turn off when the text sits inside another link
   * (e.g. a clickable card), where a nested link is invalid.
   */
  links?: boolean;
}

/** Shows a formatted description. Plain text without any marks shows exactly as before. */
export function RichText({ text, className = '', links = true }: RichTextProps) {
  if (!text?.trim()) return null;
  const blocks = parseBlocks(text);

  return (
    <div className={`space-y-2 break-words ${className}`}>
      {blocks.map((block, i) => {
        if (block.kind === 'heading') {
          return (
            <p key={i} className="font-bold text-[1.05em] leading-snug">
              {renderInline(block.text, links, `${i}-`)}
            </p>
          );
        }
        if (block.kind === 'paragraph') {
          return (
            <p key={i}>
              {block.lines.map((line, j) => (
                <Fragment key={j}>
                  {j > 0 && <br />}
                  {renderInline(line, links, `${i}-${j}-`)}
                </Fragment>
              ))}
            </p>
          );
        }
        const List = block.kind;
        return (
          <List key={i} className={`${block.kind === 'ul' ? 'list-disc' : 'list-decimal'} pl-5 space-y-0.5`}>
            {block.items.map((item, j) => (
              <li key={j}>{renderInline(item, links, `${i}-${j}-`)}</li>
            ))}
          </List>
        );
      })}
    </div>
  );
}

/**
 * The description as plain text, without formatting marks: for one- or two-line previews,
 * search and anywhere only text fits.
 */
export function stripRichText(text?: string | null): string {
  if (!text) return '';
  return text
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) =>
      line
        .replace(HEADING, '$1')
        .replace(BULLET, '• $1')
        .replace(NUMBERED, (_, item) => `${line.trim().match(/^\d+/)?.[0] ?? ''}. ${item}`)
    )
    .join('\n')
    .replace(/\[([^\]\n]+)\]\((?:https?:\/\/|mailto:)[^\s)]+\)/g, '$1')
    .replace(/\*\*(?=\S)(.+?)(?<=\S)\*\*/g, '$1')
    .replace(/~~(?=\S)(.+?)(?<=\S)~~/g, '$1')
    .replace(/(?<![\w*])\*(?=[^\s*])(.+?)(?<=[^\s*])\*(?![\w*])/g, '$1')
    .replace(/(?<![\w])_(?=\S)(.+?)(?<=\S)_(?![\w])/g, '$1')
    .replace(/\s*\n\s*/g, ' ')
    .trim();
}
