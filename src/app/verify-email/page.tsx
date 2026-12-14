import { AuthCard } from "@/components/auth/auth-card";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Verify your email", robots: { index: false } };

const MESSAGES = {
  verified: {
    title: "Email verified",
    description: "Thanks for confirming your email address. You can now publish your store.",
  },
  expired: {
    title: "This link has expired",
    description: "Verification links last 24 hours. Sign in and use the Resend button on your dashboard to get a new one.",
  },
  invalid: {
    title: "This link isn't valid",
    description: "It may have been replaced by a newer email. Sign in and use the Resend button on your dashboard to get a new one.",
  },
};

export default async function VerifyEmailPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  const message = MESSAGES[status as keyof typeof MESSAGES] ?? MESSAGES.invalid;

  return (
    <AuthCard title={message.title} description={message.description}>
      <Button href="/dashboard" className="w-full">
        Go to your dashboard
      </Button>
    </AuthCard>
  );
}
