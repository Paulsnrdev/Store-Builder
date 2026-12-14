"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Layers, LogOut, Menu, Store, X, type LucideIcon } from "lucide-react";
import { adminLogout } from "@/lib/actions/admin-auth";
import { cn } from "@/lib/cn";

const links: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/dist", label: "Overview", icon: LayoutDashboard },
  { href: "/dist/businesses", label: "Businesses", icon: Store },
  { href: "/dist/plans", label: "Plans", icon: Layers },
];

function Brand() {
  return (
    <div className="flex items-center gap-2.5">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500 font-display text-lg font-semibold text-white shadow-glow">
        S
      </span>
      <div className="leading-tight">
        <p className="font-display text-[15px] font-semibold tracking-tight text-white">StoreHike</p>
        <span className="mt-0.5 inline-flex rounded-full bg-saffron/15 px-2 py-px text-[10px] font-semibold uppercase tracking-[0.12em] text-saffron">
          Admin
        </span>
      </div>
    </div>
  );
}

function NavLinks({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  return (
    <nav aria-label="Admin">
      <ul className="space-y-1">
        {links.map((link) => {
          const active = link.href === "/dist" ? pathname === link.href : pathname.startsWith(link.href);
          const Icon = link.icon;
          return (
            <li key={link.href}>
              <Link
                href={link.href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors",
                  active ? "bg-brand-600 font-medium text-white shadow-glow" : "text-stone-300 hover:bg-white/5 hover:text-white"
                )}
              >
                <Icon className={cn("h-[18px] w-[18px]", active ? "text-white" : "text-stone-400")} aria-hidden />
                {link.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function SignOut() {
  return (
    <form action={adminLogout}>
      <button
        type="submit"
        className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-stone-400 transition-colors hover:bg-white/5 hover:text-white"
      >
        <LogOut className="h-[18px] w-[18px]" aria-hidden />
        Sign out
      </button>
    </form>
  );
}

export function AdminSidebar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <aside className="hidden w-64 shrink-0 flex-col bg-ink md:sticky md:top-0 md:flex md:h-screen">
        <div className="border-b border-white/10 p-5">
          <Brand />
        </div>
        <div className="flex-1 overflow-y-auto p-3">
          <NavLinks pathname={pathname} />
        </div>
        <div className="border-t border-white/10 p-3">
          <SignOut />
        </div>
      </aside>

      <div className="sticky top-0 z-20 flex items-center justify-between bg-ink px-4 py-3 md:hidden">
        <Brand />
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open menu"
          aria-expanded={open}
          aria-controls="admin-drawer"
          className="flex h-10 w-10 items-center justify-center rounded-lg text-white hover:bg-white/10"
        >
          <Menu className="h-5 w-5" />
        </button>
      </div>

      <div
        className={cn("fixed inset-0 z-30 md:hidden", open ? "pointer-events-auto" : "pointer-events-none")}
        aria-hidden={!open}
        inert={!open}
      >
        <div
          onClick={() => setOpen(false)}
          className={cn("absolute inset-0 bg-ink/50 transition-opacity duration-300", open ? "opacity-100" : "opacity-0")}
        />
        <div
          id="admin-drawer"
          className={cn(
            "absolute inset-y-0 left-0 flex w-72 max-w-[85%] flex-col bg-ink transition-transform duration-300 ease-out",
            open ? "translate-x-0 shadow-float" : "-translate-x-full"
          )}
        >
          <div className="flex items-center justify-between border-b border-white/10 p-5">
            <Brand />
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close menu"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-white hover:bg-white/10"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-3">
            <NavLinks pathname={pathname} onNavigate={() => setOpen(false)} />
          </div>
          <div className="border-t border-white/10 p-3">
            <SignOut />
          </div>
        </div>
      </div>
    </>
  );
}
