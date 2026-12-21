import T from '@/components/T';
import Link from 'next/link';

export default function BrandLogo({
  size = 'md',
  light = false,
}: {
  size?: 'sm' | 'md' | 'lg';
  light?: boolean;
}) {
  const iconSize = size === 'lg' ? 46 : size === 'sm' ? 32 : 40;
  const titleCls =
    size === 'lg'
      ? 'text-xl font-bold'
      : size === 'sm'
        ? 'text-base font-bold'
        : 'text-lg font-bold';

  return (
    <Link href="/" className="group inline-flex min-w-0 items-center gap-3">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/brand-logo.jpeg"
        alt="Aditya Media"
        width={iconSize}
        height={iconSize}
        className="shrink-0 rounded-full object-cover shadow-sm transition-transform duration-200 group-hover:scale-105"
        style={{ width: iconSize, height: iconSize }}
      />
      <div className="leading-tight">
        <span className={`block font-display tracking-tight ${titleCls}`}>
          <span className={light ? 'text-white' : 'text-brown'}><T k="Aditya" /></span>{' '}
          <span className="text-amber"><T k="Media" /></span>
        </span>
        <span className={`block text-[11px] font-medium ${light ? 'text-sky-200' : 'text-muted'}`}>
          <T k="Odisha · Jatra · News" />
        </span>
      </div>
    </Link>
  );
}
