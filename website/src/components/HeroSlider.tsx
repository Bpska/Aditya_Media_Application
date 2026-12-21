'use client';
import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useSiteLang } from './LanguageProvider';

const SLIDES = [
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

export default function HeroSlider() {
  const [index, setIndex] = useState(0);
  const { t } = useSiteLang();

  useEffect(() => {
    const timer = setInterval(() => {
      setIndex((i) => (i + 1) % SLIDES.length);
    }, 3500);
    return () => clearInterval(timer);
  }, []);

  const prev = () => setIndex((i) => (i - 1 + SLIDES.length) % SLIDES.length);
  const next = () => setIndex((i) => (i + 1) % SLIDES.length);

  return (
    <div className="relative w-full overflow-hidden bg-white">
      <div className="relative aspect-[16/9] max-h-[540px] w-full">
        {SLIDES.map((slide, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={slide.src}
            src={slide.src}
            alt={i === index ? t(slide.alt) : ''}
            className={`absolute inset-0 h-full w-full object-contain transition-opacity duration-500 sm:object-cover ${
              i === index ? 'opacity-100' : 'pointer-events-none opacity-0'
            }`}
          />
        ))}
      </div>

      <button
        type="button"
        onClick={prev}
        aria-label={t("Previous slide")}
        className="absolute left-2 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-[#002970] shadow-sm backdrop-blur-xs transition-colors hover:bg-white sm:left-3"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={next}
        aria-label={t("Next slide")}
        className="absolute right-2 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-[#002970] shadow-sm backdrop-blur-xs transition-colors hover:bg-white sm:right-3"
      >
        <ChevronRight className="h-4 w-4" />
      </button>

      <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-black/35 px-2.5 py-1 backdrop-blur-xs">
        {SLIDES.map((_, i) => (
          <button
            key={i}
            type="button"
            onClick={() => setIndex(i)}
            aria-label={`${t('Slide')} ${i + 1}`}
            aria-pressed={i === index}
            className={`h-2 rounded-full transition-all ${
              i === index ? 'w-5 bg-[#00BAF2]' : 'w-2 bg-white/75'
            }`}
          />
        ))}
      </div>
    </div>
  );
}
