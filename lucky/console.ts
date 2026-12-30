/** Off in tests, which check the stock theme and layout this skin replaces. */
export const LUCKY_CONSOLE: boolean = import.meta.env.MODE !== "test";

/** The name on your own posts, set at build time. */
export const LUCKY_OPERATOR: string = import.meta.env.VITE_LUCKY_OPERATOR?.trim() || "You";
