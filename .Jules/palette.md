## 2025-05-18 - Localized ARIA Labels
**Learning:** The application uses Chinese for all UI text and `title` tooltips. Adding English ARIA labels to icon-only buttons would create a mismatched experience for screen reader users.
**Action:** Always check the existing `title` attribute or UI context to determine the correct language (Chinese) for `aria-label` attributes. Do not default to English labels if the app is localized.

## 2025-05-18 - ARIA Label Precision
**Learning:** When using Playwright's `get_by_label` with localized text (e.g., Chinese), short labels like '关闭' can match longer labels like '关闭菜单' if `exact=True` is not specified, causing strict mode violations.
**Action:** Use `exact=True` in Playwright tests when verifying labels that might be substrings of others, or ensure distinct naming.
