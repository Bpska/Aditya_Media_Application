'use client';

import { useState, type Dispatch, type SetStateAction } from 'react';
import { Plus, Save, Trash2, Upload } from 'lucide-react';
import { Field, Notice, engBtnGhost, engBtnPrimary, engInput } from '@/components/engagement';
import { ImagePicker } from '@/components/ImageLibrary';
import { Card } from '@/components/ui';

type Post = {
  id: string;
  kind: 'video' | 'story';
  title: string;
  body: string;
  url: string;
  image: string;
  published: boolean;
};

export type MediaBranch = {
  id: string;
  name: string;
  description: string;
  logo: string;
  published: boolean;
  posts: Post[];
};

export const initialBranches: MediaBranch[] = [
  { id: 'samachar', name: 'Aditya Samachar', description: 'News, community stories and reporting from Odisha.', logo: '/brands/aditya-samachar.jpeg', published: true, posts: [] },
  {
    id: 'entertainment', name: 'Aditya Entertainment',
    description: 'Watch Odia performances, music and releases from Aditya Entertainment.',
    logo: '/brands/aditya-entertainment.jpeg', published: true,
    posts: [{
      id: 'mann-karuchhe-thei-thei', kind: 'video', title: 'Mann Karuchhe Thei Thei',
      body: 'A Sambalpuri song featuring Aseema Panda and Ruku Suna.',
      url: 'https://www.youtube.com/watch?v=D8XJkADd0Vk', image: '', published: true,
    }],
  },
];

function ImageSource({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <div className="space-y-2">
      <Field label={label}>
        <input className={engInput} value={value} maxLength={2048} placeholder="Public HTTPS URL or image library" onChange={(e) => onChange(e.target.value)} />
      </Field>
      <ImagePicker value={value.startsWith('/media/') ? value : ''} onChoose={(image) => onChange(image.cdnUrl)} onClear={() => onChange('')} />
    </div>
  );
}

