/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Notebook right pane: a SIMPLE rich-text editor.
 * Toolbar is intentionally minimal — Bold / Italic / Underline plus a row of
 * sample color swatches. No markdown syntax, no headings/lists/code clutter.
 *
 * The editing surface is a contentEditable div; content is persisted as HTML.
 * document.execCommand is used for formatting (wide browser + Electron support,
 * no external module required).
 *
 * Redesigned with a warm, minimalist Notion-style aesthetic, simplified
 * to remove reading progress, statuses, and metadata.
 */

import { useState, useEffect, useRef } from 'react';
import { NotebookNote } from '../../types';
import {
  Bold, Italic, Underline, FileDown, FileJson, BookOpen
} from 'lucide-react';
import { sanitizePastedText } from '../../utils/notebook-sanitize';
import { exportNoteMarkdown, exportNoteJson } from '../../utils/notebook-export';

interface NoteEditorProps {
  note: NotebookNote | null;
  onUpdate: (id: string, patch: Partial<NotebookNote>) => void;
}

// Notion color palette
const COLOR_SWATCHES: { label: string; value: string }[] = [
  { label: 'Default', value: '#37352f' },   // charcoal
  { label: 'Red', value: '#e03131' },       // Notion red
  { label: 'Orange', value: '#dd5b00' },    // Notion orange
  { label: 'Yellow', value: '#f5d75e' },    // Notion yellow
  { label: 'Green', value: '#1aae39' },     // Notion green
  { label: 'Blue', value: '#0075de' },      // Notion blue
  { label: 'Purple', value: '#7b3ff2' },    // Notion purple
  { label: 'Pink', value: '#ff64c8' },      // Notion pink
];

