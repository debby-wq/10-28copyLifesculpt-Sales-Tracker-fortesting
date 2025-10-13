# Staff Commission & Payroll Tracking System

## Overview

A dashboard application designed to track staff sales commissions, hours worked, and payroll calculations. It manages biweekly payroll periods, automates commission tier calculations, tracks refunds, and provides comprehensive payroll summaries. The system aims to enhance productivity with a modern, data-centric interface, allowing both staff and administrators to monitor sales performance, log hours across various categories, manage refunds, and accurately calculate payroll with tiered commission structures.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend

The frontend is a single-page application built with React 18+ and TypeScript, using Vite for development and Wouter for routing. It utilizes Shadcn/UI (based on Radix UI) and Tailwind CSS for styling, featuring a dark mode default and a design focused on data clarity. State management is handled by TanStack Query for server state and React Hook Form with Zod for form validation. Key UI patterns include visual commission tracking, tabbed interfaces, data tables with inline editing, modal dialogs, and role-based views.

### Backend

The backend is an Express.js server developed with TypeScript, providing a RESTful API. It uses a session-based architecture with PostgreSQL for session storage. The architecture supports both development (with Vite middleware) and production environments (serving static files), incorporating middleware for logging and error handling.

### Data Storage

PostgreSQL is used as the database, accessed via the Neon serverless driver and Drizzle ORM for type-safe operations. The schema follows a schema-first approach, with a `Users` table and prepared models for sales, hours, refunds, and payroll data. Drizzle-Zod is integrated for runtime schema validation.

### Key Business Logic

The system incorporates a biweekly payroll period system with configurable start dates and paydate calculations. A tiered commission structure is implemented, allowing for base rates and threshold-based tier rates configurable per staff member. Data entry workflows are supported for sales, hours, inside sales, additional pay, and refunds. Payroll calculations combine hours, commissions, additional pay, and account for refund balances to generate comprehensive payroll summaries. Historical payroll period viewing with read-only forms is also supported. Location fields are standardized across all relevant data entry forms.

### Authentication and Authorization

Authentication is handled by Passport.js with a local strategy and scrypt password hashing, utilizing `express-session` with a PostgreSQL store for persistent sessions. Role-based access control is implemented, differentiating between staff and admin views, with ownership verification on data modification routes. User management includes admin-only user creation and password change functionalities with security measures.

## External Dependencies

-   **UI Component Libraries:** Radix UI, Shadcn/UI, Embla Carousel, CMDK, Lucide React.
-   **Development & Build Tools:** TypeScript, Vite, ESBuild, TSX, Drizzle Kit.
-   **Utility Libraries:** date-fns, class-variance-authority (CVA), clsx, tailwind-merge, Zod.
-   **Database:** PostgreSQL (via @neondatabase/serverless), Drizzle ORM.
-   **Authentication:** Passport.js, connect-pg-simple.

## Recent Changes

### October 13, 2025 - Manual Drag-and-Drop Sales Entry Sorting
- **Drag-and-Drop Interface**: Added manual sorting capability to sales entries table with visual drag handles (GripVertical icon)
- **Dynamic Running Totals**: Running total column automatically recalculates based on user's custom sort order
- **State Management**: Implemented `isManualSort` flag and `manuallySortedEntries` state to track custom ordering
- **Reset Functionality**: "Reset to Chronological" button appears when entries are manually sorted, restoring date-then-invoice order
- **Smart Reset Logic**: Manual sort state automatically resets when:
  - Staff member is changed
  - Payroll period is switched
  - Entries are added, edited, or deleted
- **Technical Implementation**: 
  - Uses @dnd-kit/core with MouseSensor, TouchSensor, and KeyboardSensor for broad device compatibility
  - 8px activation distance prevents accidental drags
  - Drag handle in first table column with data-testid for testing
- **Use Cases**: Allows users to organize entries by location, customer, or any custom criteria while maintaining accurate running commission totals
- **Testing**: E2E test confirmed drag-and-drop works correctly, running totals recalculate properly, and reset button functions as expected
- **Architect Review**: Approved - implementation follows React best practices, handles edge cases, and integrates cleanly with existing code

