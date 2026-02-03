# Gap Analysis: Frontend vs Backend Functional Set

This document outlines the discrepancies identified between the Backend API implementation and the Frontend Application capabilities as of the current codebase state.

## 1. Critical Omissions

### Entity Registry Management (Eunomia)
*   **Backend Status:** Fully Implemented.
    *   **Location:** `backend/eunomia/fetchers/registry/`
    *   **Endpoints:** `GET/POST/PUT/DELETE` at `/api/eunomia/admin/fetchers/registry/entities`
    *   **Functionality:** Allows managing Principals (Users/Roles) and Resources (Data assets) along with their attributes for the policy engine.
*   **Frontend Status:** **Missing.**
    *   **UI:** No user interface exists to list, create, or edit entities.
    *   **Service:** `backendService.ts` lacks methods to interact with the registry endpoints.
    *   **Impact:** The `ComplianceView` Simulator relies on manual URI text entry. Users must memorize or guess URIs (e.g., `user:admin`) to test policies, leading to poor usability.

## 2. Functional Discrepancies

### Policy Creation Flexibility
*   **Backend Status:** Flexible.
    *   **Endpoint:** `POST /api/eunomia/admin/policies/simple`
    *   **Functionality:** Accepts arbitrary strings for `role`, `classification`, and `action` in the `CheckRequest` body.
*   **Frontend Status:** Restricted.
    *   **UI:** `ComplianceView` uses hardcoded dropdowns (e.g., Role: Admin/Analyst/Guest; Class: Public/Internal/Confidential).
    *   **Impact:** Users cannot create policies for custom roles or new data classifications without code changes in the frontend.

### Authentication & Security
*   **Backend Status:** Configurable.
    *   **Config:** `ADMIN_AUTHN_REQUIRED` defaults to `False`.
    *   **Mechanism:** Checks for `WAY-API-KEY` header if enabled.
*   **Frontend Status:** Unprepared.
    *   **Implementation:** `backendService.ts` does not include an API Key in request headers.
    *   **Impact:** If the backend administrator enables authentication (`ADMIN_AUTHN_REQUIRED=True`), the entire administrative frontend (Policy/Compliance) will immediately break.

## 3. Future/Planned Features (Backend Only)

### Passport Fetcher
*   **Backend Status:** Code Exists but Disabled.
    *   **Location:** `backend/eunomia/fetchers/passport/`
    *   **Functionality:** Issuing short-lived tokens/passports.
    *   **Config:** Not listed in `settings.FETCHERS`, so it is not loaded at runtime.
*   **Frontend Status:** Non-existent.
    *   No UI or service integration, which is expected as the feature is currently disabled on the backend.

## 4. Validated Integrations (Parity Achieved)

The following features were reviewed and found to be correctly connected:
*   **Chat & Agent:** `/v1/chat/completions` connected to `ChatWidget`.
*   **Subscriptions:** `/api/subscriptions` connected to `AlertsView` / `SubscriptionCard`.
*   **Insights:** `/api/insights` connected to `HomeView` / `InsightCard`.
*   **Feedback:** `/api/feedback` connected to `BackendService` and UI.
*   **Skills:** `/api/skills` connected to `SkillsView`.
*   **Data Catalog:** `/api/datasources` connected to `DataCatalogView`.
