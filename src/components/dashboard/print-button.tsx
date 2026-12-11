"use client";

export function PrintButton() {
  return (
    <button
      onClick={() => window.print()}
      className="mb-6 rounded-md border border-stone-300 px-3 py-1.5 text-sm font-medium text-stone-700 print:hidden"
    >
      Print
    </button>
  );
}
