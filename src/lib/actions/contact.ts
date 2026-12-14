"use server";

import { z } from "zod";
import { sendEmail, supportInbox } from "@/lib/email";
import { contactAcknowledgementEmail, supportContactEmail } from "@/lib/email-templates";
import { SUPPORT_EMAIL } from "@/lib/email-layout";
import { checkRateLimit, clientIp } from "@/lib/rate-limit";

export type ContactState = {
  sent?: boolean;
  error?: string;
  // Echoed back on error so the form keeps what the visitor typed.
  values?: { name: string; email: string; message: string };
};

const contactSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name.").max(100, "Name is too long."),
  email: z.string().trim().email("Please enter a valid email address."),
  message: z
    .string()
    .trim()
    .min(10, "Please add a little more detail to your message.")
    .max(5000, "Message is too long (5,000 characters max)."),
});

const FALLBACK = "Your message couldn't be sent right now. Please email support@storehike.site instead.";

export async function sendContactMessage(_prev: ContactState, formData: FormData): Promise<ContactState> {
  const values = {
    name: String(formData.get("name") ?? ""),
    email: String(formData.get("email") ?? ""),
    message: String(formData.get("message") ?? ""),
  };

  // Hidden field that people never see but form-filling bots do. Pretend it worked.
  if (formData.get("website")) return { sent: true };

  const parsed = contactSchema.safeParse(values);
  if (!parsed.success) return { error: parsed.error.issues[0].message, values };

  if (!(await checkRateLimit("contact", await clientIp()))) {
    return { error: "Too many messages from your connection. Please try again in an hour.", values };
  }

  // Straight to the team inbox, not support@: the inbound webhook drops mail sent from
  // our own address (its loop guard), so a message routed through support@ would vanish.
  const to = supportInbox();
  if (to.length === 0) {
    console.error("Contact form: SUPPORT_FORWARD_TO is not set.");
    return { error: FALLBACK, values };
  }

  const sent = await sendEmail({ to, replyTo: parsed.data.email, ...supportContactEmail(parsed.data) });
  if (!sent) return { error: FALLBACK, values };

  // Best effort: the team already has the message, so a failed receipt isn't an error.
  await sendEmail({ to: parsed.data.email, replyTo: SUPPORT_EMAIL, ...contactAcknowledgementEmail() });

  return { sent: true };
}
