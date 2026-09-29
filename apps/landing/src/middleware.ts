import { sequence } from "astro:middleware";
import { auth } from "./lib/connect";
import { earlyHints } from "./lib/early-hints";

export const onRequest = sequence(auth.middleware, earlyHints);
