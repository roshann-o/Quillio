import { useState } from 'react';
import { X, Flag } from 'lucide-react';
import { REPORT_REASONS } from '../utilities/constants';
import api from '../services/api';
import toast from 'react-hot-toast';

export default function ReportModal({ open, targetType, targetId, onClose }) {
  const [reason, setReason] = useState(REPORT_REASONS[0]);
  const [details, setDetails] = useState('');
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/reports', { targetType, targetId, reason, details });
      toast.success(data.message);
      setDetails('');
      onClose();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-sm p-4" role="dialog" aria-modal="true">
      <form onSubmit={handleSubmit} className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-card-hover">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2 text-ink">
            <Flag className="h-4 w-4 text-accent" />
            <h3 className="font-serif text-xl font-semibold">Report {targetType === 'blog' ? 'Article' : 'Comment'}</h3>
          </div>
          <button type="button" onClick={onClose} className="rounded-full p-1 text-muted hover:bg-canvas">
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="text-sm text-muted mb-4">
          Help keep Quillio thoughtful and safe. Our moderation team reviews every report.
        </p>

        <label className="block text-xs font-medium text-ink mb-1.5">Reason</label>
        <select
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          className="input-editorial mb-4"
        >
          {REPORT_REASONS.map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>

        <label className="block text-xs font-medium text-ink mb-1.5">Additional context (optional)</label>
        <textarea
          rows={3}
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          placeholder="Briefly explain what feels wrong..."
          className="input-editorial resize-none"
        />

        <div className="mt-6 flex justify-end gap-3">
          <button type="button" onClick={onClose} className="btn-secondary py-2 px-5">Cancel</button>
          <button type="submit" disabled={loading} className="btn-primary py-2 px-5">
            {loading ? 'Submitting...' : 'Submit Report'}
          </button>
        </div>
      </form>
    </div>
  );
}
