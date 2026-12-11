import Link from "next/link";
import { cn } from "@/lib/cn";

type ButtonVariant = "primary" | "secondary" | "danger" | "ghost" | "inverse";
type ButtonSize = "md" | "sm" | "lg";

const VARIANT_CLASS: Record<ButtonVariant, string> = {
  primary:
    "bg-brand-600 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_1px_2px_rgba(13,31,23,0.18)] hover:bg-brand-700 focus-visible:ring-2 focus-visible:ring-brand-600/40 focus-visible:ring-offset-2",
  secondary:
    "border border-stone-300 bg-white text-stone-800 hover:border-stone-400 hover:bg-stone-50 focus-visible:ring-2 focus-visible:ring-stone-400/40",
  danger: "border border-stone-300 text-red-600 hover:bg-red-50 focus-visible:ring-2 focus-visible:ring-red-500/30",
  ghost: "text-stone-500 hover:underline",
  // For dark backgrounds.
  inverse: "bg-white text-ink hover:bg-brand-50 focus-visible:ring-2 focus-visible:ring-white/50 focus-visible:ring-offset-2 focus-visible:ring-offset-ink",
};

const BOXED_SIZE: Record<ButtonSize, string> = {
  sm: "rounded-lg px-3 py-1.5 text-sm font-medium",
  md: "rounded-lg px-4 py-2 text-sm font-medium",
  lg: "rounded-lg px-5 py-2.5 text-[15px] font-medium",
};

const BASE =
  "inline-flex items-center justify-center gap-2 transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.98] focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50";

type CommonProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  children?: React.ReactNode;
};

type ButtonAsButton = CommonProps & { href?: undefined } & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "className">;
type ButtonAsLink = CommonProps & { href: string } & Omit<React.ComponentProps<typeof Link>, "className" | "href">;

export function Button({ variant = "primary", size = "md", className, ...props }: ButtonAsButton | ButtonAsLink) {
  const sizeClass = variant === "ghost" ? "text-sm font-medium" : BOXED_SIZE[size];
  const classes = cn(BASE, VARIANT_CLASS[variant], sizeClass, className);

  if (props.href !== undefined) {
    const { href, children, ...linkProps } = props as ButtonAsLink;
    return (
      <Link href={href} className={classes} {...linkProps}>
        {children}
      </Link>
    );
  }

  const { children, ...buttonProps } = props as ButtonAsButton;
  return (
    <button className={classes} {...buttonProps}>
      {children}
    </button>
  );
}
