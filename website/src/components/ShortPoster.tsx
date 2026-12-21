'use client';

import { useState } from 'react';

export default function ShortPoster({ posterUrl }: { posterUrl?: string | null }) {
  const src = posterUrl?.trim();
  const [loadedSrc, setLoadedSrc] = useState<string>();

  return (
    <div className="aspect-[16/10] overflow-hidden bg-[#E6F4FF] bg-[url('/hero/hero-3.jpg')] bg-cover bg-center">
      {src && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={src}
          ref={(image) => {
            if (image?.complete && image.naturalWidth > 0) setLoadedSrc(src);
          }}
          src={src}
          alt=""
          loading="lazy"
          className={`h-full w-full object-cover ${loadedSrc === src ? '' : 'invisible'}`}
          onLoad={() => setLoadedSrc(src)}
          onError={() => setLoadedSrc(undefined)}
        />
      )}
    </div>
  );
}
