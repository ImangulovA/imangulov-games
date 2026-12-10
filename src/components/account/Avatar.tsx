import { useState } from "react";
import type { ReactElement } from "react";

import { cx } from "@/design-system/reading-room/cx";
import { avatarUrl } from "@/lib/account/client";

export interface AvatarProps {
  /** Name of the player: its first letter is the fallback. */
  name: string;
  /** Public id of the player, when known. */
  pid?: string | null | undefined;
  /** Avatar version, null for the letter circle. */
  version?: number | null | undefined;
  /** Letter to show instead of the name's first one. */
  initial?: string | undefined;
  /** `sm` next to names in tables and lists, `lg` on the settings page; the header size by default. */
  size?: "sm" | "md" | "lg";
}

/**
 * A player's round picture, or a circle with the first letter of the name when there is no picture or it fails to
 * load. Decorative: the name is always written next to it.
 *
 * @param props - Name, id and avatar version.
 * @returns The circle.
 */
export function Avatar(props: AvatarProps): ReactElement {
  const { name, pid = null, version = null, initial, size = "md" } = props;
  const [broken, setBroken] = useState<string | null>(null);
  const src = pid === null || version === null ? null : avatarUrl(pid, version);
  const letter = initial ?? (name.trim().charAt(0) || "?").toUpperCase();
  const className = cx("kr-avatar", size !== "md" && `kr-avatar--${size}`);
  if (src !== null && broken !== src) {
    return (
      <img
        className={cx(className, "kr-avatar--img")}
        src={src}
        alt=""
        aria-hidden="true"
        loading="lazy"
        decoding="async"
        onError={() => {
          setBroken(src);
        }}
      />
    );
  }
  return (
    <span className={className} aria-hidden="true">
      {letter}
    </span>
  );
}
