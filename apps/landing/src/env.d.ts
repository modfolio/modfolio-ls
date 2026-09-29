/// <reference types="astro/client" />

declare namespace App {
	// `extends Record<string, unknown>` — SDK 미들웨어의 context 타입(AstroContext.locals)과 맞춘다.
	// app 의 env.d.ts 와 같은 모양이다. 없으면 `sequence(auth.middleware, …)` 가 타입 오류다.
	interface Locals extends Record<string, unknown> {
		user: import("@modfolio/connect-sdk/astro").ConnectUser | null;
	}
}
