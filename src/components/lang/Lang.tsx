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
import { useLang } from "@/hooks/use-lang";
import { track } from "@/lib/analytics";
import { languageOnFirstVisit } from "@/lib/onboarding";

/** How the visitor set the language: header switch, a button of the first-visit question, or closing that question. */
type LangSource = "header" | "first_visit" | "first_visit_closed";

function trackLanguage(lang: "ru" | "en", source: LangSource): void {
  track("language_chosen", { lang, source });
}

/**
 * Header button next to the bug icon: shows the other language and switches to it.
 *
 * @returns The button.
 */
export function LangSwitch(): ReactElement {
  const { lang, choose } = useLang();
  const other = lang === "ru" ? "en" : "ru";
  const label = other === "en" ? "Switch to English" : "Переключить на русский";
  return (
    <Button
      variant="icon"
      className="kr-lang"
      aria-label={label}
      title={label}
      lang={other}
      onClick={() => {
        choose(other);
        trackLanguage(other, "header");
      }}
    >
      {other.toUpperCase()}
    </Button>
  );
}

/**
 * The first-visit question «Русский / English», asked once in a browser that has never played here
 * (`languageOnFirstVisit`); closing it keeps Russian.
 *
 * @returns The dialog.
 */
export function LanguagePrompt(): ReactElement {
  const { chosen, choose } = useLang();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const keys = Object.keys(window.localStorage);
    const step = languageOnFirstVisit(chosen, keys);
    if (step === "ask") {
      setOpen(true);
    } else if (step === "ru") {
      choose("ru");
    }
  }, [chosen, choose]);
  const pick = (lang: "ru" | "en", source: LangSource): void => {
    setOpen(false);
    choose(lang);
    trackLanguage(lang, source);
  };
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          pick("ru", "first_visit_closed");
        }
      }}
    >
      <DialogContent className="pb-root kr-dialog kr-langask">
        <DialogHeader>
          <DialogTitle className="kr-dialog__title">
            <span lang="ru">Язык</span> · <span lang="en">Language</span>
          </DialogTitle>
          <DialogDescription className="pb-body pb-muted">
            <span lang="ru">На каком языке играть?</span>
            <br />
            <span lang="en">Which language would you prefer?</span>
          </DialogDescription>
        </DialogHeader>
        <div className="kr-row">
          <Button
            lang="ru"
            onClick={() => {
              pick("ru", "first_visit");
            }}
          >
            Русский
          </Button>
          <Button
            lang="en"
            onClick={() => {
              pick("en", "first_visit");
            }}
          >
            English
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
