## 2025-05-18 - Localized ARIA Labels
**Learning:** The application uses Chinese for all UI text and `title` tooltips. Adding English ARIA labels to icon-only buttons would create a mismatched experience for screen reader users.
**Action:** Always check the existing `title` attribute or UI context to determine the correct language (Chinese) for `aria-label` attributes. Do not default to English labels if the app is localized.

## 2025-05-18 - Loading State Feedback
**Learning:** Users lack immediate visual feedback when the AI is processing a query, leading to uncertainty.
**Action:** Always implement a loading spinner (e.g., `Loader2` from `lucide-react`) within the primary action button for async operations, and update `aria-label` to reflect the "processing" state.

## 2025-05-18 - Toggle Button State
**Learning:** Feedback buttons (Like/Dislike) act as toggles but lacked programmatic state indication for screen readers.
**Action:** Use `aria-pressed={isActive}` on icon-only buttons that function as toggles, even if they are part of a mutually exclusive group (like radio buttons implemented as buttons).
