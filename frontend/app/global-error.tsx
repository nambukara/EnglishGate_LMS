'use client';

import React from 'react';

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-900 px-4">
        <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 shadow-lg p-8 text-center space-y-4">
          <h1 className="text-xl font-bold text-slate-900">Application Error</h1>
          <p className="text-sm text-slate-600">
            EnglishGate LMS encountered a critical error. Please reload or try again.
          </p>
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex items-center justify-center rounded-xl bg-[#0c2340] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#13325b]"
          >
            Reload Application
          </button>
        </div>
      </body>
    </html>
  );
}
