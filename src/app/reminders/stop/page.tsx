import { AuthCard } from "@/components/auth/auth-card";
import { Button } from "@/components/ui/button";
import { prisma } from "@/lib/prisma";
import { isValidStopToken } from "@/lib/setup-reminders";

export const metadata = { title: "Stop setup reminders", robots: { index: false } };

/** Linked from the footer of setup-reminder emails. Asks before acting; see the unsubscribe route for why. */
export default async function StopRemindersPage({
  searchParams,
}: {
  searchParams: Promise<{ store?: string; token?: string; done?: string }>;
}) {
  const { store: storeId = "", token = "", done } = await searchParams;
  const store =
    storeId && isValidStopToken(storeId, token)
      ? await prisma.store.findUnique({ where: { id: storeId }, select: { name: true, setupRemindersOff: true } })
      : null;

  if (!store) {
    return (
      <AuthCard title="This link isn't valid" description="It may have been copied incompletely. Use the link at the bottom of the reminder email.">
        <Button href="/" variant="secondary" className="w-full">
          Go to StoreHike
        </Button>
      </AuthCard>
    );
  }

  if (done || store.setupRemindersOff) {
    return (
      <AuthCard title="Reminders stopped" description={`You won't get any more setup reminders for ${store.name}. Your store and account are unchanged.`}>
        <Button href="/dashboard" className="w-full">
          Go to your dashboard
        </Button>
      </AuthCard>
    );
  }

  const query = new URLSearchParams({ store: storeId, token }).toString();
  return (
    <AuthCard title="Stop setup reminders?" description={`We'll stop emailing you about finishing ${store.name}. Order and account emails aren't affected.`}>
      <form method="post" action={`/api/reminders/unsubscribe?${query}`}>
        <Button type="submit" className="w-full">
          Stop reminders
        </Button>
      </form>
    </AuthCard>
  );
}
