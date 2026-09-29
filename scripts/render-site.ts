/**
 * scripts/render-site.ts — SSR 앱의 정적 라우트를 HTML 로 떠서 폰트 페이지 서브셋의 입력으로 준다.
 *
 *     bun scripts/render-site.ts <앱-디렉터리> <출력-디렉터리>
 *
 * 왜: `@modfolio/fonts` 의 `--site` 는 빌드된 HTML 을 읽는다. 이 repo 의 랜딩은 `output: "server"` 라
 * 빌드 산출물에 HTML 이 없다. 프리렌더로 바꾸면 미들웨어(로그인 사용자 → life 리디렉트 · 같은 사이트
 * 빠른 로그인 · 사용자별 Nav)가 요청 시점에 돌지 않아 동작이 바뀐다. 그래서 동작은 그대로 두고,
 * 빌드된 워커를 `astro preview` 로 띄워 익명 방문자가 받는 HTML 을 그대로 받아 적는다.
 *
 * - 라우트 = `src/pages/**\/*.astro` 중 동적 세그먼트(`[...]`)가 없는 것. `.ts` 엔드포인트는 HTML 이 아니라 뺀다.
 * - 포트는 요청값을 믿지 않는다 — preview 가 찍은 주소를 읽는다(형제 세션이 포트를 쥐고 있을 수 있다).
 * - 한 라우트라도 200 이 아니면 exit 2(판정 불능). 빈 입력으로 서브셋을 만들면 글자가 빠진 폰트가 된다.
 */
import {
	mkdirSync,
	readdirSync,
	rmSync,
	statSync,
	writeFileSync,
} from "node:fs";
import { join, relative, resolve } from "node:path";

const [appArg, outArg] = process.argv.slice(2);
if (!appArg || !outArg) {
	console.error(
		"사용: bun scripts/render-site.ts <앱-디렉터리> <출력-디렉터리>",
	);
	process.exit(2);
}
const appDir = resolve(appArg);
const outDir = resolve(outArg);
const pagesDir = join(appDir, "src/pages");

function walk(dir: string): string[] {
	return readdirSync(dir).flatMap((name) => {
		const p = join(dir, name);
		return statSync(p).isDirectory() ? walk(p) : [p];
	});
}

const routes = walk(pagesDir)
	.filter((p) => p.endsWith(".astro") && !p.includes("["))
	.map((p) => {
		const rel = relative(pagesDir, p).replace(/\.astro$/, "");
		const route = rel === "index" ? "" : rel.replace(/\/index$/, "");
		return `/${route}`;
	})
	.sort();

if (routes.length === 0) {
	console.error(`✗ ${pagesDir} 에 정적 라우트가 0개 — 판정 불능`);
	process.exit(2);
}

const astroBin = join(appDir, "node_modules/.bin/astro");
const proc = Bun.spawn([astroBin, "preview", "--port", "4399"], {
	cwd: appDir,
	stdin: "ignore",
	stdout: "pipe",
	stderr: "pipe",
});

async function readOrigin(): Promise<string> {
	const reader = proc.stdout.getReader();
	const decoder = new TextDecoder();
	let buf = "";
	const deadline = Date.now() + 60_000;
	while (Date.now() < deadline) {
		const { value, done } = await reader.read();
		if (done) break;
		buf += decoder.decode(value);
		const m = buf.match(/http:\/\/(?:localhost|127\.0\.0\.1):\d+/);
		if (m) {
			reader.releaseLock();
			return m[0];
		}
	}
	throw new Error(`astro preview 가 주소를 내지 않았다:\n${buf}`);
}

let exitCode = 0;
try {
	const origin = await readOrigin();
	rmSync(outDir, { recursive: true, force: true });
	for (const route of routes) {
		const res = await fetch(`${origin}${route}`, { redirect: "manual" });
		// Astro 의 오류 페이지(src/pages/404.astro · 500.astro)는 그 상태 코드로 온다 — 그것도 방문자가
		// 보는 HTML 이라 글자를 싣는다. 나머지 라우트는 200 이어야 한다.
		const expected = route === "/404" ? 404 : route === "/500" ? 500 : 200;
		if (res.status !== expected) {
			console.error(`✗ ${route} → ${res.status}(기대 ${expected}) — 판정 불능`);
			exitCode = 2;
			continue;
		}
		// 상태 코드만으로는 «그 페이지가 그려졌다» 와 «서버가 죽었다»(특히 /500)를 못 가른다 —
		// 렌더된 HTML 문서인지 본다. 아니면 그 글자로 서브셋을 만들 수 없으니 판정 불능.
		const body = await res.text();
		const type = res.headers.get("content-type") ?? "";
		if (!type.includes("text/html") || !/<html[\s>]/i.test(body)) {
			console.error(
				`✗ ${route} → ${res.status} 인데 HTML 문서가 아니다(${type || "content-type 없음"}) — 판정 불능`,
			);
			exitCode = 2;
			continue;
		}
		const file = join(outDir, route, "index.html");
		mkdirSync(join(outDir, route), { recursive: true });
		writeFileSync(file, body);
		console.log(`✓ ${route} → ${relative(process.cwd(), file)}`);
	}
} catch (err) {
	console.error(`✗ ${err instanceof Error ? err.message : String(err)}`);
	exitCode = 2;
} finally {
	proc.kill();
	await proc.exited;
}
process.exit(exitCode);
