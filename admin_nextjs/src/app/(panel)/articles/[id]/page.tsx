import { PageHeader } from '@/components/ui';
import ArticleForm from '@/components/ArticleForm';
import { serverGet } from '@/lib/session';

export default async function EditArticle({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const a = await serverGet<{ id: string; title: string; slug: string; summary: string | null; body: string; language: string; categoryId: string; status: string; kind: 'blog' | 'post'; coverMediaId: string | null; coverMedia: { cdnUrl: string | null } | null; isBreaking: boolean }>(`/admin/articles/${id}`);
  return (<><PageHeader title="Edit article" /><ArticleForm initial={{ ...a, summary: a.summary ?? '' }} /></>);
}