export default function NoteEditor({ note, onUpdate }: NoteEditorProps) {
  const [title, setTitle] = useState(note?.title || '');
  const [content, setContent] = useState(note?.content || '');
  const [activeColor, setActiveColor] = useState<string>('#37352f');
  // Forces a re-render so toolbar active-states refresh after selection changes.
  const [, setFmtTick] = useState(0);

  const editorRef = useRef<HTMLDivElement>(null);
  const lastSavedRef = useRef<{ title: string; content: string }>({
    title: note?.title || '',
    content: note?.content || '',
  });

  // Sync local editor DOM structure on note switch
  useEffect(() => {
    if (editorRef.current) {
      editorRef.current.innerHTML = content;
    }
  }, [note?.id]);

  // Persist edits (title + content) on a debounce.
  useEffect(() => {
    if (!note) return;
    if (title === lastSavedRef.current.title && content === lastSavedRef.current.content) return;
    const handle = setTimeout(() => {
      onUpdate(note.id, { title, content });
      lastSavedRef.current = { title, content };
    }, 600);
    return () => clearTimeout(handle);
  }, [title, content, note, onUpdate]);

  if (!note) {
    return (
      <div className="flex-grow flex flex-col items-center justify-center text-[#a4a097] bg-white p-10 select-none">
        <BookOpen className="h-12 w-12 mb-3 opacity-30 text-[#5645d4]" />
        <p className="font-semibold text-sm text-[#37352f]">Select a document to begin writing</p>
        <p className="text-xs mt-1 text-[#a4a097]">Your edits are saved automatically offline.</p>
      </div>
    );
  }

  // ---- Rich-text helpers (execCommand based, zero dependencies) -------------
  const exec = (command: string, value?: string) => {
    editorRef.current?.focus();
    document.execCommand(command, false, value);
    if (editorRef.current) {
      setContent(editorRef.current.innerHTML);
    }
    setFmtTick(t => t + 1);
  };

  const handleColorPick = (color: string) => {
    setActiveColor(color);
    exec('foreColor', color);
  };

  const queryState = () => {
    try {
      return {
        bold: document.queryCommandState('bold'),
        italic: document.queryCommandState('italic'),
        underline: document.queryCommandState('underline'),
      };
    } catch {
      return { bold: false, italic: false, underline: false };
    }
  };

  const fmt = queryState();

  const handleInput = () => {
    if (editorRef.current) {
      setContent(editorRef.current.innerHTML);
    }
    setFmtTick(t => t + 1);
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    e.preventDefault();
    const html = e.clipboardData.getData('text/html');
    const text = e.clipboardData.getData('text');
    const clean = sanitizePastedText(html || text);
    document.execCommand('insertHTML', false, clean);
    if (editorRef.current) {
      setContent(editorRef.current.innerHTML);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      document.execCommand('insertHTML', false, '&nbsp;&nbsp;&nbsp;&nbsp;');
    }
  };

  const ToolbarButton = ({
    icon: Icon,
    label,
    onClick,
    active,
  }: { icon: any; label: string; onClick: () => void; active?: boolean }) => (
    <button
      type="button"
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      title={label}
      className={`p-1 rounded transition-colors cursor-pointer ${
        active
          ? 'bg-[#ede9e4] text-[#37352f] font-semibold'
          : 'text-[#5d5b54] hover:bg-[#ede9e4]/60 hover:text-[#37352f]'
      }`}
    >
      <Icon className="h-3.5 w-3.5" />
    </button>
  );

  return (
    <div className="flex-1 flex flex-col bg-white overflow-hidden min-h-0 text-[#37352f]">
      {/* Scrollable Document Container */}
      <div className="flex-grow min-h-0 overflow-y-auto custom-scrollbar">
        {/* Expansive Notion-Style Center Canvas */}
        <div className="max-w-[720px] mx-auto w-full px-6 md:px-12 py-10 flex flex-col min-h-full">
          
          {/* Low-profile Minimalist Format Toolbar */}
          <div className="flex items-center justify-between border-b border-[#e5e3df]/60 pb-2 mb-6 text-[#5d5b54]">
            {/* Formatting tools */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <ToolbarButton icon={Bold} label="Bold" onClick={() => exec('bold')} active={fmt.bold} />
              <ToolbarButton icon={Italic} label="Italic" onClick={() => exec('italic')} active={fmt.italic} />
              <ToolbarButton icon={Underline} label="Underline" onClick={() => exec('underline')} active={fmt.underline} />
              <div className="w-px h-3.5 bg-[#e5e3df] mx-1" />
              
              {/* Notion-style color swatches */}
              <div className="flex items-center gap-1">
                {COLOR_SWATCHES.map(sw => (
                  <button
                    key={sw.value}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => handleColorPick(sw.value)}
                    title={`Color: ${sw.label}`}
                    className={`h-4.5 w-4.5 rounded-full border transition-all hover:scale-110 cursor-pointer ${
                      activeColor === sw.value ? 'ring-1 ring-[#5645d4] border-white' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: sw.value }}
                  />
                ))}
              </div>
            </div>

            {/* Actions: Export only */}
            <div className="flex items-center gap-1">
              <button
                onClick={() => exportNoteMarkdown(note)}
                title="Export as Markdown"
                className="p-1 rounded text-[#5d5b54] hover:bg-black/[0.04] hover:text-[#37352f] transition-all cursor-pointer"
              >
                <FileDown className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => exportNoteJson(note)}
                title="Export as JSON"
                className="p-1 rounded text-[#5d5b54] hover:bg-black/[0.04] hover:text-[#37352f] transition-all cursor-pointer"
              >
                <FileJson className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Large Title Input */}
          <input
            value={title}
            onChange={e => setTitle(e.target.value)}
            placeholder="Untitled"
            className="w-full text-3xl font-extrabold text-[#37352f] bg-transparent outline-none border-none placeholder:text-[#a4a097]/40 mb-6 pb-1 focus:ring-0 focus:border-none focus:outline-none"
          />

          {/* Rich Text Editor Surface */}
          <div
            ref={editorRef}
            contentEditable
            suppressContentEditableWarning
            onInput={handleInput}
            onPaste={handlePaste}
            onKeyDown={handleKeyDown}
            onMouseUp={handleInput}
            onKeyUp={handleInput}
            data-placeholder="Start typing..."
            className="flex-1 w-full outline-none text-sm leading-relaxed text-[#37352f] bg-white prose-note min-h-[400px] border-none"
            spellCheck
          />
        </div>
      </div>
    </div>
  );
}
