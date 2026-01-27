## 2025-05-18 - Localized ARIA Labels
**Learning:** The application uses Chinese for all UI text and `title` tooltips. Adding English ARIA labels to icon-only buttons would create a mismatched experience for screen reader users.
**Action:** Always check the existing `title` attribute or UI context to determine the correct language (Chinese) for `aria-label` attributes. Do not default to English labels if the app is localized.

## 2025-05-18 - Missing Project Scripts
**Learning:** The repository lacks standard `test` and `lint` scripts in `package.json`, despite having tests in `tests/`.
**Action:** When verifying changes, rely on `pnpm build` for static analysis and compilation checks. For specific component testing, check if `playwright` or `vitest` needs to be invoked directly via `npx` or `pnpm exec`.
