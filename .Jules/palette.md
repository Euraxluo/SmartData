## 2026-01-25 - [Custom Disclosure Accessibility]
**Learning:** The `InsightCard` component uses a clickable `div` as a disclosure widget but missed the `aria-expanded` state, making it opaque to screen readers. Custom interactive cards must explicitly manage this state.
**Action:** When creating toggleable cards, always pair the `onClick` handler with `aria-expanded` and ensure the container has `role="button"`.
