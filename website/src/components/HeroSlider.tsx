'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useSiteLang } from './LanguageProvider';

export type HeroSlideInput = { src: string; link?: string; alt?: string };
type Slide = { src: string; alt: string; link?: string };

const DEFAULT_SLIDES: Slide[] = [
  {
    src: '/hero/hero-1.jpg',
    alt: 'Aditya Media Odisha — Acting Auditions, Film & Stage Casting Studio in Bhubaneswar and Cuttack',
  },
  {
    src: '/hero/hero-2.jpg',
    alt: 'Aditya Media Kalyan Bima Insurance & Direct Medical Doctor Consultancy for Odisha Artists and Families',
  },
  {
    src: '/hero/hero-3.jpg',
    alt: 'Aditya Entertainment Odisha — Jatra Stage Shows, Sambalpuri Music & Regional Culture',
  },
];

function toSlides(items?: (string | HeroSlideInput)[], fallback: Slide[] = DEFAULT_SLIDES): Slide[] {
  const out: Slide[] = [];
  for (let idx = 0; idx < (items ?? []).length; idx++) {
    const raw = items![idx];
    const defaultAlt = DEFAULT_SLIDES[idx % DEFAULT_SLIDES.length]?.alt ?? 'Aditya Media Odisha Banner';
    if (typeof raw === 'string') {
      const src = raw.trim();
      if (src) out.push({ src, alt: defaultAlt });
    } else if (raw && typeof raw.src === 'string' && raw.src.trim()) {
      out.push({
        src: raw.src.trim(),
        alt: raw.alt?.trim() || defaultAlt,
        link: raw.link?.trim() || undefined,
      });
    }
  }
  return out.length > 0 ? out : fallback;
}

function SlideImage({ slide, active, alt }: { slide: Slide; active: boolean; alt: string }) {
  const img = (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={slide.src} alt={active ? alt : ''} className="h-full w-full object-cover" />
  );
  const cls = `absolute inset-0 block h-full w-full transition-opacity duration-500 ${
    active ? 'opacity-100' : 'pointer-events-none opacity-0'
  }`;

  if (!slide.link) {
    return <div className={cls}>{img}</div>;
  }
  if (/^https?:\/\//i.test(slide.link)) {
    return (
      <a href={slide.link} target="_blank" rel="noreferrer" className={`${cls} cursor-pointer`}>
        {img}
      </a>
    );
  }
  return (
    <Link href={slide.link} className={`${cls} cursor-pointer`}>
      {img}
    </Link>
  );
}