export default function MediaBranches({
  branches, setBranches, canSave, saving, onSave,
}: {
  branches: MediaBranch[];
  setBranches: Dispatch<SetStateAction<MediaBranch[]>>;
  canSave: boolean;
  saving: boolean;
  onSave: () => void;
}) {
  const [uploading, setUploading] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState('');
  const disabled = !canSave || saving || !!uploading;

  function updateBranch(id: string, update: (branch: MediaBranch) => MediaBranch) {
    setBranches((current) => current.map((branch) => branch.id === id ? update(branch) : branch));
  }

  function updatePost(branch: string, id: string, patch: Partial<Post>) {
    updateBranch(branch, (item) => ({
      ...item,
      posts: item.posts.map((post) => post.id === id ? { ...post, ...patch } : post),
    }));
  }

  async function uploadVideo(branch: string, post: string, file?: File) {
    if (!file || uploading) return;
    setUploading(post);
    setUploadError('');
    try {
      const data = new FormData();
      data.append('file', file);
      const response = await fetch('/api/upload/video', { method: 'POST', body: data });
      const result = await response.json();
      if (!response.ok || typeof result.cdnUrl !== 'string' || !result.cdnUrl) {
        throw new Error(typeof result.message === 'string' ? result.message : 'Video upload failed');
      }
      updatePost(branch, post, { url: result.cdnUrl });
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : 'Video upload failed');
    } finally {
      setUploading(null);
    }
  }

  return (
    <Card className="space-y-5 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-ink">Media branches</h2>
          <p className="mt-1 text-sm text-muted">Manage branch logos, videos, and written stories on the public Media page. Save changes to publish visible branches and posts.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={engBtnGhost} disabled={disabled || branches.length >= 24} onClick={() => setBranches((current) => [...current, {
            id: `branch-${crypto.randomUUID()}`, name: '', description: '', logo: '', published: false, posts: [],
          }])}><Plus size={15} /> Add branch</button>
          <button type="button" className={engBtnPrimary} disabled={disabled} onClick={onSave}><Save size={15} /> {saving ? 'Saving…' : 'Save media branches'}</button>
        </div>
      </div>
      {uploadError && <Notice kind="error">{uploadError}</Notice>}
      {!branches.length && <p className="rounded-xl bg-subtle p-4 text-sm text-muted">Add a branch to start publishing.</p>}
      <fieldset disabled={disabled} className="space-y-4">
        {branches.map((branch) => (
          <details key={branch.id} className="rounded-xl border border-line bg-subtle/30">
            <summary className="cursor-pointer px-4 py-3 text-sm font-semibold text-ink">
              {branch.name || 'New branch'} <span className="ml-2 font-normal text-muted">{branch.published ? 'Visible' : 'Draft'} · {branch.posts.length} posts</span>
            </summary>
            <div className="space-y-4 border-t border-line p-4">
              <div className="grid gap-3 lg:grid-cols-2">
                <Field label="Branch name"><input className={engInput} value={branch.name} maxLength={100} onChange={(e) => updateBranch(branch.id, (item) => ({ ...item, name: e.target.value }))} /></Field>
                <Field label="Branch description"><input className={engInput} value={branch.description} maxLength={400} onChange={(e) => updateBranch(branch.id, (item) => ({ ...item, description: e.target.value }))} /></Field>
                <ImageSource label="Branch logo" value={branch.logo} onChange={(logo) => updateBranch(branch.id, (item) => ({ ...item, logo }))} />
              </div>
              <label className="flex w-fit items-center gap-2 text-sm text-ink">
                <input type="checkbox" checked={branch.published} onChange={(e) => updateBranch(branch.id, (item) => ({ ...item, published: e.target.checked }))} />
                Show this branch on Media
              </label>
              {branch.posts.map((post) => (
                <section key={post.id} className="space-y-3 rounded-xl border border-line bg-surface p-4">
                  <div className="grid gap-3 lg:grid-cols-[1fr_12rem]">
                    <Field label="Post title"><input className={engInput} value={post.title} maxLength={140} onChange={(e) => updatePost(branch.id, post.id, { title: e.target.value })} /></Field>
                    <Field label="Post type"><select className={engInput} value={post.kind} onChange={(e) => updatePost(branch.id, post.id, { kind: e.target.value === 'video' ? 'video' : 'story', url: '' })}><option value="story">Story</option><option value="video">Video</option></select></Field>
                  </div>
                  <Field label={post.kind === 'video' ? 'Video description' : 'Story content'}><textarea className={engInput} rows={4} value={post.body} maxLength={6000} onChange={(e) => updatePost(branch.id, post.id, { body: e.target.value })} /></Field>
                  <div className="grid gap-3 lg:grid-cols-2">
                    <div className="space-y-2">
                      <Field label={post.kind === 'video' ? 'Video URL' : 'Article link (optional)'}><input className={engInput} value={post.url} maxLength={2048} placeholder={post.kind === 'video' ? 'YouTube, HTTPS video URL, or upload below' : 'https://… or /articles/…'} onChange={(e) => updatePost(branch.id, post.id, { url: e.target.value })} /></Field>
                      {post.kind === 'video' && <label className="grid gap-1 text-sm text-muted">
                        <span className="flex items-center gap-2"><Upload size={14} /> {uploading === post.id ? 'Uploading and processing video…' : 'Upload video'}</span>
                        <input className={engInput} type="file" accept="video/*" onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ''; void uploadVideo(branch.id, post.id, file); }} />
                      </label>}
                    </div>
                    <ImageSource label="Post image (optional)" value={post.image} onChange={(image) => updatePost(branch.id, post.id, { image })} />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={post.published} onChange={(e) => updatePost(branch.id, post.id, { published: e.target.checked })} /> Publish this post</label>
                    <button type="button" className={engBtnGhost} onClick={() => updateBranch(branch.id, (item) => ({ ...item, posts: item.posts.filter(({ id }) => id !== post.id) }))}><Trash2 size={14} /> Remove post</button>
                  </div>
                </section>
              ))}
              <div className="flex flex-wrap justify-between gap-2">
                <button type="button" className={engBtnGhost} disabled={branch.posts.length >= 40} onClick={() => updateBranch(branch.id, (item) => ({
                  ...item, posts: [{ id: crypto.randomUUID(), title: '', kind: 'story', body: '', image: '', url: '', published: false }, ...item.posts],
                }))}><Plus size={14} /> Add post</button>
                <button type="button" className={engBtnGhost} onClick={() => {
                  if (window.confirm(`Remove ${branch.name || 'this branch'} and all its posts when you save?`)) {
                    setBranches((current) => current.filter(({ id }) => id !== branch.id));
                  }
                }}><Trash2 size={14} /> Remove branch</button>
              </div>
            </div>
          </details>
        ))}
      </fieldset>
    </Card>
  );
}