### October 13, 2025 - Default Location Auto-fill Feature
- **Default Location Field**: Added nullable `defaultLocation` field to staff table for persistent location preference
- **Admin Settings**: Updated AdminSettingsDialog to include default location selection in staff create/edit forms
- **Auto-fill Mechanism**: All entry forms (Sales, Hours, Inside Sales, Refunds, Additional Pay) now auto-fill location from staff's default location
- **Form Reset Behavior**: Fixed all forms to reset location to defaultLocation after submission (not empty string)
  - Ensures consistent auto-fill across multiple consecutive entries
  - Location persists until manually changed or staff member is switched
- **Staff Switching**: Fixed edge case where switching from staff WITH default location to staff WITHOUT would keep old location
  - All forms now use `setLocation(defaultLocation ?? "")` to properly clear location when switching to staff without default
- **Entry Sorting**: Implemented chronological sorting of sales entries by date (ascending) then invoice (ascending)
  - Ensures running total commission calculations are accurate
  - Uses useMemo for efficient re-rendering
- **Business Logic**: Default location streamlines data entry workflow, reducing clicks and errors for staff working primarily at one location
- **Testing**: Architect-reviewed and confirmed production-ready across all edge cases

### October 12, 2025 - Payroll Period Sequence Correction
- **CRITICAL FIX**: Corrected payroll period start date from 09/26 to 09/27/2025 (Saturday)
- **Period Structure**: All periods now follow strict Saturday-Friday pattern (exactly 14 days each)
- **Paydate Calculation**: Paydate is 7 days after period end (always the following Friday)
- **First Period**: 09/27/2025 - 10/10/2025, paydate: 10/17/2025
- **Second Period**: 10/11/2025 - 10/24/2025, paydate: 10/31/2025
- **Database Updates**: Cleared and reseeded all payroll periods with corrected dates
- **Code Changes**:
  - Updated `server/init.ts` to seed periods starting from 09/27/2025
  - Updated `getCurrentPayrollPeriod()` in PayrollPeriodDisplay.tsx to match new sequence
  - Fixed Dashboard.tsx bug where mockStaff was used instead of staffList
- **Testing**: E2E test confirms periods display correctly with Saturday-Friday cadence
- **Note**: Published environments need database reseed to reflect corrected periods

### October 12, 2025 - Admin Settings Edit/Delete Functionality
- **Admin Settings Enhancement**: Added comprehensive edit and delete functionality for staff members, users, and locations
- **Backend Routes**: Implemented PATCH and DELETE endpoints for `/api/staff/:id`, `/api/users/:id`, and `/api/locations/:id`
- **Storage Layer**: Added update/delete methods for staff, users, and locations with proper admin-only access control
- **Locations Management**: Created new `locations` table replacing hardcoded constants, supporting full CRUD operations
- **UI Components**: 
  - Inline editing forms for all entities (staff, users, locations)
  - Delete confirmation dialogs using AlertDialog to prevent accidental deletions
  - Real-time updates via React Query cache invalidation
  - Toast notifications for all operations
- **Database**: Seeded locations table with 5 default locations (Naperville IL, OakBrook IL, Mokena IL, Arlington Heights IL, Springville UT)
- **Security**: All edit/delete routes require admin authentication; user deletion prevents self-deletion
- **Testing**: Comprehensive E2E testing confirmed all create/edit/delete flows for staff, users, and locations
- **Future Improvements**: Consider preventing admins from deleting their own account or the last remaining admin

### October 12, 2025 - Production Session Fix
- **CRITICAL**: Added `app.set('trust proxy', 1)` to fix 401 errors in published apps
- Published apps run behind Replit's reverse proxy - Express needs to trust proxy headers to detect HTTPS
- Without this setting, secure cookies fail in production (cookies require HTTPS)
- Fixes authentication errors when creating users, staff members, or changing passwords in production
- Sessions now work correctly in both development and published environments

