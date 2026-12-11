import { Logo } from "@/components/marketing/logo";

const MAX_WIDTH = { sm: "max-w-sm", md: "max-w-md" } as const;

export function AuthCard({
  title,
  description,
  size = "sm",
  children,
}: {
  title: string;
  description?: string;
  size?: keyof typeof MAX_WIDTH;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-paper px-4 py-12">
      <div className={`w-full ${MAX_WIDTH[size]} animate-fade-in`}>
        <div className="mb-8 flex justify-center">
          <Logo />
        </div>
        <div className="space-y-6 rounded-2xl bg-white p-6 shadow-card ring-1 ring-line sm:p-8">
          <div>
            <h1 className="font-display text-2xl font-semibold tracking-[-0.02em] text-ink">{title}</h1>
            {description && <p className="mt-1.5 text-sm text-stone-600">{description}</p>}
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
