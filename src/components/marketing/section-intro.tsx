import { cn } from "@/lib/cn";

export function SectionIntro({
  eyebrow,
  title,
  description,
  className,
}: {
  eyebrow: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("reveal max-w-2xl", className)}>
      <p className="text-sm font-medium text-brand-700">{eyebrow}</p>
      <h2 className="mt-3 font-display text-3xl font-semibold leading-[1.1] tracking-[-0.03em] text-ink sm:text-[2.5rem]">
        {title}
      </h2>
      {description && <p className="mt-4 text-[17px] leading-relaxed text-stone-600">{description}</p>}
    </div>
  );
}
