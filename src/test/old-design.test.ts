import { describe, expect, it } from "vitest";

import { oldDesignHref } from "@/lib/old-design";

describe("oldDesignHref", () => {
  it("maps the hub to the old hub", () => {
    expect(oldDesignHref("/", "")).toBe("/alt/");
  });
  it("maps a game to its old folder", () => {
    expect(oldDesignHref("/battleships", "")).toBe("/alt/battleships/");
    expect(oldDesignHref("/train-tracks/", "")).toBe("/alt/train-tracks/");
  });
  it("maps Kotoryb pages to ru-catfishing and keeps the query", () => {
    expect(oldDesignHref("/kotoryb", "")).toBe("/alt/ru-catfishing/");
    expect(oldDesignHref("/kotoryb/archive", "?day=3")).toBe("/alt/ru-catfishing/archive?day=3");
  });
  it("sends the changelog to the old home page", () => {
    expect(oldDesignHref("/devlog", "")).toBe("/alt/");
  });

  it("maps the inspirations catalogue to the old page", () => {
    expect(oldDesignHref("/inspirations", "")).toBe("/alt/inspirations.html");
  });
});
