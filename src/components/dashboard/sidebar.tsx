"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  LayoutDashboard,
  BarChart3,
  Package,
  FolderTree,
  ShoppingBag,
  Users,
  Truck,
  Percent,
  UserPlus,
  CreditCard,
  Wallet,
  Settings,
  LogOut,
  Menu,
  X,
  ArrowUpRight,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/cn";

type NavLink = { href: string; label: string; icon: LucideIcon; ownerOnly: boolean };

const NAV_GROUPS: { label?: string; links: NavLink[] }[] = [
  {
    links: [
      { href: "/dashboard", label: "Overview", icon: LayoutDashboard, ownerOnly: false },
      { href: "/dashboard/orders", label: "Orders", icon: ShoppingBag, ownerOnly: false },
      { href: "/dashboard/products", label: "Products", icon: Package, ownerOnly: false },
      { href: "/dashboard/categories", label: "Categories", icon: FolderTree, ownerOnly: false },
      { href: "/dashboard/customers", label: "Customers", icon: Users, ownerOnly: false },
      { href: "/dashboard/analytics", label: "Analytics", icon: BarChart3, ownerOnly: false },
    ],
  },
  {
    label: "Selling",
    links: [
      { href: "/dashboard/shipping", label: "Shipping", icon: Truck, ownerOnly: false },
      { href: "/dashboard/discounts", label: "Discounts", icon: Percent, ownerOnly: false },
    ],
  },
  {
    label: "Account",
    links: [
      { href: "/dashboard/balance", label: "Balance", icon: Wallet, ownerOnly: true },
      { href: "/dashboard/team", label: "Team", icon: UserPlus, ownerOnly: true },
      { href: "/dashboard/billing", label: "Billing", icon: CreditCard, ownerOnly: true },
      { href: "/dashboard/settings", label: "Settings", icon: Settings, ownerOnly: false },
    ],
  },
];

type SidebarProps = {
  storeName: string;
  storeSlug: string;
  logoUrl: string | null;
  isPublished: boolean;
  planName: string;
  isOwner: boolean;
};

