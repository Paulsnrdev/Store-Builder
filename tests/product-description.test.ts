import { describe, expect, it } from "vitest";
import { cleanDescription } from "@/lib/product-description";

describe("cleanDescription", () => {
  it("keeps the editor's formatting", () => {
    const html = "<div><b>Soft</b> cotton</div><ul><li><i>Small</i></li><li>Large</li></ul><br />";
    expect(cleanDescription(html)).toBe(html);
  });

  it("removes scripts, event handlers and links", () => {
    const html = '<p onclick="steal()">Hi<script>steal()</script><img src=x onerror="steal()"><a href="javascript:steal()">more</a></p>';
    expect(cleanDescription(html)).toBe("<p>Himore</p>");
  });

  it("returns null for empty or tag-only input", () => {
    expect(cleanDescription(null)).toBeNull();
    expect(cleanDescription("")).toBeNull();
    expect(cleanDescription("<script>x</script>")).toBeNull();
  });
});
