import T from '@/components/T';
import Link from 'next/link';

export default function BrandLogo({
  size = 'md',
  light = false,
  logoUrl,
}: {
  size?: 'sm' | 'md' | 'lg';
  light?: boolean;
  logoUrl?: string;
}) {
  const iconSize = size === 'lg' ? 46 : size === 'sm' ? 32 : 48;
  const titleCls =
    size === 'lg'
      ? 'text-xl font-bold'
      : size === 'sm'
        ? 'text-base font-bold'
        : 'text-xl font-bold';
  const src = logoUrl?.trim() || '/brand-logo.jpeg';

  return (
    <Link href="/" className="group inline-flex min-w-0 items-center gap-3">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt="Aditya Media"
        width={iconSize}
        height={iconSize}
        className="shrink-0 rounded-full object-cover shadow-sm transition-transform duration-200 group-hover:scale-105"
        style={{ width: iconSize, height: iconSize }}
      />
      <div className="leading-tight">
        <span className={`block font-display tracking-tight ${titleCls}`}>
          <span className={light ? 'text-white' : 'text-brown'}><T k="Aditya" /></span>{' '}
          <span className={light ? 'text-amber-bright' : 'text-brown-deep'}><T k="Media" /></span>
        </span>
        <span className={`block text-[11px] font-medium ${light ? 'text-sky-100' : 'text-muted'}`}>
          <T k="Odisha Media" />
        </span>
      </div>
    </Link>
  );
}
