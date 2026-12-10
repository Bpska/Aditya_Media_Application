import Sidebar from '@/components/Sidebar';
import Topbar from '@/components/Topbar';
import { getTokens } from '@/lib/session';

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const { role } = await getTokens();
  return (
    <div className="flex min-h-screen bg-page">
      <Sidebar role={role ?? 'user'} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar role={role ?? 'user'} />
        <main className="min-w-0 flex-1 p-8 max-[800px]:p-4">
          <div className="mx-auto max-w-[1440px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
