# Audit Report - Frontend/Backend Functional Analysis

**Date:** October 26, 2023
**Status:** Gap Identified

## Executive Summary
A comprehensive review of the frontend (`App.tsx`, `backendService.ts`, `ComplianceView.tsx`) and backend (`backend/`) codebases was conducted to identify functional discrepancies.

**Result:** A significant gap was identified in the **Eunomia Entity Registry**. While the backend fully supports Entity (Principal/Resource) management, the frontend lacks any user interface to utilize these features. All other major features appear to be correctly aligned.

## Gap Analysis

### 1. Entity Registry (Critical Gap)
*   **Backend Status:** Fully Implemented & Active.
    *   **Location:** `backend/eunomia/fetchers/registry/`
    *   **Router:** `registry_router_factory` in `router.py` exposes `GET`, `POST`, `PUT`, `DELETE` for `/entities`.
    *   **Configuration:** Enabled in `backend/eunomia/config.py` under `FETCHERS`.
*   **Frontend Status:** Missing.
    *   **Service Layer:** `services/backendService.ts` contains no methods to interact with the `/api/eunomia/admin/fetchers/registry/entities` endpoints.
    *   **UI Layer:** `components/ComplianceView.tsx` focuses solely on "Checks", "Simulation", and "Policies". There is no tab or view to list, add, or edit Principals and Resources.
*   **Impact:** Users cannot manage the inventory of entities (users, data assets) that the Policy Engine uses for compliance checks. The system is currently limited to abstract simulation or requires direct database manipulation.

### 2. Policy Management (Verified)
*   **Concern:** A potential discrepancy was noted regarding the `createSimplePolicy` endpoint signature (Query Param vs Body).
*   **Finding:**
    *   **Backend:** `backend/eunomia/engine/router.py` defines `create_simple_policy` taking `name: str` (Query Param) and `request: CheckRequest` (Body).
    *   **Frontend:** `services/backendService.ts` correctly constructs the URL with the query parameter: `/simple?name=${encodeURIComponent(name)}` and sends the payload in the body.
*   **Status:** **Correctly Implemented.**

### 3. Other Features (Verified)
The following features were reviewed and found to have matching Frontend UI and Backend API endpoints:
*   **Chat / Agent:** `ChatWidget` -> `backendService.sendMessageStream` -> `/api/v1/chat/completions`.
*   **Feedback:** `FeedbackView` -> `backendService.sendFeedback` -> `/api/feedback`.
*   **Subscriptions:** `AlertsView` -> `backendService.getSubscriptions` -> `/api/subscriptions`.
*   **Skills:** `SkillsView` -> `backendService.getSkills` -> `/api/skills`.
*   **Data Catalog:** `DataCatalogView` -> `backendService.getTables` -> `/api/datasources`.

## Recommendations

To close the functional gap, the following steps are recommended:

1.  **Update `backendService.ts`:**
    *   Add `getEntities(offset, limit)`, `createEntity(entity)`, `deleteEntity(uri)`, `updateEntity(uri, entity)` methods pointing to `/api/eunomia/admin/fetchers/registry/entities`.

2.  **Update `ComplianceView.tsx`:**
    *   Add a new tab "Registry" (or "Entities").
    *   Implement a table to display Principals and Resources.
    *   Implement a form/modal to register new Entities.

3.  **Authentication (Note):**
    *   The Entity Registry is under the `/admin` path which may require `ADMIN_API_KEY` if `ADMIN_AUTHN_REQUIRED` is enabled (currently `False` by default). Ensure frontend handles potential 401s if this config changes.