export default function HeroSlider({
  desktopImages,
  mobileImages,
}: {
  desktopImages?: (string | HeroSlideInput)[];
  mobileImages?: (string | HeroSlideInput)[];
}) {
  const desktopSlides = toSlides(desktopImages, DEFAULT_SLIDES);
  const mobileSlides = toSlides(mobileImages, desktopSlides);

  const [desktopIdx, setDesktopIdx] = useState(0);
  const [mobileIdx, setMobileIdx] = useState(0);
  const touchStartX = useRef<number | null>(null);
  const { t } = useSiteLang();

  useEffect(() => {
    if (desktopSlides.length <= 1) return;
    const timer = setInterval(() => {
      setDesktopIdx((i) => (i + 1) % desktopSlides.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [desktopSlides.length]);

  useEffect(() => {
    if (mobileSlides.length <= 1) return;
    const timer = setInterval(() => {
      setMobileIdx((i) => (i + 1) % mobileSlides.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [mobileSlides.length]);

  const safeDesktopIdx = desktopIdx % desktopSlides.length;
  const safeMobileIdx = mobileIdx % mobileSlides.length;

  const prevDesktop = () =>
    setDesktopIdx((i) => (i - 1 + desktopSlides.length) % desktopSlides.length);
  const nextDesktop = () =>
    setDesktopIdx((i) => (i + 1) % desktopSlides.length);

  const prevMobile = () =>
    setMobileIdx((i) => (i - 1 + mobileSlides.length) % mobileSlides.length);
  const nextMobile = () =>
    setMobileIdx((i) => (i + 1) % mobileSlides.length);

  return (
    <>
      {/* Desktop & Tablet Full-Bleed Widescreen Hero (md and up) */}
      <div className="relative hidden w-full overflow-hidden bg-[#001A4D] md:block">
        <div className="relative aspect-[16/9] max-h-[540px] w-full">
          {desktopSlides.map((slide, i) => (
            <SlideImage
              key={`d-${slide.src}-${i}`}
              slide={slide}
              active={i === safeDesktopIdx}
              alt={t(slide.alt)}
            />
          ))}
        </div>

        {desktopSlides.length > 1 && (
          <>
            <button
              type="button"
              onClick={prevDesktop}
              aria-label={t('Previous slide')}
              className="absolute left-4 top-1/2 z-10 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-[#002970] shadow-md backdrop-blur-xs transition-colors hover:bg-white"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={nextDesktop}
              aria-label={t('Next slide')}
              className="absolute right-4 top-1/2 z-10 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-[#002970] shadow-md backdrop-blur-xs transition-colors hover:bg-white"
            >
              <ChevronRight className="h-5 w-5" />
            </button>

            <div className="absolute bottom-4 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-black/40 px-3 py-1.5 backdrop-blur-xs">
              {desktopSlides.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setDesktopIdx(i)}
                  aria-label={`${t('Slide')} ${i + 1}`}
                  aria-pressed={i === safeDesktopIdx}
                  className={`h-2 rounded-full transition-all ${
                    i === safeDesktopIdx ? 'w-6 bg-[#00BAF2]' : 'w-2 bg-white/75'
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Dedicated Mobile Hero View (below md / < 768px) */}
      <div className="block w-full bg-gradient-to-b from-[#EAF5FF] to-white px-3 pt-3 md:hidden">
        <div
          className="relative overflow-hidden rounded-2xl border border-[#CBE9FF] bg-[#001A4D] shadow-md"
          onTouchStart={(e) => {
            touchStartX.current = e.touches[0]?.clientX ?? null;
          }}
          onTouchEnd={(e) => {
            const start = touchStartX.current;
            const end = e.changedTouches[0]?.clientX;
            touchStartX.current = null;
            if (start == null || end == null) return;
            const delta = end - start;
            if (delta > 40) prevMobile();
            else if (delta < -40) nextMobile();
          }}
        >
          <div className="relative aspect-[4/3] max-h-[360px] w-full">
            {mobileSlides.map((slide, i) => (
              <SlideImage
                key={`m-${slide.src}-${i}`}
                slide={slide}
                active={i === safeMobileIdx}
                alt={t(slide.alt)}
              />
            ))}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/55 to-transparent" />
          </div>

          {mobileSlides.length > 1 && (
            <>
              <button
                type="button"
                onClick={prevMobile}
                aria-label={t('Previous slide')}
                className="absolute left-2 top-1/2 z-10 grid size-8 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-[#002970] shadow-sm backdrop-blur-xs"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={nextMobile}
                aria-label={t('Next slide')}
                className="absolute right-2 top-1/2 z-10 grid size-8 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-[#002970] shadow-sm backdrop-blur-xs"
              >
                <ChevronRight className="h-4 w-4" />
              </button>

              <div className="absolute bottom-2.5 inset-x-3 z-10 flex items-center justify-between">
                <span className="rounded-full bg-black/50 px-2.5 py-0.5 text-[10px] font-bold text-white backdrop-blur-xs">
                  {safeMobileIdx + 1} / {mobileSlides.length}
                </span>
                <div className="flex items-center gap-1.5 rounded-full bg-black/45 px-2.5 py-1 backdrop-blur-xs">
                  {mobileSlides.map((_, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setMobileIdx(i)}
                      aria-label={`${t('Slide')} ${i + 1}`}
                      aria-pressed={i === safeMobileIdx}
                      className={`h-1.5 rounded-full transition-all ${
                        i === safeMobileIdx ? 'w-4 bg-[#00BAF2]' : 'w-1.5 bg-white/75'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}
