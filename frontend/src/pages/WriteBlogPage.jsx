import { useEffect, useState, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ImagePlus, X, Send, Save, Eye, ArrowLeft } from 'lucide-react';
import MarkdownEditor from '../components/MarkdownEditor';
import MarkdownRenderer from '../components/MarkdownRenderer';
import { CATEGORIES } from '../utilities/constants';
import { resolveImageUrl } from '../utilities/format';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import api from '../services/api';
import toast from 'react-hot-toast';

export default function WriteBlogPage() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const fileRef = useRef(null);

  useDocumentMeta({ title: isEditing ? 'Edit Story' : 'Write a Story' });

  const [form, setForm] = useState({
    title: '',
    subtitle: '',
    excerpt: '',
    category: CATEGORIES[0],
    tags: '',
    content: '',
    coverImage: '',
  });
  const [coverFile, setCoverFile] = useState(null);
  const [coverPreview, setCoverPreview] = useState('');
  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  useEffect(() => {
    if (!isEditing) return;
    async function loadExisting() {
      try {
        const { data } = await api.get(`/blogs/edit/${id}`);
        const b = data.blog;
        setForm({
          title: b.title || '',
          subtitle: b.subtitle || '',
          excerpt: b.excerpt || '',
          category: b.category || CATEGORIES[0],
          tags: Array.isArray(b.tags) ? b.tags.join(', ') : '',
          content: b.content || '',
          coverImage: b.coverImage || '',
        });
        if (b.coverImage) setCoverPreview(resolveImageUrl(b.coverImage));
      } catch (err) {
        toast.error(err.message);
        navigate('/dashboard');
      } finally {
        setLoading(false);
      }
    }
    loadExisting();
  }, [id, isEditing, navigate]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      return toast.error('Cover image must be under 5 MB.');
    }
    setCoverFile(file);
    setCoverPreview(URL.createObjectURL(file));
  };

  const clearCover = () => {
    setCoverFile(null);
    setCoverPreview('');
    setForm((prev) => ({ ...prev, coverImage: '' }));
    if (fileRef.current) fileRef.current.value = '';
  };

  const handleSubmit = async (targetStatus) => {
    if (form.title.trim().length < 5) {
      return toast.error('Please enter a title of at least 5 characters.');
    }
    if (!form.excerpt.trim()) {
      return toast.error('Please write a short description for your story.');
    }
    if (form.content.trim().length < 20) {
      return toast.error('Please write at least a short paragraph before saving.');
    }

    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('title', form.title.trim());
      fd.append('subtitle', form.subtitle.trim());
      fd.append('excerpt', form.excerpt.trim());
      fd.append('category', form.category);
      fd.append('tags', form.tags);
      fd.append('content', form.content);
      fd.append('status', targetStatus);

      if (coverFile) {
        fd.append('coverImage', coverFile);
      } else {
        fd.append('coverImage', form.coverImage.trim());
      }

      const config = { headers: { 'Content-Type': 'multipart/form-data' } };
      const { data } = isEditing
        ? await api.put(`/blogs/${id}`, fd, config)
        : await api.post('/blogs', fd, config);

      toast.success(data.message);
      if (targetStatus === 'published') {
        navigate(`/blog/${data.blog.slug}`);
      } else {
        navigate('/dashboard?tab=drafts');
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 space-y-5">
        <div className="h-10 w-64 rounded-xl skeleton" />
        <div className="h-56 w-full rounded-2xl skeleton" />
        <div className="h-96 w-full rounded-2xl skeleton" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-ink mb-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back
          </button>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-ink">
            {isEditing ? 'Edit Story' : 'Write a New Story'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="btn-secondary py-2 px-4 text-xs sm:text-sm"
          >
            <Eye className="h-4 w-4" /> Preview
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSubmit('draft')}
            className="btn-secondary py-2 px-4 text-xs sm:text-sm"
          >
            <Save className="h-4 w-4" /> Save Draft
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSubmit('published')}
            className="btn-accent py-2 px-5 text-xs sm:text-sm"
          >
            <Send className="h-4 w-4" /> {saving ? 'Saving...' : 'Publish'}
          </button>
        </div>
      </div>

      {/* Form Fields */}
      <div className="space-y-6">
        {/* Cover Image */}
        <div className="card-editorial p-6">
          <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-3">
            Cover Image
          </label>
          {coverPreview ? (
            <div className="relative rounded-2xl overflow-hidden border border-border bg-canvas">
              <img src={coverPreview} alt="Cover preview" className="w-full h-64 sm:h-80 object-cover" />
              <button
                type="button"
                onClick={clearCover}
                className="absolute top-3 right-3 rounded-full bg-surface/95 p-2 text-ink shadow-subtle hover:bg-red-50 hover:text-red-600"
                aria-label="Remove cover image"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-border bg-canvas/50 px-6 py-10 text-center hover:border-accent hover:bg-accent-soft/40 transition-colors"
              >
                <ImagePlus className="h-7 w-7 text-accent mb-2" />
                <span className="text-sm font-medium text-ink">Upload a cover image</span>
                <span className="text-xs text-muted mt-1">JPG, PNG, WebP, or GIF (max 5 MB)</span>
              </button>

              <div className="space-y-2">
                <label className="block text-xs font-medium text-muted">Or paste an image URL</label>
                <input
                  type="url"
                  value={form.coverImage}
                  onChange={(e) => {
                    setForm({ ...form, coverImage: e.target.value });
                    if (e.target.value.startsWith('http')) setCoverPreview(e.target.value);
                  }}
                  placeholder="https://images.unsplash.com/..."
                  className="input-editorial"
                />
              </div>
            </div>
          )}
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>

        {/* Title / Subtitle / Excerpt */}
        <div className="card-editorial p-6 sm:p-8 space-y-5">
          <div>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Give your story a compelling title..."
              className="w-full bg-transparent font-serif text-3xl sm:text-4xl font-semibold text-ink placeholder:text-muted/50 focus:outline-none"
            />
          </div>

          <div>
            <input
              type="text"
              value={form.subtitle}
              onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
              placeholder="Optional subtitle to frame the idea..."
              className="w-full bg-transparent text-lg text-muted placeholder:text-muted/50 focus:outline-none border-b border-border pb-4"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">
              Short description (excerpt) *
            </label>
            <textarea
              rows={2}
              maxLength={400}
              value={form.excerpt}
              onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
              placeholder="A brief 1-2 sentence summary shown on story cards and search previews..."
              className="input-editorial resize-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1.5">Category *</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="input-editorial"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1.5">
                Tags <span className="font-normal text-muted">(comma-separated)</span>
              </label>
              <input
                type="text"
                value={form.tags}
                onChange={(e) => setForm({ ...form, tags: e.target.value })}
                placeholder="design, minimalism, writing"
                className="input-editorial"
              />
            </div>
          </div>
        </div>

        {/* Markdown Editor */}
        <MarkdownEditor
          value={form.content}
          onChange={(next) => setForm((prev) => ({ ...prev, content: next }))}
        />
      </div>

      {/* Full Article Preview Modal */}
      {previewOpen && (
        <div className="fixed inset-0 z-50 bg-ink/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-canvas rounded-3xl border border-border max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-card-hover">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-surface/95 backdrop-blur px-6 py-4">
              <span className="text-xs font-semibold uppercase tracking-wider text-accent">
                Reader Preview
              </span>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="rounded-full p-2 text-muted hover:bg-canvas hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6 sm:p-10 max-w-3xl mx-auto">
              <span className="inline-block rounded-full bg-accent-soft px-3 py-1 text-xs font-medium text-accent mb-4">
                {form.category}
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-ink leading-tight">
                {form.title || 'Untitled Story'}
              </h2>
              {form.subtitle && <p className="mt-3 text-lg text-muted">{form.subtitle}</p>}
              {coverPreview && (
                <img
                  src={coverPreview}
                  alt="Cover"
                  className="mt-6 w-full max-h-96 object-cover rounded-2xl border border-border"
                />
              )}
              <div className="mt-8">
                <MarkdownRenderer content={form.content || '*Start typing to preview your essay.*'} />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
