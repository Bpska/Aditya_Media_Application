import Link from 'next/link';
import T from '@/components/T';

export default function NotFound() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 text-center sm:px-6">
      <h1 className="text-2xl font-extrabold text-[#002970]"><T k="Page not found" /></h1>
      <Link href="/" className="mt-5 inline-flex rounded-full bg-[#002970] px-4 py-2 text-sm font-bold text-white">
        <T k="Back to Home" />
      </Link>
    </div>
  );
}
