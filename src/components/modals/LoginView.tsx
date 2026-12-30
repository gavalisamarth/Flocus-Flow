import React, { useState } from 'react';
import { Lock } from 'lucide-react';
import { authAdapter } from '../../services/authAdapter';
import type { SessionRecord } from '../../types/models';

interface LoginViewProps {
  onLogin: (session: SessionRecord) => Promise<void>;
}

export const LoginView: React.FC<LoginViewProps> = ({ onLogin }) => {
  const [showLocalForm, setShowLocalForm] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState<'google' | 'local' | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleGoogle = async () => {
    setError(null);
    setLoading('google');
    try {
      const session = await authAdapter.signInWithGoogle();
      await onLogin(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setLoading(null);
    }
  };

  const handleLocal = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading('local');
    try {
      const session = await authAdapter.createLocalSession(displayName, email);
      await onLogin(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create local session.');
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-canvas p-4">
      <div className="w-full max-w-sm rounded-lg border border-subtle bg-surface p-7">
        <div className="mb-7 text-center">
          <div className="mx-auto mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-accent text-base font-bold text-white">
            F
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-primary">FocusFlow</h1>
          <p className="mt-1.5 text-sm text-secondary">
            Your calm daily execution &amp; study workspace.
          </p>
        </div>

        {error && (
          <div className="mb-4 rounded-md border border-p1/40 bg-p1/10 px-3 py-2 text-xs text-p1">
            {error}
          </div>
        )}

        {!showLocalForm ? (
          <div className="space-y-2.5">
            <button
              type="button"
              disabled={loading !== null}
              onClick={() => void handleGoogle()}
              className="flex w-full items-center justify-center rounded-md bg-accent px-4 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {loading === 'google' ? 'Connecting…' : 'Continue with Google'}
            </button>

            <button
              type="button"
              disabled={loading !== null}
              onClick={() => setShowLocalForm(true)}
              className="flex w-full items-center justify-center rounded-md border border-subtle bg-canvas px-4 py-2.5 text-sm font-medium text-primary transition-colors hover:bg-surface-hover disabled:opacity-50"
            >
              Continue Offline (Local Account)
            </button>
          </div>
        ) : (
          <form onSubmit={(e) => void handleLocal(e)} className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-secondary">Name</label>
              <input
                autoFocus
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Your name"
                className="w-full rounded-md border px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-secondary">
                Email (optional)
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-md border px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={loading !== null}
              className="w-full rounded-md bg-accent px-4 py-2.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
            >
              {loading === 'local' ? 'Creating…' : 'Start Local Session'}
            </button>
            <button
              type="button"
              onClick={() => setShowLocalForm(false)}
              className="w-full py-1.5 text-xs text-muted hover:text-primary"
            >
              Back
            </button>
          </form>
        )}

        <div className="mt-6 flex items-start gap-2 rounded-md bg-canvas px-3 py-2.5 text-[11px] leading-relaxed text-muted">
          <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>
            Your data stays local-first. Google Drive access is limited strictly to folders you select.
          </span>
        </div>
      </div>
    </div>
  );
};
