import { describe, expect, it } from "vitest";

import { siteIconHref } from "@/lib/site-icon";

describe("siteIconHref", () => {
  it("gives the hub squares outside games", () => {
    expect(siteIconHref("/")).toBe("/icons/home.svg");
    expect(siteIconHref("/inspirations")).toBe("/icons/home.svg");
  });

  it("gives each game its own icon on all its pages", () => {
    expect(siteIconHref("/krugozor")).toBe("/icons/krugozor.svg");
    expect(siteIconHref("/destination_unknown/archive")).toBe("/icons/kuda-letim.svg");
    expect(siteIconHref("/kotoryb/stats")).toBe("/icons/kotoryb.svg");
    expect(siteIconHref("/ru-anagram-daily")).toBe("/icons/anagramma.svg");
    expect(siteIconHref("/anagram-daily")).toBe("/icons/anagram-daily.svg");
  });

  it("does not match a longer route by prefix", () => {
    expect(siteIconHref("/krugozorx")).toBe("/icons/home.svg");
  });
});
