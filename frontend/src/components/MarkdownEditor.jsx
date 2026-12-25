import { useRef, useState } from 'react';
import {
  Bold,
  Italic,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Quote,
  Link as LinkIcon,
  Code,
  Image as ImageIcon,
  Eye,
  PenLine,
  Columns2,
} from 'lucide-react';
import MarkdownRenderer from './MarkdownRenderer';
import api from '../services/api';
import toast from 'react-hot-toast';

export default function MarkdownEditor({ value, onChange, placeholder = 'Begin your story here...' }) {
  const [mode, setMode] = useState('write'); // 'write' | 'split' | 'preview'
  const [uploading, setUploading] = useState(false);
  const textareaRef = useRef(null);
  const fileInputRef = useRef(null);

  const insertSyntax = (prefix, suffix = '', defaultText = '') => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = value.slice(start, end) || defaultText;
    const next = value.slice(0, start) + prefix + selected + suffix + value.slice(end);
    onChange(next);

    requestAnimationFrame(() => {
      el.focus();
      const cursorStart = start + prefix.length;
      const cursorEnd = cursorStart + selected.length;
      el.setSelectionRange(cursorStart, cursorEnd);
    });
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const formData = new FormData();
    formData.append('image', file);
    try {
      const { data } = await api.post('/blogs/upload-image', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      insertSyntax(`\n![${file.name.replace(/\.[^/.]+$/, '')}](${data.url})\n`);
      toast.success('Image inserted into your story.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const tools = [
    { icon: Heading2, label: 'Heading 2', action: () => insertSyntax('\n## ', '\n', 'Section Heading') },
    { icon: Heading3, label: 'Heading 3', action: () => insertSyntax('\n### ', '\n', 'Subheading') },
    { icon: Bold, label: 'Bold', action: () => insertSyntax('**', '**', 'bold text') },
    { icon: Italic, label: 'Italic', action: () => insertSyntax('*', '*', 'italic text') },
    { icon: Quote, label: 'Blockquote', action: () => insertSyntax('\n> ', '\n', 'A memorable quote') },
    { icon: List, label: 'Bullet List', action: () => insertSyntax('\n- ', '', 'List item') },
    { icon: ListOrdered, label: 'Numbered List', action: () => insertSyntax('\n1. ', '', 'First point') },
    { icon: LinkIcon, label: 'Link', action: () => insertSyntax('[', '](https://example.com)', 'link text') },
    { icon: Code, label: 'Inline Code', action: () => insertSyntax('`', '`', 'code') },
  ];

  const wordCount = value.trim() ? value.trim().split(/\s+/).length : 0;
  const estMinutes = Math.max(1, Math.ceil(wordCount / 200));

  return (
    <div className="rounded-2xl border border-border bg-surface overflow-hidden shadow-card">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-canvas/60 px-3 py-2.5">
        <div className="flex flex-wrap items-center gap-0.5">
          {tools.map(({ icon: Icon, label, action }) => (
            <button
              key={label}
              type="button"
              onClick={action}
              title={label}
              aria-label={label}
              className="rounded-lg p-2 text-muted transition-colors hover:bg-surface hover:text-ink"
            >
              <Icon className="h-4 w-4" />
            </button>
          ))}
          <span className="mx-1.5 h-5 w-px bg-border" />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            title="Upload image"
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-muted transition-colors hover:bg-surface hover:text-accent disabled:opacity-50"
          >
            <ImageIcon className="h-4 w-4" />
            <span className="hidden sm:inline">{uploading ? 'Uploading...' : 'Image'}</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={handleImageUpload}
            className="hidden"
          />
        </div>

        {/* Mode switcher */}
        <div className="inline-flex items-center rounded-full border border-border bg-surface p-0.5 text-xs font-medium">
          <button
            type="button"
            onClick={() => setMode('write')}
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1 transition-colors ${
              mode === 'write' ? 'bg-ink text-white' : 'text-muted hover:text-ink'
            }`}
          >
            <PenLine className="h-3.5 w-3.5" /> Write
          </button>
          <button
            type="button"
            onClick={() => setMode('split')}
            className={`hidden md:inline-flex items-center gap-1 rounded-full px-3 py-1 transition-colors ${
              mode === 'split' ? 'bg-ink text-white' : 'text-muted hover:text-ink'
            }`}
          >
            <Columns2 className="h-3.5 w-3.5" /> Split
          </button>
          <button
            type="button"
            onClick={() => setMode('preview')}
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1 transition-colors ${
              mode === 'preview' ? 'bg-ink text-white' : 'text-muted hover:text-ink'
            }`}
          >
            <Eye className="h-3.5 w-3.5" /> Preview
          </button>
        </div>
      </div>

      {/* Editor surface */}
      <div className={`min-h-[460px] ${mode === 'split' ? 'grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-border' : ''}`}>
        {(mode === 'write' || mode === 'split') && (
          <textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className="w-full min-h-[460px] resize-y bg-surface p-6 text-[15.5px] leading-relaxed text-ink placeholder:text-muted/60 focus:outline-none font-sans"
          />
        )}

        {(mode === 'preview' || mode === 'split') && (
          <div className="min-h-[460px] max-h-[680px] overflow-y-auto p-6 bg-canvas/30">
            {value.trim() ? (
              <MarkdownRenderer content={value} />
            ) : (
              <p className="text-sm italic text-muted">
                Live preview will appear here as you write in Markdown...
              </p>
            )}
          </div>
        )}
      </div>

      {/* Footer stats */}
      <div className="flex items-center justify-between border-t border-border bg-canvas/40 px-5 py-2.5 text-xs text-muted">
        <span>Supports Markdown: headings, lists, links, quotes, code &amp; images</span>
        <span className="font-medium text-ink/70">
          {wordCount} words • ~{estMinutes} min read
        </span>
      </div>
    </div>
  );
}
