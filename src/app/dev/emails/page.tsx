import Link from "next/link";
import { notFound } from "next/navigation";
import { emailPreviews } from "@/lib/email-previews";
import { cn } from "@/lib/cn";

export const metadata = { title: "Email previews", robots: { index: false } };

// Development only: every template rendered with sample data, at desktop and phone widths.
export default async function EmailPreviewsPage({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();

  const { id } = await searchParams;
  const selected = emailPreviews.find((p) => p.id === id) ?? emailPreviews[0];
  const email = selected.render();
  const groups = [...new Set(emailPreviews.map((p) => p.group))];
  const src = `/dev/emails/${selected.id}`;

  return (
    <div className="flex min-h-screen bg-stone-100 text-sm">
      <nav className="w-64 shrink-0 border-r border-stone-200 bg-white p-4">
        <h1 className="mb-4 font-semibold text-stone-900">Email previews</h1>
        {groups.map((group) => (
          <div key={group} className="mb-4">
            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-stone-500">{group}</p>
            {emailPreviews
              .filter((p) => p.group === group)
              .map((p) => (
                <Link
                  key={p.id}
                  href={`/dev/emails?id=${p.id}`}
                  className={cn(
                    "block rounded-md px-2 py-1.5 text-stone-700 hover:bg-stone-100",
                    p.id === selected.id && "bg-brand-50 font-medium text-brand-700"
                  )}
                >
                  {p.label}
                </Link>
              ))}
          </div>
        ))}
      </nav>

      <main className="flex-1 overflow-x-auto p-6">
        <div className="mb-4">
          <p className="text-stone-500">Subject</p>
          <p className="font-medium text-stone-900">{email.subject}</p>
          <p className="mt-2 space-x-4">
            <a href={src} target="_blank" className="text-brand-700 underline">
              Open HTML
            </a>
            <a href={`${src}?format=text`} target="_blank" className="text-brand-700 underline">
              Plain-text version
            </a>
          </p>
        </div>
        <div className="flex items-start gap-6">
          <figure>
            <figcaption className="mb-2 text-stone-500">Desktop (680px)</figcaption>
            <iframe src={src} title="Desktop preview" className="h-[1400px] w-[680px] rounded-lg border border-stone-200 bg-white" />
          </figure>
          <figure>
            <figcaption className="mb-2 text-stone-500">Phone (375px)</figcaption>
            <iframe src={src} title="Phone preview" className="h-[1400px] w-[375px] rounded-lg border border-stone-200 bg-white" />
          </figure>
        </div>
      </main>
    </div>
  );
}
