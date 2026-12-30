import { useEffect, useRef, useState } from "react";
import type { ReactElement, RefObject } from "react";
import { createPortal } from "react-dom";

import { Button } from "@/design-system/reading-room/Button";
import { flagVariant, track } from "@/lib/analytics";
import { withRank } from "@/lib/share-image/common";
import type { ShareLang } from "@/lib/share-image/common";
import { paletteOf, renderShareImage } from "@/lib/share-image/render";
import type { ShareCard } from "@/lib/share-image/types";

import { useDayFacts } from "./day-facts";
import type { DayFacts } from "./day-facts";

const WORDS = {
  en: {
    alt: "Result picture of the day",
    copied: "Image copied",
    copy: "Copy image",
    downloaded: "Image downloaded",
    image: "Image",
  },
  ru: {
    alt: "Картинка с результатом дня",
    copied: "Картинка скопирована",
    copy: "Скопировать картинку",
    downloaded: "Картинка скачана",
    image: "Картинка",
  },
};

/** PostHog experiment flag: "picture-top" moves the picture above the whole end screen, "control" keeps it. */
export const PICTURE_TOP_FLAG = "finish-picture-top";

/**
 * The slot at the top of the game panel when this visitor is in the "picture-top" arm of {@link PICTURE_TOP_FLAG},
 * else null (control, analytics off, flags not loaded). Asking the flag here, on the end screen only, is what
 * counts the visitor as exposed.
 *
 * @param anchor - An element in the end screen, to find its panel.
 * @returns The slot element or null.
 */
function useShareSlot(anchor: RefObject<HTMLElement | null>): HTMLElement | null {
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  useEffect(() => {
    let off = false;
    const pick = async (): Promise<void> => {
      const variant = await flagVariant(PICTURE_TOP_FLAG);
      if (off || variant !== "picture-top") {
        return;
      }
      setSlot(
        anchor.current?.closest(".kr-panel")?.querySelector<HTMLElement>("[data-share-slot]") ?? null,
      );
    };
    void pick();
    return () => {
      off = true;
    };
  }, [anchor]);
  return slot;
}

export interface ShareImageProps {
  /** Builds the picture from the day's time and table standing (set by GameShell, or passed as `facts`). */
  card: (facts: DayFacts) => ShareCard;
  /** Colour of the game, such as `var(--pb-game-krugozor)`. */
  gameColor: string;
  /** Facts of games outside GameShell; GameShell games leave it out. */
  facts?: DayFacts;
  /** Adds what only the browser can fetch (outlines of Которыб pictures). */
  enrich?: (card: ShareCard) => Promise<ShareCard>;
  /** Language of the controls. */
  lang?: ShareLang;
  /** Reports the result to screen readers. */
  onAnnounce: (text: string) => void;
}

function download(file: File, url: string): void {
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  link.click();
}

function canCopyImage(): boolean {
  return "ClipboardItem" in window && "write" in navigator.clipboard;
}

/**
 * The spoiler-free result picture of a day: a preview, a button that shares it on phones and downloads it
 * elsewhere, and a copy button where the browser can copy images.
 *
 * @param props - The picture and labels.
 * @returns Preview and buttons.
 */
export function ShareImage(props: ShareImageProps): ReactElement {
  const { gameColor, enrich, onAnnounce } = props;
  const words = WORDS[props.lang ?? "ru"];
  const shellFacts = useDayFacts();
  const facts = props.facts ?? shellFacts;
  const card = withRank(props.card(facts), facts, props.lang ?? "ru");
  const key = JSON.stringify(card);
  const holder = useRef<HTMLDivElement>(null);
  const anchor = useRef<HTMLSpanElement>(null);
  const slot = useShareSlot(anchor);
  const [picture, setPicture] = useState<{ file: File; url: string } | null>(null);
  const [note, setNote] = useState("");
  const latest = useRef({ card, enrich });
  latest.current = { card, enrich };

  useEffect(() => {
    const root = holder.current?.closest(".pb-root") ?? holder.current;
    let off = false;
    let url = "";
    const make = async (): Promise<void> => {
      if (root === null) {
        return;
      }
      const palette = paletteOf(root, gameColor);
      const base = latest.current.card;
      const full = latest.current.enrich === undefined ? base : await latest.current.enrich(base);
      const blob = await renderShareImage(full, palette);
      if (off) {
        return;
      }
      const file = new File([blob], full.fileName, { type: "image/png" });
      url = URL.createObjectURL(file);
      setPicture({ file, url });
    };
    void make();
    return () => {
      off = true;
      setPicture(null);
      setNote("");
      if (url !== "") {
        URL.revokeObjectURL(url);
      }
    };
  }, [key, gameColor]);

  const send = async (): Promise<void> => {
    if (picture === null) {
      return;
    }
    track("result_shared", { kind: "image" });
    const phone = window.matchMedia("(pointer: coarse)").matches;
    if (phone && "canShare" in navigator && navigator.canShare({ files: [picture.file] })) {
      try {
        await navigator.share({ files: [picture.file] });
        return;
      } catch {
        /* Sharing was closed or refused: download instead. */
      }
    }
    download(picture.file, picture.url);
    setNote(words.downloaded);
    onAnnounce(words.downloaded);
  };

  const copy = async (): Promise<void> => {
    if (picture === null) {
      return;
    }
    track("result_shared", { kind: "image" });
    try {
      await navigator.clipboard.write([new ClipboardItem({ [picture.file.type]: picture.file })]);
      setNote(words.copied);
      onAnnounce(words.copied);
    } catch {
      download(picture.file, picture.url);
      setNote(words.downloaded);
      onAnnounce(words.downloaded);
    }
  };

  const postcard = (
    <div className="kr-postcard" ref={holder}>
      {picture === null ? (
        <div className="kr-postcard__image kr-postcard__image--empty" aria-hidden="true" />
      ) : (
        <img
          className="kr-postcard__image kr-postcard__image--framed"
          src={picture.url}
          alt={words.alt}
          width={1080}
          height={1350}
        />
      )}
      <div className="kr-row">
        <Button
          variant="secondary"
          className="kr-solid"
          disabled={picture === null}
          onClick={() => {
            void send();
          }}
        >
          {words.image}
        </Button>
        {canCopyImage() ? (
          <Button
            variant="ghost"
            disabled={picture === null}
            onClick={() => {
              void copy();
            }}
          >
            {words.copy}
          </Button>
        ) : null}
      </div>
      {note === "" ? null : (
        <p className="pb-caption" role="status">
          {note}
        </p>
      )}
    </div>
  );
  return (
    <>
      <span ref={anchor} hidden />
      {slot === null ? postcard : createPortal(postcard, slot)}
    </>
  );
}
