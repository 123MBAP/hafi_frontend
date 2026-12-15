import { useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Bold, Eye, Heading, Italic, Link2, List, ListOrdered, PenLine, Strikethrough } from 'lucide-react';
import { RichText } from '@/utils/richText';

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  darkMode?: boolean;
  /** Height of the writing area, as a Tailwind class. */
  heightClass?: string;
  id?: string;
}

type Selection = { start: number; end: number };

/**
 * A text box with a formatting toolbar (bold, italic, headings, lists, links) and a preview.
 * The value stays plain text with markdown-style marks; see utils/richText.tsx.
 */
export default function RichTextEditor({
  value,
  onChange,
  placeholder,
  required,
  darkMode = false,
  heightClass = 'h-36',
  id,
}: RichTextEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const pendingSelection = useRef<Selection | null>(null);
  const [preview, setPreview] = useState(false);

  // Restore the cursor/selection after a toolbar change re-renders the text.
  useLayoutEffect(() => {
    const sel = pendingSelection.current;
    const el = textareaRef.current;
    if (!sel || !el) return;
    pendingSelection.current = null;
    el.focus();
    el.setSelectionRange(sel.start, sel.end);
  }, [value]);

  const apply = (next: string, selection: Selection) => {
    pendingSelection.current = selection;
    onChange(next);
  };

  /** Wrap the selection in marks, or insert them around a placeholder word. */
  const wrap = (before: string, after = before, placeholderText = 'text') => {
    const el = textareaRef.current;
    if (!el) return;
    const { selectionStart: s, selectionEnd: e } = el;
    const selected = value.slice(s, e);

    // Already wrapped: toggle the marks off.
    if (selected && value.slice(s - before.length, s) === before && value.slice(e, e + after.length) === after) {
      apply(value.slice(0, s - before.length) + selected + value.slice(e + after.length), {
        start: s - before.length,
        end: e - before.length,
      });
      return;
    }
    const inner = selected || placeholderText;
    apply(value.slice(0, s) + before + inner + after + value.slice(e), {
      start: s + before.length,
      end: s + before.length + inner.length,
    });
  };

  /** Add (or remove) a prefix on every line the selection touches. */
  const prefixLines = (makePrefix: (index: number) => string, matcher: RegExp) => {
    const el = textareaRef.current;
    if (!el) return;
    const { selectionStart: s, selectionEnd: e } = el;
    const lineStart = value.lastIndexOf('\n', s - 1) + 1;
    const nextBreak = value.indexOf('\n', e);
    const lineEnd = nextBreak === -1 ? value.length : nextBreak;
    const lines = value.slice(lineStart, lineEnd).split('\n');
    const allPrefixed = lines.every((line) => !line.trim() || matcher.test(line));
    const changed = lines
      .map((line, i) => {
        if (!line.trim()) return line;
        const bare = line.replace(matcher, '');
        return allPrefixed ? bare : makePrefix(i) + bare;
      })
      .join('\n');
    apply(value.slice(0, lineStart) + changed + value.slice(lineEnd), {
      start: lineStart,
      end: lineStart + changed.length,
    });
  };

  const addLink = () => {
    const el = textareaRef.current;
    if (!el) return;
    const url = window.prompt('Link address (https://...)', 'https://');
    if (!url) return;
    const trimmed = url.trim();
    if (!/^(https?:\/\/|mailto:)\S+$/i.test(trimmed)) return;
    wrap('[', `](${trimmed})`, 'link text');
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (!(event.ctrlKey || event.metaKey)) return;
    const key = event.key.toLowerCase();
    if (key === 'b') {
      event.preventDefault();
      wrap('**');
    } else if (key === 'i') {
      event.preventDefault();
      wrap('*');
    } else if (key === 'k') {
      event.preventDefault();
      addLink();
    }
  };

  const tools = [
    { label: 'Bold (Ctrl+B)', icon: Bold, run: () => wrap('**') },
    { label: 'Italic (Ctrl+I)', icon: Italic, run: () => wrap('*') },
    { label: 'Strikethrough', icon: Strikethrough, run: () => wrap('~~') },
    { label: 'Heading', icon: Heading, run: () => prefixLines(() => '## ', /^\s*#{1,3}\s+/) },
    { label: 'Bulleted list', icon: List, run: () => prefixLines(() => '- ', /^\s*[-*•]\s+/) },
    { label: 'Numbered list', icon: ListOrdered, run: () => prefixLines((i) => `${i + 1}. `, /^\s*\d+[.)]\s+/) },
    { label: 'Link (Ctrl+K)', icon: Link2, run: addLink },
  ];

  const frame = darkMode ? 'border-gray-700 bg-gray-900' : 'border-gray-200 bg-white';
  const bar = darkMode ? 'border-gray-700 bg-gray-800/60' : 'border-gray-200 bg-gray-50';
  const toolBtn = darkMode
    ? 'text-gray-300 hover:bg-gray-700 hover:text-white'
    : 'text-gray-600 hover:bg-gray-200 hover:text-gray-900';
  const tab = (active: boolean) =>
    `inline-flex items-center gap-1 px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider transition-colors ${
      active
        ? 'bg-[#E5252A] text-white'
        : darkMode
          ? 'text-gray-400 hover:text-white'
          : 'text-gray-500 hover:text-gray-900'
    }`;

  return (
    <div className={`border focus-within:ring-1 focus-within:ring-emerald-500 transition-all ${frame}`} style={{ borderRadius: '2px' }}>
      <div className={`flex flex-wrap items-center justify-between gap-2 border-b px-1.5 py-1 ${bar}`}>
        <div className="flex flex-wrap items-center gap-0.5" role="toolbar" aria-label="Formatting">
          {tools.map(({ label, icon: Icon, run }) => (
            <button
              key={label}
              type="button"
              title={label}
              aria-label={label}
              disabled={preview}
              onMouseDown={(e) => e.preventDefault()} // keep the text selection
              onClick={run}
              className={`p-1.5 rounded transition-colors disabled:opacity-40 disabled:pointer-events-none ${toolBtn}`}
            >
              <Icon className="w-3.5 h-3.5" />
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1">
          <button type="button" className={tab(!preview)} onClick={() => setPreview(false)}>
            <PenLine className="w-3 h-3" /> Write
          </button>
          <button type="button" className={tab(preview)} onClick={() => setPreview(true)}>
            <Eye className="w-3 h-3" /> Preview
          </button>
        </div>
      </div>

      {/* Kept mounted while previewing so the form's "required" check still sees it. */}
      <textarea
        id={id}
        ref={textareaRef}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
        required={required}
        placeholder={placeholder}
        className={`${preview ? 'sr-only' : ''} block w-full p-2.5 text-sm resize-y bg-transparent focus:outline-none ${heightClass} ${
          darkMode ? 'text-white placeholder-gray-500' : 'text-gray-900 placeholder-gray-400'
        }`}
      />
      {preview && (
        <div className={`p-2.5 text-sm overflow-auto ${heightClass} ${darkMode ? 'text-gray-200' : 'text-gray-800'}`}>
          {value.trim() ? (
            <RichText text={value} />
          ) : (
            <p className={darkMode ? 'text-gray-500' : 'text-gray-400'}>Nothing to preview yet.</p>
          )}
        </div>
      )}

      <p className={`border-t px-2.5 py-1 text-[10px] ${darkMode ? 'border-gray-700 text-gray-500' : 'border-gray-200 text-gray-400'}`}>
        **bold** · *italic* · ## heading · - list · 1. numbered · [text](https://link)
      </p>
    </div>
  );
}
