# Screenshot gallery

The [project README](../../README.md) shows four desktop views and three phone views captured from the app. The images use the checked-in data.

## Refresh the PNGs

1. Install dependencies with `npm ci` and the browser with `npx playwright install chromium`.
2. Run `npm run build` and `npm start` from the repository root.
3. In another terminal, run `npm run docs:screenshots`. The default URL is `http://127.0.0.1:3000`. Set `APP_BASE_URL` to use a different server.
4. Review [the capture targets](../../scripts/capture-readme-screenshots.ts) and the rendered files. Each `readme-*.png` must appear as a Markdown image in the root README. Run `npm run audit:queue` before committing.

The [opening demo](./launch-study.webp) is a separate animated capture of the launch chart. It shows the scroll transition and selection of GTA V, IV and VI. Refresh it when the opening scene or launch figures change.
