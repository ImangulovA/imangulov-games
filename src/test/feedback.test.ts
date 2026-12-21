import { afterEach, describe, expect, it, vi } from "vitest";

import {
  TURNSTILE_SITEKEY,
  TURNSTILE_TEST_SITEKEY,
  sendFeedback,
  sitekeyFor,
} from "@/lib/feedback";
import type { FeedbackInput } from "@/lib/feedback";

const INPUT: FeedbackInput = {
  email: "",
  kind: "bug",
  lang: "ru",
  page: "/krugozor",
  text: "Не работает",
  turnstile: "tok",
  website: "",
};

function reply(
  status: number,
  body: Readonly<Record<string, string | number | boolean>>,
): Response {
  return new Response(JSON.stringify(body), {
    headers: { "content-type": "application/json" },
    status,
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("sendFeedback", () => {
  it("posts to /api/feedback with the CSRF header and returns the issue number", async () => {
    const fetchMock = vi.fn<typeof fetch>(() =>
      Promise.resolve(reply(200, { number: 7, ok: true })),
    );
    vi.stubGlobal("fetch", fetchMock);
    await expect(sendFeedback(INPUT)).resolves.toEqual({ number: 7, ok: true });
    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe("/api/feedback");
    expect(init).toMatchObject({ headers: { "X-Acct": "1" }, method: "POST" });
  });

  it("maps server errors to reasons", async () => {
    vi.stubGlobal("fetch", () => Promise.resolve(reply(429, { error: "rate_limited" })));
    await expect(sendFeedback(INPUT)).resolves.toEqual({ ok: false, reason: "rate_limited" });
    vi.stubGlobal("fetch", () => Promise.resolve(reply(502, { error: "github" })));
    await expect(sendFeedback(INPUT)).resolves.toEqual({ ok: false, reason: "error" });
    vi.stubGlobal("fetch", () => Promise.reject(new Error("offline")));
    await expect(sendFeedback(INPUT)).resolves.toEqual({ ok: false, reason: "error" });
  });
});

describe("sitekeyFor", () => {
  it("uses the real key only on imangulov.uk", () => {
    expect(sitekeyFor("imangulov.uk")).toBe(TURNSTILE_SITEKEY);
    expect(sitekeyFor("localhost")).toBe(TURNSTILE_TEST_SITEKEY);
  });
});