function NavLinks({ pathname, isOwner, onNavigate }: { pathname: string; isOwner: boolean; onNavigate?: () => void }) {
  return (
    <nav aria-label="Dashboard" className="space-y-5">
      {NAV_GROUPS.map((group, i) => {
        const links = group.links.filter((link) => isOwner || !link.ownerOnly);
        if (!links.length) return null;
        return (
          <div key={group.label ?? i}>
            {group.label && (
              <p className="mb-1.5 px-3 text-[11px] font-medium uppercase tracking-[0.1em] text-stone-400">{group.label}</p>
            )}
            <ul className="space-y-0.5">
              {links.map((link) => {
                const active = link.href === "/dashboard" ? pathname === link.href : pathname.startsWith(link.href);
                const Icon = link.icon;
                return (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors",
                        active
                          ? "bg-white font-medium text-ink shadow-card ring-1 ring-line"
                          : "text-stone-600 hover:bg-stone-100 hover:text-ink"
                      )}
                    >
                      <Icon className={cn("h-4 w-4", active ? "text-brand-700" : "text-stone-400")} />
                      {link.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}

function PlanBadge({ planName, isOwner }: { planName: string; isOwner: boolean }) {
  const className =
    "inline-flex items-center rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-medium text-brand-800 ring-1 ring-inset ring-brand-600/15";
  if (!isOwner) return <span className={className}>{planName} plan</span>;
  return (
    <Link href="/dashboard/billing" className={cn(className, "transition-colors hover:bg-brand-100")}>
      {planName} plan
    </Link>
  );
}

function StoreAvatar({ storeName, logoUrl }: { storeName: string; logoUrl: string | null }) {
  if (logoUrl) {
    return (
      <span className="relative h-9 w-9 shrink-0 overflow-hidden rounded-lg bg-stone-100 ring-1 ring-line">
        <Image src={logoUrl} alt="" fill sizes="36px" className="object-cover" />
      </span>
    );
  }
  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-600 font-display text-base font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]">
      {storeName.charAt(0).toUpperCase()}
    </span>
  );
}

function StoreHeader({ storeName, storeSlug, logoUrl, isPublished, planName, isOwner }: SidebarProps) {
  return (
    <div className="px-1">
      <div className="flex items-center gap-3">
        <StoreAvatar storeName={storeName} logoUrl={logoUrl} />
        <div className="min-w-0">
          <p className="truncate font-display text-[15px] font-semibold tracking-tight text-ink">{storeName}</p>
          <div className="mt-0.5">
            <PlanBadge planName={planName} isOwner={isOwner} />
          </div>
        </div>
      </div>
      {isPublished && (
        <a
          href={`/shop/${storeSlug}`}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 flex items-center justify-between rounded-lg bg-white px-3 py-2 text-xs text-stone-600 ring-1 ring-line transition-colors hover:text-ink hover:ring-stone-300"
        >
          <span className="truncate">/shop/{storeSlug}</span>
          <span className="flex shrink-0 items-center gap-0.5 font-medium text-brand-700">
            View store <ArrowUpRight className="h-3.5 w-3.5" />
          </span>
        </a>
      )}
    </div>
  );
}

function SignOutButton({ onClick }: { onClick?: () => void }) {
  return (
    <button
      type="button"
      onClick={() => {
        onClick?.();
        signOut({ callbackUrl: "/login" });
      }}
      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-stone-600 transition-colors hover:bg-stone-100 hover:text-ink"
    >
      <LogOut className="h-4 w-4 text-stone-400" />
      Sign out
    </button>
  );
}

export function Sidebar(props: SidebarProps) {
  const { storeName, planName, isOwner } = props;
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
      {/* Desktop/tablet sidebar — sticky so navigation stays reachable on long pages. */}
      <aside className="hidden w-64 shrink-0 border-r border-line bg-paper sm:sticky sm:top-0 sm:flex sm:h-screen sm:flex-col sm:self-start print:hidden">
        <div className="border-b border-line p-4">
          <StoreHeader {...props} />
        </div>
        <div className="flex-1 overflow-y-auto p-3">
          <NavLinks pathname={pathname} isOwner={isOwner} />
        </div>
        <div className="border-t border-line p-3">
          <SignOutButton />
        </div>
      </aside>

      {/* Mobile top bar */}
      <div className="sticky top-0 z-20 flex items-center gap-3 border-b border-line bg-paper/90 px-4 py-2.5 backdrop-blur-md sm:hidden print:hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open menu"
          aria-expanded={open}
          aria-controls="dashboard-drawer"
          className="-ml-2 flex h-10 w-10 items-center justify-center rounded-md text-ink hover:bg-stone-100"
        >
          <Menu className="h-5 w-5" />
        </button>
        <span className="min-w-0 flex-1 truncate font-display text-base font-semibold tracking-tight text-ink">{storeName}</span>
        <PlanBadge planName={planName} isOwner={isOwner} />
      </div>

      {/* Mobile off-canvas drawer */}
      <div
        className={cn("fixed inset-0 z-30 sm:hidden print:hidden", open ? "pointer-events-auto" : "pointer-events-none")}
        aria-hidden={!open}
        inert={!open}
      >
        <div
          onClick={() => setOpen(false)}
          className={cn("absolute inset-0 bg-ink/40 transition-opacity duration-300", open ? "opacity-100" : "opacity-0")}
        />
        <div
          id="dashboard-drawer"
          className={cn(
            "absolute inset-y-0 left-0 flex w-72 max-w-[85%] flex-col bg-paper transition-transform duration-300 ease-out",
            // Shadow only while open, otherwise it bleeds in from offscreen.
            open ? "translate-x-0 shadow-float" : "-translate-x-full"
          )}
        >
          <div className="flex items-start justify-between gap-2 border-b border-line p-4">
            <div className="min-w-0 flex-1">
              <StoreHeader {...props} />
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close menu"
              className="-mr-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-ink hover:bg-stone-100"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-3">
            <NavLinks pathname={pathname} isOwner={isOwner} onNavigate={() => setOpen(false)} />
          </div>
          <div className="border-t border-line p-3">
            <SignOutButton onClick={() => setOpen(false)} />
          </div>
        </div>
      </div>
    </>
  );
}
