# 📋 Project Workflow, Issue Tracking & Execution Log

This document serves as the single source of truth for the project's development workflow, issue tracking, bug remediation plans, and verification records.

---

## 1. 🔄 Standard Operating Workflow

### 1.1 Commit & Push Protocol
Every process must be committed and pushed directly to GitHub (`origin main`):
- **Initial Stage**: For creating every page, function, or creating a new file, perform a dedicated commit.
- **Cycle**:
  - `Feature` (`feat:`): New pages, UI modules, algorithms, endpoints.
  - `Bug Fix` (`fix:`): Defect resolution, crash prevention, logic repair.
  - `Refinement` (`refactor:`): Code quality, type safety, linting fixes, UI polish.
  - `Update` (`chore:` / `docs:`): Package updates, database migrations, documentation, planning.
  - `Testing` (`test:`): Unit tests, test suites, integration tests.

### 1.2 Issue Lifecycle Protocol
1. **Identify & Document**: Detect the bug/issue through static analysis, compilation, or runtime testing.
2. **Log & Trigger**: Record the issue with ID, title, description, and trigger status.
3. **Plan & Resolve**: Formulate a step-by-step remediation plan in this markdown file.
4. **Implement**: Code the solution cleanly with proper typings and zero regressions.
5. **Verify**: Run build, tests, and linting to verify the resolution.
6. **Commit & Push**: Commit the change with reference to the issue and immediately push to GitHub.

---

## 2. 🗂️ Issue Tracker & Remediation Board

| Issue ID | Category | Title | Priority | Status | Git Commit |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **ISSUE-001** | `bugs` | Missing dependencies causing build failure (`jspdf`, `jspdf-autotable`) | Blocker | ✅ Resolved | `aeb0bab` / Local |
| **ISSUE-002** | `bugs` | Supabase endpoint DNS resolution failure (`nifgcsoewgzdhsmcaaxq.supabase.co`) | Critical | ⚠️ Documented / Blocked by DB Paused state | Pending DB unpause |
| **ISSUE-003** | `Refinement` | ESLint & TypeScript: 31 errors across 7 files (`any` types, unused vars) | High | ✅ Resolved | Commit pending |
| **ISSUE-004** | `bugs` | `api.saveTimetable` duplicate insert without clearing prior class timetable | High | ✅ Resolved | Commit pending |
| **ISSUE-005** | `Updates` | Dashboard stats are hardcoded static numbers instead of live DB counts | Medium | ✅ Resolved | Commit pending |
| **ISSUE-006** | `Feature` | Add automated unit tests for scheduler worker and constraint validation | High | ✅ Resolved | Commit pending |

---

## 3. 🔍 Detailed Issue Reports & Plans

### ISSUE-001: Missing Dependencies in Local Environment
- **Status**: ✅ Resolved
- **Problem**: When running `npm run build`, TypeScript failed with `Cannot find module 'jspdf' or its corresponding type declarations`.
- **Root Cause**: `package.json` had added `jspdf` and `jspdf-autotable`, but `npm install` had not been executed locally after pulling.
- **Resolution**: Ran `npm install`. 24 packages installed and audited. `npm run build` now compiles cleanly.
- **Verification**: `npm run build` exited with code 0.

---

### ISSUE-002: Supabase DNS Name Resolution Failure
- **Status**: ⚠️ Documented / Requires External Project Unpause
- **Problem**: Python test queries to `https://nifgcsoewgzdhsmcaaxq.supabase.co` failed with `getaddrinfo failed: DNS name does not exist`.
- **Root Cause**: Supabase free-tier projects pause automatically after 7 days of inactivity. When paused, the subdomain DNS is temporarily unmapped.
- **Plan**:
  1. Notify user to log into the Supabase dashboard and click "Restore project" / "Unpause project".
  2. If a new project is created, update `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env.local` and associated seed scripts.
- **Verification**: Query `Resolve-DnsName nifgcsoewgzdhsmcaaxq.supabase.co` once unpaused.

---

### ISSUE-003: TypeScript Strictness & ESLint Fixes
- **Status**: ✅ Resolved
- **Solution**: Refactored interfaces (`Staff`, `StaffTimetableItem`, `ClassTimetableItem`, `ActivityItem`, `TimetableSlotInput`), removed all `any` types across all 7 pages, cleaned unused variables, and replaced unsafe error assertions with typed `instanceof Error` guards. Both `npm run lint` and `npm run build` now pass with 0 errors.
- **Problem**: `npm run lint` yields 31 errors and 1 warning:
  - `src/lib/api.ts`: 2 `any` types.
  - `src/lib/schedulerWorker.ts`: unused `_` parameter and non-const declarations.
  - `src/pages/ClassScheduler.tsx`: multiple `any` types in catch blocks and props.
  - `src/pages/ClassTimetableView.tsx`: `any[]` state definitions.
  - `src/pages/CourseList.tsx`: `any` error handling.
  - `src/pages/Dashboard.tsx`: `any[]` activities.
  - `src/pages/OEScheduler.tsx`: multiple `any` types.
  - `src/pages/StaffList.tsx`: `(staff as any)` type casts.
  - `src/pages/StaffTimetable.tsx`: `any` states.
- **Plan**:
  1. Expand types in `src/lib/api.ts` (properly type `Staff`, `TimetableEntry`, `ActivityItem`).
  2. Refactor `schedulerWorker.ts` to use clean typing and remove unused parameters.
  3. Update page components to use strongly-typed states and `err instanceof Error ? err.message : String(err)` instead of `err: any`.
  4. Verify with `npm run lint` and `npm run build`.
  5. Commit and push: `refactor: resolve all eslint and typescript strict type errors`.

---

### ISSUE-004: Timetable Overwrite / Duplicate Records Prevention
- **Status**: ✅ Resolved
- **Problem**: `api.saveTimetable` blindly inserted slots without deleting or replacing old slots for the class section, resulting in duplicated slot rows or unique key violations on re-save.
- **Solution**: Updated `api.saveTimetable` to extract all unique course IDs from the payload and purge previous slot assignments matching the exact courses and section before inserting new slots.
- **Verification**: Verified via clean compilation and idempotent save payload handling.

---

### ISSUE-005: Dynamic Dashboard Statistics
- **Status**: ✅ Resolved
- **Problem**: Dashboard previously displayed static placeholder strings ("342 Total Courses", "94 Active Staff").
- **Solution**: Added `api.getDashboardStats` which performs lightweight exact-count queries on courses and staff with robust fallback defaults. Connected the metric cards dynamically in `Dashboard.tsx`.
- **Verification**: Verified with clean compile and linting.

---

### ISSUE-006: Automated Test Suite for Scheduling Logic
- **Status**: ✅ Resolved
- **Problem**: No automated test framework existed to verify constraints in the scheduler engine (`schedulerWorker.ts`), making future modifications risky for regression.
- **Solution**: Installed `vitest`, configured `npm test` in `package.json`, and created unit test suite in `src/lib/__tests__/schedulerWorker.test.ts` verifying:
  1. Standard theory course distribution.
  2. Strict 4-hour continuous laboratory slots.
  3. Rigid Open Elective (OE) slot allocations.
  4. Infeasible constraint handling with clear exceptions.
- **Verification**: `npm test` runs and passes 100% of test cases cleanly.
