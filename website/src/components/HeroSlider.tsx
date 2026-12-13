'use client';
import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const SLIDES = [
  { src: '/hero/hero-1.jpg', alt: 'Your Journey Starts Here — Acting Opportunities & Insurance Benefit' },
  { src: '/hero/hero-2.jpg', alt: 'Welcome to Aditya Media — Dream. Act. Achieve.' },
  { src: '/hero/hero-3.jpg', alt: '₹50 Flat Cashback for New Verified Users' },
];

export default function HeroSlider() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setIndex((i) => (i + 1) % SLIDES.length);
    }, 3500);
    return () => clearInterval(timer);
  }, []);

  const prev = () => setIndex((i) => (i - 1 + SLIDES.length) % SLIDES.length);
  const next = () => setIndex((i) => (i + 1) % SLIDES.length);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#CBE9FF] bg-white shadow-sm">
      <div className="relative aspect-[16/9] w-full">
        {SLIDES.map((slide, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={slide.src}
            src={slide.src}
            alt={slide.alt}
            className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-500 ${
              i === index ? 'opacity-100' : 'pointer-events-none opacity-0'
            }`}
          />
        ))}
      </div>

      <button
        type="button"
        onClick={prev}
        aria-label="Previous slide"
        className="absolute left-2 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-[#002970] shadow-sm backdrop-blur-xs transition-colors hover:bg-white sm:left-3 sm:h-9 sm:w-9"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={next}
        aria-label="Next slide"
        className="absolute right-2 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-[#002970] shadow-sm backdrop-blur-xs transition-colors hover:bg-white sm:right-3 sm:h-9 sm:w-9"
      >
        <ChevronRight className="h-4 w-4" />
      </button>

      <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-black/35 px-2.5 py-1 backdrop-blur-xs">
        {SLIDES.map((_, i) => (
          <button
            key={i}
            type="button"
            onClick={() => setIndex(i)}
            aria-label={`Go to slide ${i + 1}`}
            className={`h-2 rounded-full transition-all ${
              i === index ? 'w-5 bg-[#00BAF2]' : 'w-2 bg-white/75'
            }`}
          />
        ))}
      </div>
    </div>
  );
}
