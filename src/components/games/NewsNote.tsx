import type { ReactElement } from "react";

import type { NewsItem } from "@/lib/games/news";

export interface NewsNoteProps {
  /** The change to tell about. */
  item: NewsItem;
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
  const { item, dismissLabel, onDismiss } = props;
  return (
    <div className="kr-news" role="note">
      <p className="kr-news__text">{item.text}</p>
      <button type="button" className="kr-news__close" aria-label={dismissLabel} onClick={onDismiss}>
        ×
      </button>
    </div>
  );
}
