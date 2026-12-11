import { describe, expect, it } from "vitest";
import { customerOrderPendingEmail, customerOrderShippedEmail, sellerOrderPaidEmail } from "@/lib/email-templates";

const order = {
  storeName: "Ada & Co",
  orderNumber: "ORD-ABC123",
  customerName: '<a href="https://evil.example">Click me</a>',
  total: 5000,
  items: [{ productName: "<img src=x onerror=alert(1)>", variantName: "<b>Large</b>", quantity: 1, total: 5000 }],
};

describe("order emails", () => {
  it("escapes customer-supplied names instead of rendering them as HTML", () => {
    const { html } = sellerOrderPaidEmail(order);
    expect(html).not.toContain('<a href="https://evil.example">');
    expect(html).toContain("&lt;a href=&quot;https://evil.example&quot;&gt;Click me&lt;/a&gt;");
  });

  it("escapes seller-supplied product, variant and store names", () => {
    const { html } = sellerOrderPaidEmail(order);
    expect(html).not.toContain("<img src=x");
    expect(html).not.toContain("<b>Large</b>");
    expect(html).toContain("Ada &amp; Co");
  });

  it("escapes free-text payment instructions and tracking notes", () => {
    expect(customerOrderPendingEmail(order, "Pay <script>x</script>").html).not.toContain("<script>");
    expect(customerOrderShippedEmail({ ...order, trackingNote: "<i>GIG</i> #42" }).html).toContain("&lt;i&gt;GIG&lt;/i&gt; #42");
  });

  it("keeps subjects as plain text", () => {
    expect(sellerOrderPaidEmail(order).subject).toBe("Payment received for order ORD-ABC123 | Ada & Co");
  });
});