### October 12, 2025 - Individual Entry Export Feature
- **Export My Entries**: Added new export feature allowing all users to export their own entries
- **Two Export Buttons**:
  - "Export My Entries" (all users): Exports individual staff member's complete entry data for selected payroll period
  - "Export Global Payroll Summary" (admin only): Renamed from "Export to Excel", exports payroll summary for all staff
- **Smart Staff Selection**:
  - Non-admin users: Auto-syncs to their linked staff ID
  - Admin users: Auto-selects first staff member, can switch via StaffSelector
  - Users without linked staff: Button disabled with helpful tooltip
- **Export Content**: Sales entries, inside sales, refunds, hours, and additional pay - all in one Excel file with organized sections
- **Real Data Integration**: Fixed critical bug by replacing mock staff data with live API data, preventing UUID mismatch errors
- **User Experience**: Disabled button states with tooltips guide users who need to be linked to a staff member first
- **Filename Format**: `Entries_{StaffName}_{StartDate}-{EndDate}.xlsx` for easy identification
- **Testing**: Comprehensive E2E tests verify all user scenarios (admin with/without staffId, non-admin with/without staffId)

### October 12, 2025 - Data Type Handling & Rendering Bug Fixes
- **CRITICAL FIX**: Resolved runtime errors caused by PostgreSQL numeric types returning as strings
- **Schema Validation Enhancement**: Updated all insert schemas to accept both number and string inputs for numeric fields
  - Sales entries: total, tax, netTotal, tips
  - Inside sales: amount, commission
  - Refunds: amountOwed, amountPaidBack (fixed refundDate field name)
  - Hours entries: regularHours, ptoHours, wfhHours, eventHours, otherHours
  - Additional pay: amount
  - All schemas now automatically transform inputs to strings for database storage
- **Table Component Fixes**: Added Number() conversions in all table components before .toFixed() calls
  - EntriesTable: Fixed Net Total, Tips, Tax, Total, Commission calculations
  - RefundsTable: Fixed Amount Owed, Amount Paid Back, Running Total calculations
  - InsideSalesTable: Fixed Amount, Commission display and totals
  - AdditionalPayTable: Fixed Amount display and totals
- **Root Cause**: PostgreSQL numeric type returns values as strings, but forms submit as numbers
- **Solution**: Dual-layer type coercion - schemas accept both types, tables safely convert to numbers before formatting
- **Testing**: E2E test confirmed all CRUD operations work correctly with proper data isolation by staffId and payroll period
- **Impact**: Eliminates "toFixed is not a function" runtime errors across all data entry forms

### October 12, 2025 - Payroll Period Locking by Completion Status
- **Major Enhancement**: Changed payroll period locking from date-based to completion-status-based
- **Business Logic Change**: Past periods remain EDITABLE until explicitly marked complete (removed historical date blocking)
- **Admin Privileges**: Admin users can ALWAYS edit, even when payroll is marked complete
- **Access Control Formula**: `canEdit = isAdmin || !isPayrollComplete`
- **Backend Integration**:
  - Added `/api/payroll-completion/:staffId/:periodId` GET/PUT endpoints
  - Implemented `payrollCompletion` table with staffId/periodId composite key
  - Storage methods: `getPayrollCompletion()`, `updatePayrollCompletion()` with upsert logic
- **Frontend Changes**:
  - Removed `isHistoricalView` logic that blocked past period editing
  - Added React Query integration for payroll completion status
  - Forms now check completion status instead of date comparison
  - PayrollCompletionControl persists toggle state to database via API
- **Date Validation Fix**: Forms now validate dates against SELECTED period, not current period
  - Added `periodStart` and `periodEnd` props to all entry forms
  - Error messages show exact date range: "Date must be between MM/DD/YYYY and MM/DD/YYYY"
  - Fixes bug where past period entries were incorrectly rejected
- **User Experience**:
  - Staff members cannot edit when their payroll is marked complete
  - Admins retain full edit capability regardless of completion status
  - "Mark payroll complete" checkbox in Payroll Status card
  - Clear visual feedback with "Completed" badge when locked
- **Testing**: E2E test confirmed past period entries work correctly and completion toggle functions as expected