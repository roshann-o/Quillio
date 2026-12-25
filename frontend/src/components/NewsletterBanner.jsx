import { useState } from 'react';
import { Mail, ArrowRight, CheckCircle2 } from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';

export default function NewsletterBanner() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [subscribed, setSubscribed] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    try {
      const { data } = await api.post('/newsletter/subscribe', { email: email.trim() });
      setSubscribed(true);
      setEmail('');
      toast.success(data.message);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mt-24">
      <div className="relative overflow-hidden rounded-[28px] border border-border bg-surface p-8 sm:p-14 shadow-card">
        <div className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-accent-soft blur-2xl opacity-80" />
        <div className="relative max-w-2xl mx-auto text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-3.5 py-1 text-xs font-medium text-accent mb-5">
            <Mail className="h-3.5 w-3.5" /> The Sunday Digest
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-ink tracking-[-0.02em]">
            Quiet stories, delivered once a week.
          </h2>
          <p className="mt-3 text-muted text-[15px] leading-relaxed">
            Receive our editors&apos; favorite essays, emerging voices, and writing notes every Sunday
            morning. Zero clutter, unsubscribe anytime.
          </p>

          {subscribed ? (
            <div className="mt-8 inline-flex items-center gap-2 rounded-full bg-accent-soft px-6 py-3 text-sm font-medium text-accent">
              <CheckCircle2 className="h-4 w-4" /> You&apos;re subscribed — see you Sunday!
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-8 flex flex-col sm:flex-row gap-3 max-w-lg mx-auto">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="input-editorial rounded-full px-5 flex-1 bg-canvas"
                aria-label="Email address"
              />
              <button type="submit" disabled={loading} className="btn-primary shrink-0">
                {loading ? 'Joining...' : 'Subscribe'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
