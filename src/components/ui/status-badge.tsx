import { cn } from "@/lib/cn";

export function StatusBadge({ tone, children }: { tone: string; children: React.ReactNode }) {
  return (
    <span className={cn("inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium", tone)}>
      {children}
    </span>
  );
}
