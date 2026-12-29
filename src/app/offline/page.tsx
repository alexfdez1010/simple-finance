import { BrandMark } from '@/components/ui/brand-mark';

/** Public, non-personal fallback cached by the worker; retry performs a full navigation to restore connectivity. */
export default function OfflinePage() {
  return (
    <main
      id="main-content"
      className="flex min-h-dvh items-center justify-center p-6"
    >
      <div className="finance-card w-full max-w-md space-y-5 p-6 sm:p-10">
        <BrandMark />
        <h1 className="text-2xl font-semibold tracking-tight">
          You’re offline
        </h1>
        <p className="text-sm leading-6 text-muted-foreground">
          Connect to the internet to view your portfolio and save changes.
        </p>
        <a
          href="/dashboard"
          className="inline-flex min-h-12 items-center justify-center rounded-xl bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          Try again
        </a>
      </div>
    </main>
  );
}
