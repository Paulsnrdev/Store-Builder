// The building blocks every StoreHike email is assembled from.
//
// Each block returns its HTML and its plain-text form together, so the text
// fallback can never drift from the HTML or be forgotten for a new template.
//
// Email clients are not browsers: Outlook renders with Word, Gmail strips most
// <style> rules on some accounts, and nobody runs JavaScript. So layout is
// tables, every style that matters is inline, and the <style> block only
// carries mobile refinements that are safe to lose.

export const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
export const SUPPORT_EMAIL = "support@storehike.site";

// Matches the website (src/app/globals.css): ink, paper and the brand-600 green.
export const color = {
  ink: "#0d1f17",
  text: "#3a4741",
  muted: "#6b766f",
  line: "#e7e5dc",
  paper: "#f7f6f1",
  soft: "#fafaf7",
  white: "#ffffff",
  brand: "#11784e",
  brandSoft: "#eef8f2",
};

export const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

export type Part = { html: string; text: string };

export type Email = { subject: string; html: string; text: string };

// Every value that goes into an email's HTML is plain text from customers,
// sellers or our own code, so it is escaped where it's interpolated. Without
// this, a customer named "<a href=...>" at checkout would put a working link
// in the seller's inbox. Subjects and the text version are plain text and need
// no escaping.
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
const esc = escapeHtml;

/**
 * Builds a Part from a template literal. Interpolated strings are escaped;
 * interpolated Parts (like strong()) are trusted. This keeps escaping the
 * default instead of something each template has to remember.
 */
export function inline(strings: TemplateStringsArray, ...values: (string | number | Part)[]): Part {
  let html = strings[0];
  let text = strings[0];
  values.forEach((value, i) => {
    if (typeof value === "object") {
      html += value.html;
      text += value.text;
    } else {
      html += esc(String(value));
      text += String(value);
    }
    html += strings[i + 1];
    text += strings[i + 1];
  });
  return { html, text };
}

function toPart(content: string | Part): Part {
  return typeof content === "string" ? { html: esc(content), text: content } : content;
}

export function strong(value: string): Part {
  return { html: `<strong style="color:${color.ink};font-weight:600;">${esc(value)}</strong>`, text: value };
}

// ---------------------------------------------------------------------------
// Colour helpers for store branding
// ---------------------------------------------------------------------------

/**
 * A store's accent colour comes from its saved theme (free JSON), and it lands
 * inside style attributes, so anything that isn't a plain hex colour is
 * replaced rather than trusted.
 */
export function safeColor(value: string | null | undefined, fallback = color.brand): string {
  return value && /^#[0-9a-f]{6}$/i.test(value) ? value : fallback;
}

