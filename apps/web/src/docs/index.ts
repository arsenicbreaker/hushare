import { DEVELOPERS } from "./developers";
import { INSIDE } from "./inside";
import type { DocPage } from "./parts";
import { REFERENCE } from "./reference";
import { START } from "./start";
import { TRUST } from "./trust";
import { USING } from "./using";

/** Every page of the docs, in reading order. When the app or a contract changes, change its page here too. */
export const GROUPS: { title: string; pages: DocPage[] }[] = [
  { title: "Start here", pages: START },
  { title: "Using Hushare", pages: USING },
  { title: "Privacy and safety", pages: TRUST },
  { title: "How it works", pages: INSIDE },
  { title: "Developers", pages: DEVELOPERS },
  { title: "Reference", pages: REFERENCE },
];

export const PAGES = GROUPS.flatMap(({ pages }) => pages);
