# Frontend/Backend Gap Analysis Report

## Summary
A comprehensive audit of the frontend (`App.tsx`, `components/`, `services/backendService.ts`) and backend (`backend/main.py`, routers) was conducted to identify missing connections or unimplemented features.

**Major Finding:** The **Entity Registry** feature is fully implemented in the backend but completely missing from the frontend.

## 1. Missing Frontend Implementation (Backend Exists)

### Eunomia Entity Registry
The backend contains a full CRUD implementation for managing entities (Principals/Resources), but the frontend has no interface to access it.

*   **Backend Status:**
    *   Router: `backend/eunomia/fetchers/registry/router.py`
    *   Endpoints:
        *   `GET /api/eunomia/admin/fetchers/registry/entities`
        *   `POST /api/eunomia/admin/fetchers/registry/entities`
        *   `GET /api/eunomia/admin/fetchers/registry/entities/{uri}`
        *   `PUT /api/eunomia/admin/fetchers/registry/entities/{uri}`
        *   `DELETE /api/eunomia/admin/fetchers/registry/entities/{uri}`
    *   Note: Mounted via `FetcherFactory` in `backend/eunomia/api/routers.py`.

*   **Frontend Status:**
    *   `services/backendService.ts`: Missing methods `getEntities`, `createEntity`, `updateEntity`, `deleteEntity`.
    *   `components/ComplianceView.tsx`: Missing "Entities" tab (referenced in design memory). Currently only has "Check", "Simulator", and "Policies".

## 2. Implementation Notes / Minor Gaps

### Compliance Check (Audit)
*   **Status:** Connected but Static.
*   **Detail:** The `runComplianceCheck` method in `backendService.ts` successfully calls the backend `/api/eunomia/check/bulk` endpoint. However, the *payload* (the list of scenarios to check) is hardcoded in the frontend service. It does not fetch scenarios from a database or allow user input for the bulk check (unlike the Simulator, which is fully dynamic).

## 3. Verified Features (Synced)
The following features are correctly implemented on both sides:

*   **Agent Chat:** `POST /api/v1/chat/completions` (Supports streaming & simulation).
*   **Feedback:** `POST/GET /api/feedback`.
*   **Subscriptions:** `POST/GET/DELETE /api/subscriptions`.
*   **Skills:** `CRUD /api/skills`.
*   **Data Catalog:**
    *   Table Listing & Sampling (`/api/datasources/tables`, `/sample`).
    *   Metadata Management (`/api/datasources/metadata`, `/generate`).
*   **Policy Management:** `CRUD /api/eunomia/admin/policies`.

## Recommendation
1.  **Implement Entity Registry UI:** Add an "Entities" tab to `ComplianceView.tsx` and implement the corresponding methods in `backendService.ts`.
2.  **Refine Compliance Check:** Consider allowing the "Audit" view to pull scenarios from a real source or the Entity Registry in the future.