/** White or ink text, whichever reads better on the given hex background (WCAG relative luminance). */
export function textOn(background: string): string {
  const channel = (hex: string) => {
    const c = parseInt(hex, 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  const hex = background.slice(1);
  const luminance = 0.2126 * channel(hex.slice(0, 2)) + 0.7152 * channel(hex.slice(2, 4)) + 0.0722 * channel(hex.slice(4, 6));
  // Contrast against white vs against ink (whose luminance + 0.05 is 0.0613); pick the larger.
  return 1.05 / (luminance + 0.05) >= (luminance + 0.05) / 0.0613 ? color.white : color.ink;
}

/** Cloudinary images are resized and cropped square on the fly; other URLs pass through untouched. */
function squareImage(url: string, size: number): string {
  return url.includes("res.cloudinary.com") && url.includes("/image/upload/")
    ? url.replace("/image/upload/", `/image/upload/c_fill,w_${size * 2},h_${size * 2},q_auto/`)
    : url;
}

// ---------------------------------------------------------------------------
// Content blocks
// ---------------------------------------------------------------------------

type Tone = "success" | "warning" | "danger" | "neutral";

const TONES: Record<Tone, { fg: string; bg: string }> = {
  success: { fg: "#0e6141", bg: "#e3f3ea" },
  warning: { fg: "#8a4b0b", bg: "#fcf0d9" },
  danger: { fg: "#a8261b", bg: "#fbe9e7" },
  neutral: { fg: "#4b5650", bg: "#efeee8" },
};

/** A small status label above the headline: "Payment confirmed", "Shipped". */
export function pill(label: string, tone: Tone = "neutral"): Part {
  const { fg, bg } = TONES[tone];
  return {
    html: `
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 16px;">
        <tr><td style="background:${bg};color:${fg};border-radius:999px;padding:4px 10px;font-family:${FONT};font-size:12px;line-height:16px;font-weight:600;">${esc(label)}</td></tr>
      </table>`,
    text: label.toUpperCase(),
  };
}

export function heading(content: string | Part): Part {
  const part = toPart(content);
  return {
    html: `<h1 class="sh-h1" style="margin:0 0 12px;font-family:${FONT};font-size:24px;line-height:32px;font-weight:600;letter-spacing:-0.01em;color:${color.ink};word-break:break-word;">${part.html}</h1>`,
    text: part.text,
  };
}

export function paragraph(content: string | Part, opts: { muted?: boolean } = {}): Part {
  const part = toPart(content);
  const style = opts.muted ? `font-size:13px;line-height:20px;color:${color.muted};` : `font-size:15px;line-height:24px;color:${color.text};`;
  return { html: `<p style="margin:0 0 16px;font-family:${FONT};${style}word-break:break-word;">${part.html}</p>`, text: part.text };
}

/** A small uppercase label that opens a section: "Items", "Delivery address". */
export function sectionLabel(label: string): Part {
  return {
    html: `<p style="margin:32px 0 12px;font-family:${FONT};font-size:12px;line-height:16px;font-weight:600;letter-spacing:0.06em;text-transform:uppercase;color:${color.muted};">${esc(label)}</p>`,
    text: `\n${label.toUpperCase()}`,
  };
}

/** The one primary action. A table cell carries the colour so Outlook still paints it. */
export function button(label: string, url: string, accent = color.brand): Part {
  return {
    html: `
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" class="sh-btn" style="margin:28px 0;">
        <tr>
          <td align="center" bgcolor="${accent}" style="background:${accent};border-radius:8px;">
            <a href="${esc(url)}" target="_blank" style="display:inline-block;padding:13px 24px;font-family:${FONT};font-size:15px;line-height:20px;font-weight:600;color:${textOn(accent)};text-decoration:none;border-radius:8px;">${esc(label)}</a>
          </td>
        </tr>
      </table>`,
    text: `${label}: ${url}`,
  };
}

/** For links that must work (password reset, invites) even when a client mangles the button. */
export function linkFallback(url: string): Part {
  return {
    html: `<p style="margin:0 0 16px;font-family:${FONT};font-size:13px;line-height:20px;color:${color.muted};">If the button doesn't work, paste this link into your browser:<br><a href="${esc(url)}" target="_blank" style="color:${color.brand};word-break:break-all;">${esc(url)}</a></p>`,
    // The button's text form already prints the URL.
    text: "",
  };
}

export type Row = [label: string, value: string | Part];

function rowsHtml(rows: Row[], bordered: boolean): string {
  return rows
    .map(([label, value], i) => {
      const divider = bordered && i > 0 ? `border-top:1px solid ${color.line};` : "";
      const pad = bordered ? "12px 16px" : "4px 0";
      return `
        <tr>
          <td valign="top" style="${divider}padding:${pad};font-family:${FONT};font-size:14px;line-height:20px;color:${color.muted};">${esc(label)}</td>
          <td valign="top" align="right" style="${divider}padding:${pad};font-family:${FONT};font-size:14px;line-height:20px;color:${color.ink};font-weight:500;text-align:right;word-break:break-word;">${toPart(value).html}</td>
        </tr>`;
    })
    .join("");
}

function rowsText(rows: Row[]): string {
  return rows.map(([label, value]) => `${label}: ${toPart(value).text}`).join("\n");
}

/** Label/value pairs in an outlined box: order number, date, plan. */
export function details(rows: Row[]): Part {
  return {
    html: `
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 8px;border:1px solid ${color.line};border-radius:10px;border-collapse:separate;">
        ${rowsHtml(rows, true)}
      </table>`,
    text: rowsText(rows),
  };
}

/** A tinted box for the thing the reader must act on or notice: bank details, a tracking note, a security warning. */
export function callout(opts: { title?: string; body?: (string | Part)[]; rows?: Row[]; tone?: Tone }): Part {
  const { fg, bg } = opts.tone && opts.tone !== "neutral" ? TONES[opts.tone] : { fg: color.ink, bg: color.soft };
  const border = opts.tone && opts.tone !== "neutral" ? bg : color.line;
  const title = opts.title
    ? `<p style="margin:0 0 8px;font-family:${FONT};font-size:14px;line-height:20px;font-weight:600;color:${fg};">${esc(opts.title)}</p>`
    : "";
  const body = (opts.body ?? [])
    .map((content) => `<p style="margin:0 0 6px;font-family:${FONT};font-size:14px;line-height:22px;color:${color.text};word-break:break-word;">${toPart(content).html}</p>`)
    .join("");
  const rows = opts.rows ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 2px;">${rowsHtml(opts.rows, false)}</table>` : "";
  return {
    html: `
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 16px;">
        <tr><td style="background:${bg};border:1px solid ${border};border-radius:10px;padding:16px 20px;">${title}${rows}${body}</td></tr>
      </table>`,
    text: [opts.title, opts.rows && rowsText(opts.rows), ...(opts.body ?? []).map((c) => toPart(c).text)].filter(Boolean).join("\n"),
  };
}

/** The big number on a seller's new-order email. */
export function amountHighlight(label: string, amount: string, caption: string): Part {
  return {
    html: `
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:20px 0 16px;">
        <tr><td style="background:${color.brandSoft};border-radius:12px;padding:24px;">
          <p style="margin:0;font-family:${FONT};font-size:13px;line-height:18px;font-weight:600;color:${color.brand};">${esc(label)}</p>
          <p style="margin:6px 0 4px;font-family:${FONT};font-size:34px;line-height:42px;font-weight:700;letter-spacing:-0.02em;color:${color.ink};">${esc(amount)}</p>
          <p style="margin:0;font-family:${FONT};font-size:14px;line-height:20px;color:${color.text};word-break:break-word;">${esc(caption)}</p>
        </td></tr>
      </table>`,
    text: `${label}: ${amount}\n${caption}`,
  };
}

type LineItem = {
  productName: string;
  variantName: string | null;
  quantity: number;
  unitPrice: string;
  total: string;
  imageUrl: string | null;
};

const THUMB = 56;

function thumbnail(item: LineItem): string {
  if (item.imageUrl) {
    return `<img src="${esc(squareImage(item.imageUrl, THUMB))}" width="${THUMB}" height="${THUMB}" alt="" style="display:block;width:${THUMB}px;height:${THUMB}px;border-radius:8px;border:1px solid ${color.line};">`;
  }
  // No photo: a quiet tile with the product's initial keeps the row aligned.
  const initial = item.productName.trim().charAt(0).toUpperCase() || "•";
  return `
    <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
      <td width="${THUMB}" height="${THUMB}" align="center" valign="middle" bgcolor="${color.paper}" style="width:${THUMB}px;height:${THUMB}px;border-radius:8px;border:1px solid ${color.line};font-family:${FONT};font-size:18px;font-weight:600;color:${color.muted};">${esc(initial)}</td>
    </tr></table>`;
}

/** Products with photo, variant and quantity × unit price; the line total sits on the right. */
export function lineItems(items: LineItem[]): Part {
  const rows = items
    .map(
      (item, i) => `
        <tr>
          <td width="${THUMB}" valign="top" style="padding:${i === 0 ? 4 : 14}px 14px 14px 0;${i > 0 ? `border-top:1px solid ${color.line};` : ""}">${thumbnail(item)}</td>
          <td valign="top" style="padding:${i === 0 ? 4 : 14}px 0 14px;${i > 0 ? `border-top:1px solid ${color.line};` : ""}font-family:${FONT};word-break:break-word;">
            <p style="margin:0;font-size:15px;line-height:22px;font-weight:600;color:${color.ink};">${esc(item.productName)}</p>
            ${item.variantName ? `<p style="margin:2px 0 0;font-size:13px;line-height:18px;color:${color.muted};">${esc(item.variantName)}</p>` : ""}
            <p style="margin:4px 0 0;font-size:13px;line-height:18px;color:${color.muted};">Qty ${item.quantity} × ${esc(item.unitPrice)}</p>
          </td>
          <td valign="top" align="right" style="padding:${i === 0 ? 4 : 14}px 0 14px 12px;${i > 0 ? `border-top:1px solid ${color.line};` : ""}font-family:${FONT};font-size:15px;line-height:22px;font-weight:600;color:${color.ink};white-space:nowrap;">${esc(item.total)}</td>
        </tr>`
    )
    .join("");
  return {
    html: `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0;">${rows}</table>`,
    text: items
      .map((item) => `- ${item.quantity} × ${item.productName}${item.variantName ? ` (${item.variantName})` : ""}: ${item.total}`)
      .join("\n"),
  };
}

/** Subtotal, delivery, discount, then the bold total. */
export function totals(rows: Row[], total: Row): Part {
  const lines = rows
    .map(
      ([label, value]) => `
        <tr>
          <td style="padding:3px 0;font-family:${FONT};font-size:14px;line-height:20px;color:${color.muted};">${esc(label)}</td>
          <td align="right" style="padding:3px 0;font-family:${FONT};font-size:14px;line-height:20px;color:${color.text};white-space:nowrap;">${toPart(value).html}</td>
        </tr>`
    )
    .join("");
  return {
    html: `
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 0;border-top:1px solid ${color.line};">
        <tr><td colspan="2" style="height:10px;font-size:0;line-height:0;">&nbsp;</td></tr>
        ${lines}
        <tr>
          <td style="padding:12px 0 0;font-family:${FONT};font-size:16px;line-height:22px;font-weight:600;color:${color.ink};">${esc(total[0])}</td>
          <td align="right" style="padding:12px 0 0;font-family:${FONT};font-size:18px;line-height:22px;font-weight:700;color:${color.ink};white-space:nowrap;">${toPart(total[1]).html}</td>
        </tr>
      </table>`,
    text: `${rowsText(rows)}\n${total[0]}: ${toPart(total[1]).text}`,
  };
}

/** Confirmed → Processing → Shipped → Delivered, filled up to the current step. */
export function progress(steps: string[], current: number, accent = color.brand): Part {
  const cells = steps
    .map((step, i) => {
      const done = i <= current;
      return `
        <td valign="top" style="padding:0 ${i === steps.length - 1 ? 0 : 4}px 0 0;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
            <td height="4" bgcolor="${done ? accent : color.line}" style="height:4px;background:${done ? accent : color.line};border-radius:2px;font-size:0;line-height:0;">&nbsp;</td>
          </tr></table>
          <p style="margin:8px 0 0;font-family:${FONT};font-size:12px;line-height:16px;color:${i === current ? color.ink : color.muted};font-weight:${i === current ? 600 : 400};">${esc(step)}</p>
        </td>`;
    })
    .join("");
  return {
    html: `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:20px 0 24px;table-layout:fixed;"><tr>${cells}</tr></table>`,
    text: `Progress: ${steps.map((step, i) => (i === current ? `[${step}]` : step)).join(" > ")}`,
  };
}

/** Numbered next steps. Steps marked done show a tick and lose their link (welcome and setup-reminder emails). */
export function steps(items: { title: string; body: string; url: string; done?: boolean }[]): Part {
  const rows = items
    .map((item, i) => {
      const marker = item.done
        ? `<td width="28" height="28" align="center" valign="middle" bgcolor="${color.brand}" style="width:28px;height:28px;border-radius:999px;font-family:${FONT};font-size:14px;font-weight:700;color:${color.white};">&#10003;</td>`
        : `<td width="28" height="28" align="center" valign="middle" bgcolor="${color.brandSoft}" style="width:28px;height:28px;border-radius:999px;font-family:${FONT};font-size:13px;font-weight:600;color:${color.brand};">${i + 1}</td>`;
      const title = item.done
        ? `<p style="margin:0;font-size:15px;line-height:22px;font-weight:600;color:${color.muted};">${esc(item.title)}</p>`
        : `<a href="${esc(item.url)}" target="_blank" style="font-size:15px;line-height:22px;font-weight:600;color:${color.ink};text-decoration:none;">${esc(item.title)}</a>`;
      return `
        <tr>
          <td width="28" valign="top" style="padding:0 14px 18px 0;">
            <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>${marker}</tr></table>
          </td>
          <td valign="top" style="padding:3px 0 18px;font-family:${FONT};">
            ${title}
            <p style="margin:2px 0 0;font-size:14px;line-height:21px;color:${color.muted};">${esc(item.done ? "Done" : item.body)}</p>
          </td>
        </tr>`;
    })
    .join("");
  return {
    html: `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 0;">${rows}</table>`,
    text: items
      .map((item, i) => (item.done ? `${i + 1}. ${item.title}: done` : `${i + 1}. ${item.title}: ${item.body}\n   ${item.url}`))
      .join("\n"),
  };
}

/** Short multi-line text such as an address. */
export function lines(values: string[]): Part {
  return {
    html: `<p style="margin:0 0 4px;font-family:${FONT};font-size:15px;line-height:24px;color:${color.text};word-break:break-word;">${values.map(esc).join("<br>")}</p>`,
    text: values.join("\n"),
  };
}

/** Someone else's free text, quoted as-is: a customer's note, a contact-form message. */
export function quote(value: string): Part {
  return {
    html: `<p style="margin:0 0 16px;padding:2px 0 2px 14px;border-left:3px solid ${color.line};font-family:${FONT};font-size:15px;line-height:24px;color:${color.text};white-space:pre-wrap;word-break:break-word;">${esc(value)}</p>`,
    text: value
      .split("\n")
      .map((line) => `> ${line}`)
      .join("\n"),
  };
}

// ---------------------------------------------------------------------------
// Headers and footers
// ---------------------------------------------------------------------------

function brandRow(mark: string, name: string, url: string): string {
  return `
    <a href="${esc(url)}" target="_blank" style="text-decoration:none;">
      <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
        <td valign="middle" style="padding-right:10px;">${mark}</td>
        <td valign="middle" style="font-family:${FONT};font-size:17px;line-height:24px;font-weight:600;letter-spacing:-0.02em;color:${color.ink};">${esc(name)}</td>
      </tr></table>
    </a>`;
}

export function platformHeader(): Part {
  // A PNG, not the site's SVG: Gmail and Outlook don't render SVG images.
  // alt is empty because the wordmark beside it already says "StoreHike".
  const mark = `<img src="${APP_URL}/email-logo.png" width="28" height="28" alt="" style="display:block;width:28px;height:28px;border-radius:7px;">`;
  return { html: brandRow(mark, "StoreHike", APP_URL), text: "StoreHike" };
}

export type StoreBrand = {
  name: string;
  slug: string;
  logoUrl: string | null;
  accent: string;
  email: string | null;
  phone: string | null;
  whatsappNumber: string | null;
};

export function storeUrl(store: { slug: string }): string {
  return `${APP_URL}/shop/${store.slug}`;
}

export function storeHeader(store: StoreBrand): Part {
  const mark = store.logoUrl
    ? `<img src="${esc(squareImage(store.logoUrl, 36))}" width="36" height="36" alt="" style="display:block;width:36px;height:36px;border-radius:999px;">`
    : `<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
        <td width="36" height="36" align="center" valign="middle" bgcolor="${store.accent}" style="width:36px;height:36px;border-radius:999px;font-family:${FONT};font-size:16px;font-weight:600;color:${textOn(store.accent)};">${esc(store.name.trim().charAt(0).toUpperCase())}</td>
      </tr></table>`;
  return { html: brandRow(mark, store.name, storeUrl(store)), text: store.name };
}

const footerText = `margin:0 0 8px;font-family:${FONT};font-size:12px;line-height:18px;color:${color.muted};`;
const footerLink = `color:${color.muted};text-decoration:underline;`;

/**
 * `reason` completes "You're receiving this email because ...". Pass
 * `unsubscribe` for anything optional (reminders, not receipts or security notices).
 */
export function platformFooter(reason: string, unsubscribe?: { label: string; url: string }): Part {
  const links = [
    ["Help", `${APP_URL}/contact`],
    ["Privacy", `${APP_URL}/privacy`],
    ["Terms", `${APP_URL}/terms`],
  ];
  return {
    html: `
      <p style="${footerText}">Questions? Email <a href="mailto:${SUPPORT_EMAIL}" style="${footerLink}">${SUPPORT_EMAIL}</a></p>
      <p style="${footerText}">${links.map(([label, url]) => `<a href="${url}" target="_blank" style="${footerLink}">${label}</a>`).join(" &nbsp;·&nbsp; ")}</p>
      <p style="${footerText}">You're receiving this email because ${esc(reason)}.${
        unsubscribe ? ` <a href="${esc(unsubscribe.url)}" target="_blank" style="${footerLink}">${esc(unsubscribe.label)}</a>` : ""
      }</p>
      <p style="${footerText}">© ${new Date().getFullYear()} StoreHike</p>`,
    text: [
      `Questions? Email ${SUPPORT_EMAIL}`,
      links.map(([label, url]) => `${label}: ${url}`).join("\n"),
      `You're receiving this email because ${reason}.`,
      unsubscribe && `${unsubscribe.label}: ${unsubscribe.url}`,
      `© ${new Date().getFullYear()} StoreHike`,
    ]
      .filter(Boolean)
      .join("\n"),
  };
}

/** Customer emails speak for the store; StoreHike only signs off underneath. */
export function storeFooter(store: StoreBrand, reason: string): Part {
  // "Reply to this email" is only true when the store has an email for Reply-To.
  const contact: Part[] = [];
  if (store.email) contact.push({ html: "reply to this email", text: "reply to this email" });
  if (store.phone) contact.push(inline`call ${store.phone}`);
  if (store.whatsappNumber) {
    const url = `https://wa.me/${store.whatsappNumber.replace(/[^\d]/g, "")}`;
    contact.push({
      html: `<a href="${esc(url)}" target="_blank" style="${footerLink}">message the store on WhatsApp</a>`,
      text: `message the store on WhatsApp (${url})`,
    });
  }
  // "a", "a or b", "a, b or c"
  const list = (values: string[]) => (values.length > 1 ? `${values.slice(0, -1).join(", ")} or ${values.at(-1)}` : values[0]);
  const help =
    contact.length > 0
      ? {
          html: `Questions about your order? You can ${list(contact.map((c) => c.html))}.`,
          text: `Questions about your order? You can ${list(contact.map((c) => c.text))}.`,
        }
      : null;
  const poweredBy = `<a href="${APP_URL}" target="_blank" style="${footerLink}">StoreHike</a>`;
  return {
    html: `
      ${help ? `<p style="${footerText}">${help.html}</p>` : ""}
      <p style="${footerText}">You're receiving this email because ${esc(reason)}.</p>
      <p style="${footerText}">${esc(store.name)} runs its online store on ${poweredBy}.</p>`,
    text: [help?.text, `You're receiving this email because ${reason}.`, `${store.name} runs its online store on StoreHike: ${APP_URL}`]
      .filter(Boolean)
      .join("\n"),
  };
}

// ---------------------------------------------------------------------------
// The document
// ---------------------------------------------------------------------------

export function renderEmail(opts: { subject: string; preheader: string; header: Part; body: Part[]; footer: Part }): Email {
  const body = opts.body.map((part) => part.html).join("");
  // Zero-width padding after the preheader stops clients from pulling body text into the inbox preview.
  const previewPadding = "&#847;&zwnj;&nbsp;".repeat(60);

  const html = `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="X-UA-Compatible" content="IE=edge">
<meta name="x-apple-disable-message-reformatting">
<meta name="format-detection" content="telephone=no,address=no,email=no,date=no">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${esc(opts.subject)}</title>
<!--[if mso]><noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript><![endif]-->
<style>
  body { margin:0; padding:0; width:100% !important; -webkit-text-size-adjust:100%; -ms-text-size-adjust:100%; }
  table { border-collapse:collapse; mso-table-lspace:0pt; mso-table-rspace:0pt; }
  img { border:0; outline:none; text-decoration:none; -ms-interpolation-mode:bicubic; }
  @media only screen and (max-width:620px) {
    .sh-outer { padding:16px 8px !important; }
    .sh-pad { padding:28px 20px !important; }
    .sh-edge { padding-left:12px !important; padding-right:12px !important; }
    .sh-h1 { font-size:22px !important; line-height:30px !important; }
    .sh-btn { width:100% !important; }
    .sh-btn a { display:block !important; text-align:center !important; }
  }
</style>
</head>
<body style="margin:0;padding:0;background:${color.paper};">
<div style="display:none;max-height:0;max-width:0;overflow:hidden;opacity:0;mso-hide:all;">${esc(opts.preheader)}${previewPadding}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${color.paper}" style="background:${color.paper};">
  <tr>
    <td align="center" class="sh-outer" style="padding:40px 16px;">
      <!--[if mso]><table role="presentation" width="600" align="center" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;">
        <tr><td class="sh-edge" style="padding:0 4px 20px;">${opts.header.html}</td></tr>
        <tr>
          <td class="sh-pad" bgcolor="${color.white}" style="background:${color.white};border:1px solid ${color.line};border-radius:14px;padding:40px;">
            ${body}
          </td>
        </tr>
        <tr><td class="sh-edge" style="padding:24px 4px 0;">${opts.footer.html}</td></tr>
      </table>
      <!--[if mso]></td></tr></table><![endif]-->
    </td>
  </tr>
</table>
</body>
</html>`;

  const text = [opts.header.text, opts.body.map((part) => part.text).filter(Boolean).join("\n\n"), opts.footer.text]
    .join("\n\n---\n\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return { subject: opts.subject, html, text };
}
