# Frontend-Backend Integration Audit Report

**Date:** October 26, 2023
**Scope:** Full Codebase Audit (Backend APIs vs. Frontend UI/Service)

## Executive Summary
The application demonstrates a high degree of alignment between the Python backend (FastAPI) and the React frontend. Core features such as Chat, Insights, Subscriptions, and Data Catalog are fully integrated.

**Critical Finding:** A significant gap exists in the **Entity Registry** module. The backend has a fully functional, enabled API for managing Principals and Resources, but the frontend lacks the corresponding UI and service methods to interact with it.

## 1. Identified Gaps

### 🔴 Critical: Entity Registry (Eunomia)
*   **Backend Status:** Active & Enabled.
    *   **Fetcher Config:** `backend/eunomia/config.py` enables `"registry"`.
    *   **Router:** `backend/eunomia/fetchers/registry/router.py` exposes full CRUD endpoints.
    *   **Base URL:** `/api/eunomia/admin/fetchers/registry`
*   **Frontend Status:** Missing.
    *   **UI:** `ComplianceView.tsx` has tabs for Check, Simulator, and Policies, but **no Registry tab**.
    *   **Service:** `backendService.ts` contains no methods to fetch, create, or update entities.
*   **Impact:** Users cannot manage the "Principals" (Users/Roles) and "Resources" (Data/Docs) used in the Compliance Simulator, forcing them to manually type URIs instead of selecting from a registry.

### 🟡 Info: Passport Fetcher
*   **Backend Status:** Inactive / Disabled.
    *   Code exists in `backend/eunomia/fetchers/passport`, but it is **not** included in the `FETCHERS` config in `backend/eunomia/config.py`.
*   **Frontend Status:** Missing (Expected).
*   **Impact:** None (Feature is effectively dormant).

### 🟢 Minor: Policy Engine
*   **Backend Status:** Exposes `POST /api/eunomia/admin/policies` (Raw Policy Creation).
*   **Frontend Status:** Uses `POST /api/eunomia/admin/policies/simple` (Simple Policy Creation).
*   **Impact:** Negligible. The "Simple" endpoint covers the current UI requirements.

## 2. Integration Matrix

| Feature | Backend Module | Frontend Component | Status |
| :--- | :--- | :--- | :--- |
| **Chat / Agent** | `backend/agent/router.py` | `ChatWidget.tsx` | ✅ Integrated |
| **Insights** | `backend/insights/router.py` | `InsightCard.tsx` | ✅ Integrated |
| **Subscriptions** | `backend/subscriptions` | `SubscriptionCard.tsx` | ✅ Integrated |
| **Feedback** | `backend/feedback` | `FeedbackView.tsx` | ✅ Integrated |
| **Data Catalog** | `backend/datasources` | `DataCatalogView.tsx` | ✅ Integrated |
| **Compliance Audit** | `backend/eunomia/engine` | `ComplianceView.tsx` (Check Tab) | ✅ Integrated |
| **Policy Mgmt** | `backend/eunomia/engine` | `ComplianceView.tsx` (Policies Tab) | ✅ Integrated |
| **Entity Registry** | `backend/eunomia/registry` | **Missing** | ❌ **Missing** |
| **Skills** | `backend/skills` | `SkillsView.tsx` | ✅ Integrated |

## 3. Implementation Recommendations

To close the critical gap, the following work is required:

1.  **Update `services/backendService.ts`**:
    Add methods to consume the Registry API:
    *   `getEntities(offset, limit)` -> `GET /api/eunomia/admin/fetchers/registry/entities`
    *   `createEntity(entity)` -> `POST /api/eunomia/admin/fetchers/registry/entities`
    *   `updateEntity(uri, entity)` -> `PUT /api/eunomia/admin/fetchers/registry/entities/{uri}`
    *   `deleteEntity(uri)` -> `DELETE /api/eunomia/admin/fetchers/registry/entities/{uri}`

2.  **Update `ComplianceView.tsx`**:
    *   Add a new tab: **"Registry"** (or "Entities").
    *   Implement a data table to list Principals and Resources.
    *   Implement a form/modal to Add/Edit entities.

3.  **Update Simulator**:
    *   Modify the "Simulator" tab in `ComplianceView.tsx` to allow selecting Principals/Resources from the Registry instead of manual text input.
