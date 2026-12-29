'use client';

import { Button } from '@heroui/react';

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

/**
 * Renders a recoverable application error boundary.
 *
 * @param props - Captured error and the Next.js retry callback.
 * @returns A concise error state with one recovery action.
 */
export default function ErrorPage({ error, reset }: ErrorPageProps) {
  return (
    <main
      className="app-shell flex min-h-[70dvh] items-center justify-center px-5"
      id="main-content"
    >
      <section className="max-w-sm text-center" role="alert">
        <h1 className="text-3xl font-semibold tracking-tight">
          We couldn&apos;t load this view
        </h1>
        <p className="mt-3 text-sm text-muted-foreground">
          {error.digest ? `Reference ${error.digest}` : 'Please try again.'}
        </p>
        <Button
          className="mt-6 min-h-11 rounded-xl"
          onPress={reset}
          variant="primary"
        >
          Try again
        </Button>
      </section>
    </main>
  );
}
