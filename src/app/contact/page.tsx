import type { Metadata } from "next";
import { StaticPageLayout } from "@/components/marketing/static-page-layout";
import { ContactForm } from "@/components/marketing/contact-form";
import { CopyEmail } from "@/components/marketing/copy-email";

export const metadata: Metadata = { title: "Contact" };

export default function ContactPage() {
  return (
    <StaticPageLayout title="Contact us">
      <p>Have a question, found a bug, or need help with your store? Send us a message and we&apos;ll reply by email.</p>
      <ContactForm />
      <h2>Prefer email?</h2>
      <p>
        <CopyEmail />
      </p>
      <h2>Already have a store?</h2>
      <p>
        For order or payment issues on a specific store, log in to your <a href="/login">dashboard</a> first.
        Most account details help us resolve things faster.
      </p>
    </StaticPageLayout>
  );
}
