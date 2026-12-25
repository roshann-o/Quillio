import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, MailCheck, Info } from 'lucide-react';
import QuillioLogo from '../components/QuillioLogo';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import api from '../services/api';
import toast from 'react-hot-toast';

export default function ForgotPasswordPage() {
  useDocumentMeta({ title: 'Reset Password' });
  const navigate = useNavigate();

  const [step, setStep] = useState('request'); // 'request' | 'reset'
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [devNotice, setDevNotice] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRequest = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email: email.trim() });
      toast.success(data.message);
      if (data.resetToken) {
        setToken(data.resetToken);
        setDevNotice(data.devNotice);
      }
      setStep('reset');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/auth/reset-password', { token: token.trim(), password });
      toast.success(data.message);
      navigate('/login');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-74px)] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex justify-center mb-4">
            <QuillioLogo size="lg" />
          </div>
          <h1 className="font-serif text-3xl font-semibold text-ink">
            {step === 'request' ? 'Forgot your password?' : 'Set a new password'}
          </h1>
          <p className="mt-2 text-sm text-muted">
            {step === 'request'
              ? 'Enter your email and we will generate a secure reset token.'
              : 'Paste your reset token and choose a new password.'}
          </p>
        </div>

        <div className="card-editorial p-7 sm:p-8">
          {step === 'request' ? (
            <form onSubmit={handleRequest} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-ink mb-1.5">Email address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="input-editorial"
                />
              </div>
              <button type="submit" disabled={loading} className="btn-primary w-full py-3">
                {loading ? 'Generating token...' : 'Send Reset Token'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleReset} className="space-y-4">
              {devNotice && (
                <div className="rounded-xl border border-accent/30 bg-accent-soft p-3.5 text-xs text-ink space-y-1">
                  <p className="font-semibold flex items-center gap-1.5 text-accent">
                    <Info className="h-3.5 w-3.5" /> Local Development Notice
                  </p>
                  <p className="text-muted leading-relaxed">{devNotice}</p>
                </div>
              )}
              {!devNotice && (
                <div className="rounded-xl bg-accent-soft p-3.5 text-xs text-accent flex items-center gap-2">
                  <MailCheck className="h-4 w-4 shrink-0" /> Check your inbox for the reset token.
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-ink mb-1.5">Reset Token</label>
                <input
                  type="text"
                  required
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  placeholder="Paste reset token"
                  className="input-editorial font-mono text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink mb-1.5">New Password</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="input-editorial"
                />
              </div>
              <button type="submit" disabled={loading} className="btn-primary w-full py-3">
                {loading ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          )}
        </div>

        <p className="mt-6 text-center text-sm text-muted">
          <Link to="/login" className="inline-flex items-center gap-1.5 font-medium text-accent hover:underline">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
