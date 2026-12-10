import Link from 'next/link';

export default function BrandLogo({
  size = 'md',
  light = false,
}: {
  size?: 'sm' | 'md' | 'lg';
  light?: boolean;
}) {
  const iconSize = size === 'lg' ? 46 : size === 'sm' ? 32 : 38;
  const titleCls =
    size === 'lg'
      ? 'text-xl font-bold'
      : size === 'sm'
        ? 'text-base font-bold'
        : 'text-lg font-bold';

  return (
    <Link href="/" className="inline-flex items-center gap-3 group">
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0 transition-transform duration-200 group-hover:scale-[1.03]"
      >
        <rect width="48" height="48" rx="12" fill="#45180C" />
        <rect x="2" y="2" width="44" height="44" rx="10" stroke="#FE9A00" strokeOpacity="0.45" strokeWidth="1.2" />
        <circle cx="24" cy="24" r="14" fill="#FE9A00" fillOpacity="0.16" />
        <circle cx="24" cy="24" r="10.5" fill="#FE9A00" />
        <path
          d="M24 8.5V11.5M24 36.5V39.5M8.5 24H11.5M36.5 24H39.5M13.05 13.05L15.17 15.17M32.83 32.83L34.95 34.95M34.95 13.05L32.83 15.17M15.17 32.83L13.05 34.95"
          stroke="#FE9A00"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <text
          x="24"
          y="28.5"
          textAnchor="middle"
          fill="#45180C"
          fontSize="12.5"
          fontWeight="800"
          fontFamily="system-ui, sans-serif"
        >
          AM
        </text>
      </svg>
      <div className="leading-tight">
        <span className={`block font-display tracking-tight ${titleCls} ${light ? 'text-white' : 'text-brown'}`}>
          Aditya Media
        </span>
        <span className={`block text-[11px] font-medium ${light ? 'text-amber-200' : 'text-muted'}`}>
          ଓଡ଼ିଶା · ଜାତ୍ରା · ଖବର
        </span>
      </div>
    </Link>
  );
}
