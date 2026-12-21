import T from './T';

const SCREENS = [
  {
    label: 'Services',
    src: '/app-screens/services.jpg',
    alt: 'Aditya Media Android App — Services, Daily Quiz, Kalyan Bima and Puraskara',
  },
  {
    label: 'Rasi',
    src: '/app-screens/rasi.jpg',
    alt: 'Aditya Media Android App — Daily Horoscope and Panchang screen',
  },
];

export default function AndroidPhoneMockup() {
  return (
    <div className="grid w-full max-w-[560px] grid-cols-1 items-start justify-items-center gap-6 min-[480px]:grid-cols-2 min-[480px]:gap-4">
      {SCREENS.map(({ label, src, alt }) => (
        <figure key={label} className="w-full max-w-[260px] text-center">
          <div className="overflow-hidden rounded-[1.9rem] border-[6px] border-[#0F172A] bg-[#0F172A] shadow-lg ring-1 ring-slate-900/15">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt="" width={460} height={1024} loading="lazy" className="block h-auto w-full rounded-[1.45rem]" />
          </div>
          <figcaption className="mt-3 text-sm font-bold text-[#002970]">
            <span aria-hidden="true"><T k={label} /></span>
            <span className="sr-only"><T k={alt} /></span>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}
