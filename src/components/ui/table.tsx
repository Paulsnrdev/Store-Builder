import { cn } from "@/lib/cn";

export function TableShell({ className, children, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("overflow-hidden rounded-xl border border-line bg-white shadow-card", className)} {...rest}>
      <div className="overflow-x-auto">{children}</div>
    </div>
  );
}

export function TableHead({ children }: { children: React.ReactNode }) {
  return (
    <thead className="border-b border-line bg-stone-50/70 text-left text-xs font-medium text-stone-500">{children}</thead>
  );
}

export function TableBody({ children }: { children: React.ReactNode }) {
  return <tbody className="divide-y divide-stone-100 [&>tr]:transition-colors [&>tr:hover]:bg-stone-50/80">{children}</tbody>;
}

export function TableEmpty({ colSpan, children }: { colSpan: number; children: React.ReactNode }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-4 py-12 text-center text-sm text-stone-500">
        {children}
      </td>
    </tr>
  );
}
