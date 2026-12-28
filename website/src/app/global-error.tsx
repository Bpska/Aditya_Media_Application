'use client';

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="flex min-h-screen items-center justify-center bg-[#f7faff] p-6 text-[#0b1a33]">
        <div className="max-w-md rounded-2xl border border-[#dce7f7] bg-white p-8 text-center shadow-sm">
          <h1 className="text-xl font-bold">Aditya Media temporarily unavailable</h1>
          <p className="mt-2 text-sm text-[#42526b]">
            Please retry to reload the application cleanly.
          </p>
          <button
            type="button"
            onClick={() => reset()}
            className="mt-5 rounded-full bg-[#002e9e] px-5 py-2.5 text-xs font-bold text-white"
          >
            Retry Now
          </button>
        </div>
      </body>
    </html>
  );
}
