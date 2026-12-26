# Visit my portfolio page: [portfolio.seheon.kr](https://portfolio.seheon.kr)

## Tech stack

![TypeScript](https://img.shields.io/badge/typescript-black?style=for-the-badge&logo=typescript)
![Next.js](https://img.shields.io/badge/nextjs-black?style=for-the-badge&logo=next.js)
![Tailwind CSS](https://img.shields.io/badge/tailwind%20css-black?style=for-the-badge&logo=tailwindcss)

---

## Local development

Requires Node.js 22 and pnpm 10 (the version in `package.json`).

```sh
pnpm install --frozen-lockfile
pnpm dev                # development server
pnpm build              # static site in out/
pnpm exec serve out     # preview the built site at http://localhost:3000 (run pnpm build first)
pnpm exec playwright install chromium   # once, for the browser test
pnpm test:e2e           # serves out/ and runs the browser test; run pnpm build first
```

The site is a single statically exported Next.js page. `next.config.mjs` sets `output: "export"` and serves images unoptimized.

---

## CI / CD

The site is hosted on GitHub Pages. The workflow is `.github/workflows/build.yml`.

### Pull requests

- The `build` job builds the static site with `pnpm build`, installs Chromium, and runs the browser test in `e2e/`.
- The job fails if the build or the browser test fails. `build` is the only required check.
- Nothing is uploaded and nothing is deployed from a pull request.

### Pushes to `main`

- The `build` job runs the same steps, then uploads `out/` as a Pages artifact named `github-pages-<run attempt>`.
- The `deploy` job runs only after `build` succeeds. It deploys that artifact with `actions/deploy-pages` to the `github-pages` environment.
- Pages write and OIDC permissions are granted only to the `deploy` job.
- Deployments run one at a time, in order. Re-running an older run deploys that older commit, which is how to roll back.

### Manual runs

Run the workflow from the Actions tab with **Run workflow**. A manual run on `main` builds, tests and deploys the same way as a push.

### Hosting

- The custom domain `portfolio.seheon.kr` is set in the repository's Pages settings.
- HTTPS is enforced.
