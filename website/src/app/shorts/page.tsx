import { redirect } from 'next/navigation';
import { isSiteLang } from '@/lib/i18n';

export default async function ShortsRedirectPage({ searchParams }: { searchParams: Promise<{ lang?: string }> }) {
  const { lang } = await searchParams;
  redirect(isSiteLang(lang) ? `/videos?lang=${lang}` : '/videos');
}
