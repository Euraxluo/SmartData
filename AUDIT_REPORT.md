# Frontend-Backend Functionality Audit Report

This document details the alignment between frontend and backend features, identifying any gaps where functionality exists in one but not the other.

## 1. Feature Matrix

| Feature Domain | Backend API | Frontend Service (`backendService.ts`) | Status |
| :--- | :--- | :--- | :--- |
| **Chat / Agent** | `POST /api/v1/chat/completions` (Active) | `sendMessageStream` | ✅ Aligned |
| **Feedback** | `POST /api/feedback`, `GET /api/feedback` | `sendFeedback`, `getFeedbackList` | ✅ Aligned |
| **Subscriptions** | `GET`, `POST`, `DELETE` `/api/subscriptions` | `getSubscriptions`, `saveSubscription`, `deleteSubscription` | ✅ Aligned |
| **Insights** | `GET /api/insights` | `getInsights` | ✅ Aligned |
| **Skills** | `GET`, `POST`, `PUT`, `DELETE` `/api/skills` | `getSkills`, `createSkill`, `updateSkill`, `deleteSkill` | ✅ Aligned |
| **Data Catalog** | `/api/datasources/...` (Tables, Metadata, Sample, Generate) | `getTables`, `getTableMetadata`, `saveTableMetadata`, `generateTableMetadata`, `getTableSample` | ✅ Aligned |
| **Compliance (Check)** | `/api/eunomia/check`, `/api/eunomia/check/bulk` | `runSingleComplianceCheck`, `runComplianceCheck` | ✅ Aligned |
| **Compliance (Policies)** | `/api/eunomia/admin/policies`, `/api/eunomia/admin/policies/simple` | `getPolicies`, `deletePolicy`, `createSimplePolicy` | ✅ Aligned |
| **Entity Registry** | `/api/eunomia/admin/fetchers/registry/entities` (Active) | **MISSING** | ❌ **GAP IDENTIFIED** |
| **Passport Fetcher** | `/api/eunomia/admin/fetchers/passport/...` (Inactive) | **MISSING** | ⚠️ Inactive in Config |

## 2. Identified Gaps

### 2.1. Critical Gap: Entity Registry
The backend has a fully functional **Entity Registry** fetcher (`backend/eunomia/fetchers/registry/`) which exposes the following endpoints via `backend/eunomia/admin/fetchers/registry/router.py`:

*   `GET /api/eunomia/admin/fetchers/registry/entities` - List entities
*   `GET /api/eunomia/admin/fetchers/registry/entities/$count` - Count entities
*   `POST /api/eunomia/admin/fetchers/registry/entities` - Create entity
*   `GET /api/eunomia/admin/fetchers/registry/entities/{uri}` - Get entity details
*   `PUT /api/eunomia/admin/fetchers/registry/entities/{uri}` - Update entity
*   `DELETE /api/eunomia/admin/fetchers/registry/entities/{uri}` - Delete entity

**Frontend Status:**
There are no corresponding methods in `services/backendService.ts` to interact with these endpoints, and no UI components in the frontend to manage Entities (Principals/Resources). This functionality is completely inaccessible from the UI.

### 2.2. Minor Gap: Passport Fetcher
The backend code contains a `passport` fetcher implementation (`backend/eunomia/fetchers/passport/`). However, it is currently **commented out** or omitted from the `FETCHERS` configuration in `backend/eunomia/config.py`. As such, its absence in the frontend is expected and correct.

## 3. Recommendation
To close the critical gap, the following steps are recommended:
1.  Update `services/backendService.ts` to include methods for `getEntities`, `createEntity`, `updateEntity`, and `deleteEntity`.
2.  Implement a new Frontend View (e.g., `EntityRegistryView`) or extend the existing `ComplianceView` to allow users to manage Principals and Resources.
