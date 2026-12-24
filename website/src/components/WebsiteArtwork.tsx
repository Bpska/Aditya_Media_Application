import Image from 'next/image';
import { mediaUrl, type WebsiteCmsConfig } from '@/lib/api';

type Placement = Exclude<keyof NonNullable<WebsiteCmsConfig['website.pageImages']>, 'homeHero'>;

const defaults: Record<Placement, string> = {
  home: '/editorial/odisha-stage.webp',
  about: '/editorial/odisha-community.webp',
  services: '/editorial/odisha-studio.webp',
  media: '/editorial/odisha-stage.webp',
  blog: '/editorial/odisha-community.webp',
};

export default function WebsiteArtwork({
  config,
  placement,
  className = '',
}: {
  config: WebsiteCmsConfig | null;
  placement: Placement;
  className?: string;
}) {
  const image = config?.['website.pageImages']?.[placement];
  if (image === null) return null;

  const src = mediaUrl(image) ?? defaults[placement];
  return (
    <div className={`relative aspect-[16/10] w-full shrink-0 overflow-hidden rounded-2xl bg-slate-200 ${className}`}>
      <Image
        src={src}
        alt=""
        fill
        unoptimized
        sizes="(max-width: 767px) 100vw, 40vw"
        className="object-cover"
      />
    </div>
  );
}
