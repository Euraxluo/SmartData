## 2025-05-18 - Localized ARIA Labels
**Learning:** The application uses Chinese for all UI text and `title` tooltips. Adding English ARIA labels to icon-only buttons would create a mismatched experience for screen reader users.
**Action:** Always check the existing `title` attribute or UI context to determine the correct language (Chinese) for `aria-label` attributes. Do not default to English labels if the app is localized.

## 2025-05-18 - Visual Feedback for Async Actions
**Learning:** Users need immediate feedback for async actions like chat message sending. A disabled button alone is often interpreted as 'unresponsive' rather than 'working'.
**Action:** Always pair disabled states on action buttons with a visual loading indicator (spinner) for async operations.
