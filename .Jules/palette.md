## 2025-05-18 - Localized ARIA Labels
**Learning:** The application uses Chinese for all UI text and `title` tooltips. Adding English ARIA labels to icon-only buttons would create a mismatched experience for screen reader users.
**Action:** Always check the existing `title` attribute or UI context to determine the correct language (Chinese) for `aria-label` attributes. Do not default to English labels if the app is localized.

## 2026-02-04 - Keyboard Support for Div Buttons
**Learning:** When using a `div` as a button (with `role="button"`), binding `Space` key to the `onKeyDown` handler triggers a page scroll by default in many browsers.
**Action:** Always call `e.preventDefault()` when handling the `Space` key in `onKeyDown` events for custom button elements.
