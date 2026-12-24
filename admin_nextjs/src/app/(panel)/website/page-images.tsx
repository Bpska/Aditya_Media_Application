'use client';

import { Save } from 'lucide-react';
import { Card } from '@/components/ui';
import { Field, engBtnPrimary, engInput } from '@/components/engagement';
import { ImagePicker } from '@/components/ImageLibrary';

const placements = [
  { id: 'homeHero', label: 'Homepage hero opening image' },
  { id: 'home', label: 'Homepage audition section' },
  { id: 'about', label: 'About page' },
  { id: 'services', label: 'Services page' },
  { id: 'media', label: 'Media page' },
  { id: 'blog', label: 'Blog page' },
] as const;
const libraryImage = /^\/media\/[0-9a-f-]{36}\/image$/i;

export type PageImages = Partial<Record<(typeof placements)[number]['id'], string | null>>;

function isImageSource(value: string) {
  if (libraryImage.test(value)) return true;
  const url = URL.canParse(value) ? new URL(value) : null;
  return url?.protocol === 'https:' && !url.username && !url.password;
}

export default function WebsitePageImages({
  images, onChange, canSave, saving, onSave,
}: {
  images: PageImages;
  onChange: (images: PageImages) => void;
  canSave: boolean;
  saving: boolean;
  onSave: () => void;
}) {
  const valid = placements.every(({ id }) => typeof images[id] !== 'string' || isImageSource(images[id].trim()));

  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-ink">Website page images</h2>
          <p className="mt-1 text-xs text-muted">Choose an image from the library, use a public HTTPS URL, or hide the image.</p>
        </div>
        <button type="button" className={engBtnPrimary} disabled={!canSave || !valid || saving} onClick={onSave}>
          <Save size={14} aria-hidden /> {saving ? 'Publishing…' : 'Publish images'}
        </button>
      </div>
      <fieldset disabled={!canSave || saving} className="mt-5 grid gap-4 lg:grid-cols-2">
        {placements.map(({ id, label }) => {
          const source = images[id];
          const mode = source === null ? 'hidden' : source === undefined ? 'default' : 'custom';
          const custom = typeof source === 'string' ? source : '';
          return (
            <section key={id} className="space-y-3 rounded-xl border border-line bg-subtle/30 p-4">
              <Field label={label}>
                <select
                  className={engInput}
                  value={mode}
                  onChange={(event) => {
                    const choice = event.target.value;
                    onChange({ ...images, [id]: choice === 'hidden' ? null : choice === 'custom' ? '' : undefined });
                  }}
                >
                  <option value="default">Default image</option>
                  <option value="custom">Custom image</option>
                  <option value="hidden">Hidden</option>
                </select>
              </Field>
              {mode === 'custom' && (
                <>
                  <Field label="Image URL">
                    <input
                      className={engInput}
                      value={custom}
                      maxLength={2048}
                      placeholder="https://…"
                      onChange={(event) => onChange({ ...images, [id]: event.target.value })}
                    />
                  </Field>
                  <ImagePicker
                    value={libraryImage.test(custom.trim()) ? custom.trim() : ''}
                    onChoose={(image) => onChange({ ...images, [id]: image.cdnUrl })}
                    onClear={() => onChange({ ...images, [id]: undefined })}
                  />
                </>
              )}
            </section>
          );
        })}
      </fieldset>
    </Card>
  );
}
