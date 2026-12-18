import { useEffect, useState } from "react";
import type { ReactElement } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/design-system/reading-room/Button";
import type { HubGame } from "@/lib/hub/games";
import { SHORTLIST_MIN_DAYS } from "@/lib/hub/shortlist";
import type { Lang } from "@/lib/lang";

export const SHORTLIST_WORDS = {
  en: {
    cancel: "Cancel",
    edit: "Edit the list",
    editDescription: `Tick the games to keep on the home page. A game you have played on ${SHORTLIST_MIN_DAYS} days joins by itself, and so do new games.`,
    isNew: "new",
    editTitle: "My games",
    fewer: "Hide the other games",
    mine: "My games",
    mineLabel: "Show only my games",
    more: "Show more games",
    others: "Other games",
    save: "Save",
  },
  ru: {
    cancel: "Отмена",
    edit: "Изменить список",
    editDescription: `Отметьте игры, которые оставить на главной. Игра, в которую вы заходили ${SHORTLIST_MIN_DAYS} дня, попадает сюда сама, как и новые игры.`,
    isNew: "новая",
    editTitle: "Мои игры",
    fewer: "Скрыть остальные игры",
    mine: "Мои игры",
    mineLabel: "Показывать только мои игры",
    more: "Показать больше игр",
    others: "Остальные игры",
    save: "Сохранить",
  },
};

/**
 * Header button «Мои игры», next to the language switch on the hub: keeps only the player's games.
 *
 * @param props - Language, state and the switch.
 * @param props.lang - Language.
 * @param props.on - Whether only «Мои игры» are shown.
 * @param props.onToggle - Turns the short list on or off.
 * @returns The button.
 */
export function ShortlistToggle(props: {
  lang: Lang;
  on: boolean;
  onToggle: () => void;
}): ReactElement {
  const words = SHORTLIST_WORDS[props.lang];
  return (
    <Button
      variant="secondary"
      className="kr-mine"
      aria-pressed={props.on}
      title={words.mineLabel}
      onClick={props.onToggle}
    >
      {words.mine}
    </Button>
  );
}

/**
 * The checklist of «Мои игры».
 *
 * @param props - Dialog state, the games and the current list.
 * @param props.lang - Language.
 * @param props.open - Whether the dialog is open.
 * @param props.games - Games of the hub in this language.
 * @param props.picked - Ids of «Мои игры» now.
 * @param props.onSave - Saves the ticked ids.
 * @param props.onClose - Closes the dialog.
 * @returns The dialog.
 */
export function ShortlistDialog(props: {
  lang: Lang;
  open: boolean;
  games: ReadonlyArray<HubGame>;
  picked: ReadonlyArray<string>;
  onSave: (picked: Array<string>) => void;
  onClose: () => void;
}): ReactElement {
  const { lang, open, games, picked, onSave, onClose } = props;
  const words = SHORTLIST_WORDS[lang];
  const [ticked, setTicked] = useState<Array<string>>([...picked]);
  useEffect(() => {
    if (open) {
      setTicked([...picked]);
    }
    // Start from the current list each time the dialog opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          onClose();
        }
      }}
    >
      <DialogContent className="pb-root kr-dialog" lang={lang}>
        <DialogHeader>
          <DialogTitle className="kr-dialog__title">{words.editTitle}</DialogTitle>
          <DialogDescription className="pb-body pb-muted">
            {words.editDescription}
          </DialogDescription>
        </DialogHeader>
        <div className="kr-stack">
          <fieldset className="kr-field kr-checks">
            <legend className="sr-only">{words.editTitle}</legend>
            {games.map((game) => (
              <label key={game.id} className="kr-check">
                <input
                  type="checkbox"
                  checked={ticked.includes(game.id)}
                  onChange={(event) => {
                    const on = event.target.checked;
                    setTicked((now) =>
                      on ? [...now, game.id] : now.filter((id) => id !== game.id),
                    );
                  }}
                />
                <span className="pb-body">
                  {game.name}
                  {game.isNew ? <span className="pb-muted"> ({words.isNew})</span> : null}
                </span>
              </label>
            ))}
          </fieldset>
          <div className="kr-row">
            <Button
              variant="secondary"
              className="kr-solid"
              disabled={ticked.length === 0}
              onClick={() => {
                onSave(ticked);
              }}
            >
              {words.save}
            </Button>
            <Button variant="ghost" onClick={onClose}>
              {words.cancel}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
