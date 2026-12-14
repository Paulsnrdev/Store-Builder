import { emailPreviews } from "@/lib/email-previews";

// Raw HTML (or ?format=text) for one preview, loaded into the iframes on /dev/emails.
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (process.env.NODE_ENV === "production") return new Response("Not found", { status: 404 });

  const { id } = await params;
  const preview = emailPreviews.find((p) => p.id === id);
  if (!preview) return new Response("Email preview not found.", { status: 404 });

  const email = preview.render();
  const asText = new URL(req.url).searchParams.get("format") === "text";
  return new Response(asText ? email.text : email.html, {
    headers: { "Content-Type": `${asText ? "text/plain" : "text/html"}; charset=utf-8` },
  });
}
