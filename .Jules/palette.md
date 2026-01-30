## 2025-05-18 - Localized ARIA Labels
**Learning:** The application uses Chinese for all UI text and `title` tooltips. Adding English ARIA labels to icon-only buttons would create a mismatched experience for screen reader users.
**Action:** Always check the existing `title` attribute or UI context to determine the correct language (Chinese) for `aria-label` attributes. Do not default to English labels if the app is localized.

## 2025-05-19 - Interactive Card Accessibility
**Learning:** Making an entire card `role="button"` creates invalid HTML when the card contains other interactive elements (like feedback buttons). This confuses screen readers.
**Action:** Refactor interactive cards to have a distinct toggle button (e.g., the header) and place secondary actions (like buttons/links) outside that toggle button, but visually within the card container.
