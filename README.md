# 포트폴리오 방문하기: [portfolio.seheon.kr](https://portfolio.seheon.kr)

## 기술 스택

![TypeScript](https://img.shields.io/badge/typescript-black?style=for-the-badge&logo=typescript)
![Next.js](https://img.shields.io/badge/nextjs-black?style=for-the-badge&logo=next.js)
![Tailwind CSS](https://img.shields.io/badge/tailwind%20css-black?style=for-the-badge&logo=tailwindcss)

---

## 로컬 개발

Node.js 22와 pnpm 10이 필요합니다. pnpm 버전은 `package.json`에 정의되어 있습니다.

```sh
pnpm install --frozen-lockfile
pnpm dev                # 개발 서버 실행
pnpm build              # out/ 디렉터리에 정적 사이트 생성
pnpm exec serve out     # 빌드된 사이트 미리보기: http://localhost:3000 (먼저 pnpm build를 실행하세요)
pnpm exec playwright install chromium   # 브라우저 테스트용 Chromium 설치 (한 번만)
pnpm test:e2e           # out/을 서빙하고 브라우저 테스트 실행 (먼저 pnpm build를 실행하세요)
```

이 사이트는 하나의 페이지로 구성된 정적 Next.js 사이트입니다. `next.config.mjs`에서 `output: "export"`를 설정하고, 이미지는 최적화하지 않고 그대로 제공합니다.

---

## CI / CD

이 사이트는 GitHub Pages에서 호스팅합니다. 워크플로는 `.github/workflows/build.yml`입니다.

### 풀 리퀘스트

- `build` 작업은 `pnpm build`로 정적 사이트를 빌드하고, Chromium을 설치한 뒤 `e2e/`의 브라우저 테스트를 실행합니다.
- 빌드나 브라우저 테스트가 실패하면 작업도 실패합니다. `build`는 유일한 필수 체크입니다.
- 풀 리퀘스트에서는 아무것도 업로드하거나 배포하지 않습니다.

### main 푸시

- `build` 작업은 같은 단계를 수행한 뒤, `out/`을 `github-pages-<run attempt>` 이름의 Pages 아티팩트로 업로드합니다.
- `deploy` 작업은 `build`가 성공한 뒤에만 실행됩니다. `actions/deploy-pages`로 이 아티팩트를 `github-pages` 환경에 배포합니다.
- Pages 쓰기 권한과 OIDC 권한은 `deploy` 작업에만 부여됩니다.
- 배포는 한 번에 하나씩, 순서대로 실행됩니다. 이전 실행을 다시 실행하면 그 이전 커밋이 배포되며, 이것이 롤백 방법입니다.

### 수동 실행

Actions 탭에서 **Run workflow**를 눌러 워크플로를 실행합니다. `main`에서 수동으로 실행하면 푸시와 같은 방식으로 빌드, 테스트, 배포가 진행됩니다.

### 호스팅

- 사용자 지정 도메인 `portfolio.seheon.kr`은 저장소의 Pages 설정에 연결되어 있습니다.
- HTTPS가 강제 적용됩니다.
