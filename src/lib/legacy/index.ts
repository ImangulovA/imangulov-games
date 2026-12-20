import type { LegacyAdapter } from "./games";
import { akrosstihLegacy } from "./akrosstih";
import { anagramDailyLegacy } from "./anagram-daily";
import { anagrammaLegacy } from "./anagramma";
import { battleshipsLegacy } from "./battleships";
import { krugozorLegacy } from "./krugozor";
import { kudaLetimLegacy } from "./kuda-letim";
import { akariLegacy, kakuroLegacy, nurikabeLegacy, starBattleLegacy } from "./logic-boards";
import { trainTracksLegacy } from "./train-tracks";
import { troixLegacy } from "./troix";

/** Adapters of the games other than Которыб (which has its own store, see `src/lib/legacy/kotoryb.ts`). */
export const LEGACY_ADAPTERS: ReadonlyArray<LegacyAdapter> = [
  krugozorLegacy, kudaLetimLegacy, akrosstihLegacy, trainTracksLegacy, battleshipsLegacy, anagrammaLegacy, anagramDailyLegacy,
  troixLegacy, akariLegacy, kakuroLegacy, nurikabeLegacy, starBattleLegacy,
];
