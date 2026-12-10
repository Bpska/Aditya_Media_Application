import { getTokens } from '@/lib/session';
import OpportunitiesPanel from './opportunities-panel';

export default async function OpportunitiesPage() {
  const { role } = await getTokens();
  return <OpportunitiesPanel canReview={role === 'admin' || role === 'superadmin'} />;
}
