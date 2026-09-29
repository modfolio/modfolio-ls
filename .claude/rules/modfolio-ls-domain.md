# modfolio-ls 도메인 — 옛 `CLAUDE.md` 의 repo 소유 구간 (원문 그대로)

> frontmatter 없음 = 항상 로드. 2026-09-30 fleet-4 에서 `.modfolio/context/CLAUDE.md` 의
> ECOSYSTEM_END 뒤 구간 중 이 repo 고유의 것(품질 게이트 명령 · 불변 원칙 · Paper.design 워크플로우)만
> 원문 그대로 옮겼다(MODFOLIO.md §Context map). 옛 공급자별 정책(Context Rot · 스킬/에이전트 목록 ·
> Model Routing · Self-Learning)은 은퇴한 정책이라 옮기지 않았다 — 원문은 `.modfolio/context/` 에 보존.
> 게이트는 이제 `bun run gate:quick` · `gate:full` 이 정본이고 `quality:all` 은 그 한 단계다.

## Quality Gate (필수)

모든 작업 완료 후 반드시 실행. 통과하지 않으면 commit 불가:

```bash
bun run quality:all
```

| Command | Description |
|---------|-------------|
| `bun run check` | Biome lint + format 검사 |
| `bun run check:fix` | Biome 자동 수정 |
| `bun run typecheck` | TypeScript strict mode 검사 (landing) |
| `bun run typecheck:app` | TypeScript strict mode 검사 (app) |
| `bun run quality:all` | 전체 품질 검사 (check + typecheck) |

## 불변 원칙

> 생태계 공통 원칙은 `~/.claude/CLAUDE.md`에 정의. 아래는 이 레포 전용 규칙.

- **Astro 정본 원칙**: 소스코드가 정본(source of truth). Paper/Figma 캔버스는 의도 전달용
- **디자인 토큰 우선**: 하드코딩 색상/spacing 금지 → CSS 변수 필수
- **하위 앱 독립성**: KeepNBuild, Worthee는 각자 독립 디자인 시스템. 포탈은 연결만 제공

> **안 되는 것만 명시하고, 나머지는 다 된다.**

## Paper.design 워크플로우

이 프로젝트는 Paper.design MCP를 통해 비주얼 디자인 이터레이션을 수행한다.

### 코드 → Paper (푸시)
1. 컴포넌트를 구현한 후, `write_html`로 Paper 캔버스에 푸시
2. 전체 페이지가 아닌 개별 컴포넌트/섹션 단위로 푸시할 것
3. 아트보드 이름은 컴포넌트 이름과 일치시킬 것

### Paper → 코드 (풀)
1. 사용자가 Paper에서 비주얼 수정 후 "반영해줘"라고 요청하면:
2. `get_jsx`로 수정된 구조 확인
3. `get_computed_styles`로 변경된 스타일 값 확인
4. 변경사항을 코드에 반영

### 주의사항
- Paper 캔버스의 HTML/CSS는 참조용이며, 프로젝트 소스코드가 정본(source of truth)
- Paper에서의 수정은 "의도 전달"이지 코드 직접 반영이 아님
- 스타일 변경 시 디자인 토큰/변수 체계가 있다면 토큰 값을 우선 적용
