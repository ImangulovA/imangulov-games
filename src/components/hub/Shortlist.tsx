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
import { TAG_WORDS, tagsOf, withTag } from "@/lib/hub/games";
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
    all: "Show all games",
    mine: "Keep only my games",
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
    all: "Показать все игры",
    mine: "Оставить только мои игры",
    more: "Показать больше игр",
    others: "Остальные игры",
    save: "Сохранить",
  },
};

/**
 * Header button next to the language switch on the hub: «Оставить только мои игры», and «Показать все игры» back.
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
    <Button variant="secondary" className="kr-mine" onClick={props.onToggle}>
      {props.on ? words.all : words.mine}
    </Button>
  );
}

/**
 * The ticks of «Мои игры», shared by the hub dialog and the settings page, with a button per kind of game that ticks
 * all its games («Добавить логические»).
 *
 * @param props - Games and the ticked ids.
 * @param props.lang - Language.
 * @param props.games - Games of the hub in this language.
 * @param props.ticked - Ids ticked now.
 * @param props.onChange - Takes the new ticked ids.
 * @returns The checkboxes.
 */
export function ShortlistChecks(props: {
  lang: Lang;
  games: ReadonlyArray<HubGame>;
  ticked: ReadonlyArray<string>;
  onChange: (ticked: Array<string>) => void;
}): ReactElement {
  const { lang, games, ticked, onChange } = props;
  const words = SHORTLIST_WORDS[lang];
  return (
    <fieldset className="kr-field kr-checks">
      <legend className="sr-only">{words.editTitle}</legend>
      <div className="kr-row kr-checks__kinds">
        {tagsOf(games).map((tag) => (
          <Button
            key={tag}
            variant="secondary"
            disabled={games.every((game) => !game.tags.includes(tag) || ticked.includes(game.id))}
            onClick={() => {
              onChange(withTag(ticked, games, tag));
            }}
          >
            {TAG_WORDS[lang][tag].add}
          </Button>
        ))}
      </div>
      {games.map((game) => (
        <label key={game.id} className="kr-check">
          <input
            type="checkbox"
            checked={ticked.includes(game.id)}
            onChange={(event) => {
              const on = event.target.checked;
              onChange(on ? [...ticked, game.id] : ticked.filter((id) => id !== game.id));
            }}
          />
          <span className="pb-body">
            {game.name}
            {game.isNew ? <span className="pb-muted"> ({words.isNew})</span> : null}
          </span>
        </label>
      ))}
    </fieldset>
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
          <ShortlistChecks lang={lang} games={games} ticked={ticked} onChange={setTicked} />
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
