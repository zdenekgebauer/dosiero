import {Translations} from "./Translations";

/* Partial: whatever a language leaves out keeps the built-in English. Named keys rather than
   `[key: string]: string`, so a typo is a compile error and not a label that never changes. */
type TranslationInterface = Partial<Translations>;

export default TranslationInterface;
