import type { ReactElement } from "react";

import { newsLink, newsText } from "@/lib/games/news";
import type { NewsItem } from "@/lib/games/news";
import type { Lang } from "@/lib/lang";

export interface NewsNoteProps {
  /** The change to tell about. */
  item: NewsItem;
  /** Language of the page around the note. */
  lang: Lang;
  /** Label of the hide button. */
  dismissLabel: string;
  /** Hides the note. */
  onDismiss: () => void;
}

/**
 * One-time note about a change, in a game or on the hub (`src/lib/games/news.ts`).
 *
 * @param props - Note props.
 * @returns The note.
 */
export function NewsNote(props: Readonly<NewsNoteProps>): ReactElement {
  const { item, lang, dismissLabel, onDismiss } = props;
  const link = newsLink(item, lang);
  return (
    <div className="kr-news" role="note">
      <p className="kr-news__text">
        {newsText(item, lang)}
        {link === null ? null : (
          <>
            {" "}
            <a className="kr-link" href={link.href}>
              {link.label}
            </a>
          </>
        )}
      </p>
      <button
        type="button"
        className="kr-news__close"
        aria-label={dismissLabel}
        onClick={onDismiss}
      >
        ×
      </button>
    </div>
  );
}
