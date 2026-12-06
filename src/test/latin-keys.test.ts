import { describe, expect, it } from "vitest";

import { fromLatinKeys } from "@/lib/games/latin-keys";

describe("fromLatinKeys", () => {
  it("maps English-layout keys to the Russian letters on the same keys", () => {
    expect(fromLatinKeys("Ghbdtn")).toBe("ПРИВЕТ");
    expect(fromLatinKeys("j,jhjyf")).toBe("ОБОРОНА");
  });

  it("leaves Russian letters, digits and spaces alone", () => {
    expect(fromLatinKeys("Рио 1")).toBe("Рио 1");
  });
});
