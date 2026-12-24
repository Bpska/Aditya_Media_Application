'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useSiteLang } from './LanguageProvider';

export type HeroSlideInput = { src: string; link?: string; alt?: string };
type Slide = { src: string; alt: string; link?: string };

const DEFAULT_SLIDES: Slide[] = [
  {
    src: '/editorial/odisha-stage.webp',
    alt: 'Odia performers on a warmly lit stage',
  },
  {
    src: '/editorial/odisha-community.webp',
    alt: 'Odisha artisans working at a loom',
  },
  {
    src: '/editorial/odisha-studio.webp',
    alt: 'A cinema camera on a production set',
  },
];

function toSlides(items?: (string | HeroSlideInput)[], fallback: Slide[] = DEFAULT_SLIDES): Slide[] {
  const out: Slide[] = [];
  const defaultAlt = 'Aditya Media Odisha banner';
  for (const raw of items ?? []) {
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
  const cls = `absolute inset-0 block h-full w-full transition-opacity duration-500 motion-reduce:transition-none ${
    active ? 'opacity-100' : 'pointer-events-none opacity-0'
  }`;

  if (!slide.link) {
    return <div className={cls} aria-hidden={!active}>{img}</div>;
  }
  if (/^https?:\/\//i.test(slide.link)) {
    return (
      <a href={slide.link} target="_blank" rel="noreferrer" className={`${cls} cursor-pointer`} tabIndex={active ? undefined : -1} aria-hidden={!active}>
        {img}
      </a>
    );
  }
  return (
    <Link href={slide.link} className={`${cls} cursor-pointer`} tabIndex={active ? undefined : -1} aria-hidden={!active}>
      {img}
    </Link>
  );
}

export default function HeroSlider({
  desktopImages,
  mobileImages,
  lead,
}: {
  desktopImages?: (string | HeroSlideInput)[];
  mobileImages?: (string | HeroSlideInput)[];
  lead?: HeroSlideInput;
}) {
  const desktop = toSlides(desktopImages);
  const mobile = toSlides(mobileImages, desktop);
  const leadSlide = lead && { src: lead.src, alt: lead.alt ?? '' };
  const withLead = (slides: Slide[]) =>
    leadSlide ? [leadSlide, ...slides.filter((slide) => slide.src !== leadSlide.src)] : slides;
  const desktopSlides = withLead(desktop);
  const mobileSlides = withLead(mobile);

  return (
    <>
      <SlideDeck slides={desktopSlides} className="hidden md:block" />
      <SlideDeck slides={mobileSlides} className="md:hidden" />
    </>
  );
}

function SlideDeck({ slides, className }: { slides: Slide[]; className: string }) {
  const { t } = useSiteLang();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const start = useRef<number | null>(null);
  const active = index % slides.length;
  const move = (delta: number) => setIndex((i) => (i + delta + slides.length) % slides.length);

  useEffect(() => {
    if (slides.length <= 1 || paused) return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const timer = window.setInterval(() => {
      setIndex((i) => (i + 1) % slides.length);
    }, 4000);
    return () => window.clearInterval(timer);
  }, [slides.length, paused]);

  return (
    <div className={`slide-deck ${className}`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={(event) => {
        setPaused(true);
        start.current = event.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(event) => {
        const end = event.changedTouches[0]?.clientX;
        if (start.current !== null && end !== undefined && Math.abs(end - start.current) > 45) {
          move(end < start.current ? 1 : -1);
        }
        start.current = null;
        setPaused(false);
      }}>
      {slides.map((slide, i) => (
        <SlideImage key={`${slide.src}-${i}`} slide={slide} active={active === i} alt={t(slide.alt)} />
      ))}
      {slides.length > 1 && (
        <div className="slide-controls">
          <button type="button" aria-label={t('Previous slide')} onClick={() => move(-1)}>
            <ChevronLeft size={19} aria-hidden />
          </button>
          <div className="flex items-center">
            {slides.map((slide, i) => (
              <button type="button" key={`${slide.src}-${i}`} aria-label={`${t('Slide')} ${i + 1}`}
                aria-pressed={active === i} onClick={() => setIndex(i)} />
            ))}
          </div>
          <button type="button" aria-label={t('Next slide')} onClick={() => move(1)}>
            <ChevronRight size={19} aria-hidden />
          </button>
        </div>
      )}
    </div>
  );
}
