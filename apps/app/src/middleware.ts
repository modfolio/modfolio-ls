import { sequence } from "astro:middleware";
import { auth } from "./lib/connect";
import { earlyHints } from "./lib/early-hints";

/**
 * 익명 방문자를 로그인으로 보내는 일은 SDK 의 `protectedPaths` 가 한다(`lib/connect.ts`).
 *
 * 2026-09-30 까지는 이 파일에 앱 자체 가드가 있었다 — `next()` 로 페이지를 먼저 그린 뒤
 * 익명이면 `/auth/login` 으로 302. 그래서 첫 방문이 `/` → 302 `/auth/login` → 로그인 화면
 * → Connect 로 한 홉이 더 있었다. SDK 10.15.0 은 보호 경로의 문서 내비게이션에서 로그인을
 * **그 자리에서** 시작한다(200 로딩창 + 흐름 쿠키가 한 응답에) — 홉 하나와 버려지던 렌더가 없다.
 * fetch·폼 POST 같은 비-문서 요청은 여전히 302 `/auth/login?returnTo=…&prompt=none` 이다.
 *
 * 공개여야 하는 경로는 SDK 가 먼저 빼 준다: `/auth/*` 와 함대 공통 어휘
 * (`/.well-known/` — Connect 가 이 앱의 로그인 화면을 칠하려고 가져가는 브랜드 문서,
 * `/api/webhooks/`). 2026-08-08 에 `/.well-known/modfolio-brand.json` 이 302 되던 사건이
 * 이 목록을 SDK 한 곳에 둔 이유다.
 */
export const onRequest = sequence(auth.middleware, earlyHints);
