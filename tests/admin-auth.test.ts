import { beforeEach, describe, expect, it, vi } from "vitest";

const jar = new Map<string, string>();
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { value: jar.get(name) } : undefined),
    set: (name: string, value: string) => jar.set(name, value),
    delete: (name: string) => jar.delete(name),
  }),
}));

const { hasValidAdminSession, setAdminSessionCookie, verifyAdminPassword } = await import("@/lib/admin-auth");

describe("admin sessions", () => {
  beforeEach(() => {
    jar.clear();
    vi.stubEnv("AUTH_SECRET", "test-secret");
    vi.stubEnv("ADMIN_PASSWORD", "first-password");
  });

  it("accepts a session signed with the current password", async () => {
    await setAdminSessionCookie();
    expect(await hasValidAdminSession()).toBe(true);
  });

  it("ends existing sessions when the admin password changes", async () => {
    await setAdminSessionCookie();
    vi.stubEnv("ADMIN_PASSWORD", "second-password");
    expect(await hasValidAdminSession()).toBe(false);
  });

  it("rejects a tampered cookie", async () => {
    await setAdminSessionCookie();
    const [, signature] = jar.get("admin_session")!.split(".");
    jar.set("admin_session", `${Date.now() + 1000}.${signature}`);
    expect(await hasValidAdminSession()).toBe(false);
  });

  it("checks the password", () => {
    expect(verifyAdminPassword("first-password")).toBe(true);
    expect(verifyAdminPassword("first-passwor")).toBe(false);
  });
});
