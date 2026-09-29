import { defineMiddleware } from "astro:middleware";
import { fontPreloads, fontsCssHref } from "../fonts-href";

/**
 * HTML 응답에 `Link: rel=preload` 헤더를 단다 — Cloudflare Early Hints(존 설정 on) 의 재료다.
 *
 * Early Hints 는 응답에 `Link` 헤더가 있어야 동작한다: Cloudflare 가 그 헤더를 기억했다가 다음
 * 요청부터 워커가 HTML 을 만들기 **전에** 103 으로 먼저 보낸다. 그래서 브라우저가 폰트 CSS 와
 * 첫 화면 얼굴을 HTML 을 기다리지 않고 받기 시작한다. 값은 `bun run fonts` 가 만든
 * `fonts-href.ts` 에서 온다 — 파일 이름이 내용 해시라 폰트를 다시 만들면 헤더도 같이 바뀐다.
 */
const LINK = [
	`<${fontsCssHref}>; rel=preload; as=style`,
	...fontPreloads.map(
		(href) => `<${href}>; rel=preload; as=font; type="font/woff2"; crossorigin`,
	),
].join(", ");

export const earlyHints = defineMiddleware(async (context, next) => {
	const response = await next();
	const type = response.headers.get("content-type") ?? "";
	// `/auth/*` 는 Connect 로 넘어가는 로딩창이다 — 이 앱의 폰트를 미리 받을 이유가 없다.
	if (
		response.status !== 200 ||
		!type.includes("text/html") ||
		context.url.pathname.startsWith("/auth/")
	)
		return response;
	try {
		response.headers.append("Link", LINK);
		return response;
	} catch {
		// 불변 헤더(예: fetch 로 받은 응답)면 복사본에 단다.
		const copy = new Response(response.body, response);
		copy.headers.append("Link", LINK);
		return copy;
	}
});
