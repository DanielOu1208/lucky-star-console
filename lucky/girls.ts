export type Girl = "konata" | "kagami" | "tsukasa" | "miyuki";
export type Mood = "on" | "happy" | "sleep" | "cross";

export const GIRLS: ReadonlyArray<Girl> = ["konata", "kagami", "miyuki", "tsukasa"];
export const GIRL_NAME: Record<Girl, string> = {
  konata: "Konata",
  kagami: "Kagami",
  tsukasa: "Tsukasa",
  miyuki: "Miyuki",
};

/** Miyuki looks things up, Kagami edits, Tsukasa plans and talks, and Konata runs the rest. */
const GIRL_OF_VERB: Record<string, Girl> = {
  READ: "miyuki",
  FIND: "miyuki",
  LIST: "miyuki",
  WEB: "miyuki",
  GET: "miyuki",
  THINK: "miyuki",
  COMPACT: "miyuki",
  EDIT: "kagami",
  NEW: "kagami",
  DEL: "kagami",
  PLAN: "tsukasa",
  TASKS: "tsukasa",
  WRITE: "tsukasa",
  AGENT: "tsukasa",
};

export const girlOf = (verb: string | null): Girl =>
  verb === null ? "miyuki" : (GIRL_OF_VERB[verb] ?? "konata");

const WORDS: Record<string, readonly [past: string, present: string]> = {
  READ: ["Read", "Reading"],
  FIND: ["Searched for", "Searching for"],
  LIST: ["Listed", "Listing"],
  WEB: ["Looked up", "Looking up"],
  GET: ["Fetched", "Fetching"],
  EDIT: ["Edited", "Editing"],
  NEW: ["Created", "Creating"],
  DEL: ["Deleted", "Deleting"],
  RUN: ["Ran", "Running"],
  TEST: ["Tested with", "Testing with"],
  PLAN: ["Updated the", "Updating the"],
  AGENT: ["Called a helper for", "Waiting on a helper for"],
  OPEN: ["Opened", "Opening"],
  THINK: ["Thought it over", "Thinking it over"],
  WRITE: ["Wrote", "Writing to you"],
  COMPACT: ["Tidied the conversation", "Tidying the conversation"],
};

/** A failed command still ran, but a failed edit changed nothing, so it must not read "Edited". */
export const failedWords = (verb: string): string =>
  verb === "RUN" || verb === "TEST"
    ? verbWords(verb, false)
    : `Tried ${verbWords(verb, true).toLowerCase()}`;

export const verbWords = (verb: string, running: boolean): string =>
  (WORDS[verb] ?? ["Used", "Using"])[running ? 1 : 0];
