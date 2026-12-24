import Link from 'next/link';
import T from '@/components/T';

export default function NotFound() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-24 text-center sm:px-6">
      <p className="font-display text-8xl font-bold text-amber-bright">404</p>
      <h1 className="mt-4 text-4xl font-extrabold text-brown"><T k="Page not found" /></h1>
      <Link href="/" className="mt-5 inline-flex rounded-full bg-brown px-4 py-2 text-sm font-bold text-white">
        <T k="Back to Home" />
      </Link>
    </div>
  );
}
