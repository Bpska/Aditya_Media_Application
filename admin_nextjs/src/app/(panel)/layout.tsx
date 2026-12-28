import Sidebar from '@/components/Sidebar';
import Topbar from '@/components/Topbar';
import PanelAppearance from '@/components/PanelAppearance';
import KeyboardNavAndScroll from '@/components/KeyboardNavAndScroll';
import { getTokens, serverGet } from '@/lib/session';

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const { role } = await getTokens();
  let permissions: string[] | null = null;
  if (role && role !== 'superadmin' && role !== 'user') {
    const res = await serverGet<{ permissions: string[] | null }>('/admin/my-permissions').catch(
      () => null,
    );
    permissions = res?.permissions ?? null;
  }
  return (
    <PanelAppearance>
      <a href="#admin-main-content" className="admin-skip-link">
        Skip to main content
      </a>
      <KeyboardNavAndScroll />
      <Sidebar role={role ?? 'user'} permissions={permissions} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar role={role ?? 'user'} />
        <main id="admin-main-content" className="panel-workspace min-w-0 flex-1 p-8 max-[800px]:p-4">
          <div className="mx-auto max-w-[1440px]">{children}</div>
        </main>
      </div>
    </PanelAppearance>
  );
}
