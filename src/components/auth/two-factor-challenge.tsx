'use client';
import { useState } from 'react';
import { BrandMark } from '@/components/ui/brand-mark';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { authClient } from '@/lib/auth/client';
import { safeRedirect } from '@/lib/auth/redirect';

/** Completes a pending sign-in with TOTP or a single-use recovery code, preserving OAuth context. */
export function TwoFactorChallenge() {
  const search = useSearchParams();
  const [backup, setBackup] = useState(false);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  /** Verifies through Better Auth; OAuth redirects are performed by its client after session creation. */
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const result = backup
        ? await authClient.twoFactor.verifyBackupCode({
            code: code.trim(),
            trustDevice: false,
          })
        : await authClient.twoFactor.verifyTotp({
            code: code.trim(),
            trustDevice: false,
          });
      if (result.error) {
        setError('Invalid or expired code. Try again.');
        setBusy(false);
        return;
      }
      const data = result.data as { redirect?: boolean; url?: string } | null;
      if (data?.redirect && data.url) return;
      window.location.assign(safeRedirect(search.get('redirectTo')));
    } catch {
      setError('Could not connect. Try again.');
      setBusy(false);
    }
  }
  return (
    <main
      id="main-content"
      className="flex min-h-dvh items-center justify-center px-4 py-12"
    >
      <div className="finance-card flex w-full max-w-md flex-col gap-6 p-6 sm:p-10">
        <BrandMark />
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Verify your sign-in
          </h1>
          <p className="mt-3 text-sm text-muted-foreground">
            {backup
              ? 'Enter one of your recovery codes'
              : 'Enter the code from your authenticator app'}
          </p>
        </div>
        <form onSubmit={submit} className="space-y-5">
          <label className="grid gap-2 text-sm font-medium">
            {backup ? 'Recovery code' : 'Authentication code'}
            <input
              autoComplete="one-time-code"
              autoFocus
              required
              inputMode={backup ? 'text' : 'numeric'}
              pattern={backup ? undefined : '[0-9]{6}'}
              maxLength={backup ? 32 : 6}
              value={code}
              onChange={(event) => setCode(event.target.value)}
              disabled={busy}
              className="min-h-12 rounded-xl border border-input bg-background px-4 font-mono text-lg tracking-[0.2em] outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </label>
          {error && (
            <p role="alert" className="text-sm text-danger">
              {error}
            </p>
          )}
          <button
            disabled={busy}
            className="min-h-12 w-full rounded-xl bg-primary px-4 text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
          >
            {busy ? 'Verifying…' : 'Verify'}
          </button>
        </form>
        <button
          disabled={busy}
          onClick={() => {
            setBackup(!backup);
            setCode('');
            setError('');
          }}
          className="min-h-11 rounded-xl bg-surface-secondary text-sm font-medium hover:bg-default"
        >
          {backup ? 'Use authenticator app' : 'Use a recovery code'}
        </button>
        <Link
          href={`/auth?${search.toString()}`}
          className="flex min-h-11 items-center justify-center text-sm text-muted-foreground hover:text-foreground"
        >
          Back to sign in
        </Link>
      </div>
    </main>
  );
}
