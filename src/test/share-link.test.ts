import { describe, expect, it } from "vitest";

import { newShareId, shareIdOf, tagShareLinks } from "@/lib/share-link";

describe("share links", () => {
  it("tags every link of the site and nothing else", () => {
    const text = "https://imangulov.uk/akari #3\n⭐ 1:02\nhttps://example.com/x";
    expect(tagShareLinks(text, "abc123")).toBe(
      "https://imangulov.uk/akari?s=abc123 #3\n⭐ 1:02\nhttps://example.com/x",
    );
  });

  it("gives the bare site address a slash before the id", () => {
    expect(tagShareLinks("https://imangulov.uk\nКругозор 6/12", "abc123")).toBe(
      "https://imangulov.uk/?s=abc123\nКругозор 6/12",
    );
  });

  it("makes ids it can read back", () => {
    const id = newShareId();
    expect(id).toMatch(/^[a-z0-9]{6}$/u);
    expect(shareIdOf(`?day=3&s=${id}`)).toBe(id);
  });

  it("ignores a missing or malformed id", () => {
    expect(shareIdOf("")).toBeNull();
    expect(shareIdOf("?s=<script>")).toBeNull();
  });
});
