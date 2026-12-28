import type { ReactNode } from "react";

export function LoadingState() {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">Loading products…</span>
      <ul aria-hidden="true" className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <li key={i} className="animate-pulse overflow-hidden rounded-2xl border border-[#e3e9f0] bg-white">
            <div className="aspect-[4/3] bg-[#eef3f9]" />
            <div className="space-y-2.5 p-5">
              <div className="h-3 w-1/4 rounded bg-[#eef3f9]" />
              <div className="h-4 w-2/3 rounded bg-[#eef3f9]" />
              <div className="h-3 w-full rounded bg-[#eef3f9]" />
              <div className="h-9 w-full rounded-full bg-[#eef3f9]" />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="rounded-2xl border border-red-200 bg-red-50/80 p-6 text-red-950">
      <h2 className="text-lg font-bold">Something went wrong</h2>
      <p className="mt-1 text-sm text-red-800">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 rounded-full bg-[#0072bc] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#0072bc] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#12233a]"
      >
        Try again
      </button>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-[#D8D2C7] bg-white p-10 text-center">
      <h2 className="text-lg font-bold text-[#12233a]">{title}</h2>
      <p className="mt-1 text-sm text-[#5b6b80]">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
