import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center bg-paper px-5 py-24 text-center">
      <p className="font-mono text-sm text-brand-700">404</p>
      <h1 className="mt-3 font-display text-3xl font-semibold tracking-[-0.03em] text-ink">Page not found</h1>
      <p className="mt-2 max-w-sm text-stone-600">The page you&apos;re looking for doesn&apos;t exist or has moved.</p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Button href="/">Go home</Button>
        <Button href="/marketplace" variant="secondary">
          Browse the marketplace
        </Button>
      </div>
    </div>
  );
}
