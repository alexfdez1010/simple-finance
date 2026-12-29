import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { getAuth } from '@/lib/auth/config';
import { PageHeading } from '@/components/workspace/page-heading';
import { SecuritySettings } from '@/components/security/security-settings';
import { InstallApp } from '@/components/pwa/install-app';

/** Reads only the authenticated owner's 2FA status; enrollment secrets never enter server-rendered props. */
export default async function SecurityPage() {
  const session = await getAuth().api.getSession({ headers: await headers() });
  if (!session) redirect('/auth?redirectTo=%2Fdashboard%2Fsecurity');
  return (
    <div className="workspace-content space-y-6 sm:space-y-8">
      <PageHeading title="Account security" />
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <SecuritySettings enabled={Boolean(session.user.twoFactorEnabled)} />
        <InstallApp />
      </div>
    </div>
  );
}
