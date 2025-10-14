# Staff Commission & Payroll Tracking System

## Overview

A dashboard application for tracking staff sales commissions, hours, and payroll. It automates commission tier calculations, manages refunds, and provides comprehensive payroll summaries. The system aims to enhance productivity with a modern, data-centric interface, allowing staff and administrators to monitor sales performance, log hours, manage refunds, and calculate payroll with tiered commission structures. The project's ambition is to provide a robust, accurate, and user-friendly solution for complex payroll and commission management, increasing operational efficiency and transparency.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend

The frontend is a single-page application built with React 18+ and TypeScript, using Vite, Wouter for routing, Shadcn/UI (Radix UI), and Tailwind CSS for styling. It features a dark mode default, a design focused on data clarity, and uses TanStack Query for server state and React Hook Form with Zod for form validation. Key UI patterns include visual commission tracking, tabbed interfaces, data tables with inline editing, modal dialogs, and role-based views.

### Backend

The backend is an Express.js server developed with TypeScript, providing a RESTful API. It uses a session-based architecture with PostgreSQL for session storage, supporting both development and production environments, and incorporates middleware for logging and error handling.

### Data Storage

PostgreSQL is used as the database, accessed via the Neon serverless driver and Drizzle ORM for type-safe operations. The schema follows a schema-first approach, with tables for Users, sales, hours, refunds, payroll data, and locations. Drizzle-Zod is integrated for runtime schema validation, and numeric types are handled to prevent runtime errors from string conversions.

### Key Business Logic

The system uses a biweekly payroll period system with configurable start dates (strict Saturday-Friday pattern). It implements a tiered commission structure with base rates and threshold-based tier rates configurable per staff member, where commissions are calculated by processing entries in sequential order to accurately handle threshold crossings. Data entry workflows support sales, hours, inside sales, additional pay, and refunds. Payroll calculations combine all components, accounting for refund balances. Historical payroll viewing is supported, and past periods remain editable until explicitly marked complete, with admins retaining full edit access. Default location auto-fill streamlines data entry, and sales entries can be manually sorted with dynamic running total recalculations.

### Authentication and Authorization

Authentication is handled by Passport.js with a local strategy and scrypt password hashing, using `express-session` with a PostgreSQL store. Role-based access control differentiates between staff and admin views, with ownership verification on data modification routes. Admin-only user creation, password changes, and comprehensive CRUD operations for staff, users, and locations are supported.

## External Dependencies

-   **UI Component Libraries:** Radix UI, Shadcn/UI, Embla Carousel, CMDK, Lucide React.
-   **Development & Build Tools:** TypeScript, Vite, ESBuild, TSX, Drizzle Kit.
-   **Utility Libraries:** date-fns, class-variance-authority (CVA), clsx, tailwind-merge, Zod, @dnd-kit/core.
-   **Database:** PostgreSQL (via @neondatabase/serverless), Drizzle ORM.
-   **Authentication:** Passport.js, connect-pg-simple.

## Recent Changes

### October 13, 2025 - Bizzflo "Copy to Sales" Fix
- **Problem**: Copy to sales function was failing silently with no error feedback
- **Root Cause**: Function didn't check response status or show success/error toasts
- **Fixed Issues**:
  - Added proper Date object to ISO string conversion for API compatibility
  - Added response status validation with detailed error handling
  - Added success toast with invoice number confirmation
  - Added error logging and user-friendly error messages
  - Now properly surfaces failures instead of silent errors
- **User Experience**: Clear feedback when copying succeeds or fails
- **Testing**: E2E test confirmed copy button works, creates sales entry with "Copied from Bizzflo" note, shows success toast, and hides copy button after successful copy
- **Architect Review**: Approved - date normalization prevents serialization issues, response validation eliminates silent failures, success path invalidates cache and provides user feedback

### October 13, 2025 - Order-Based Commission Calculation (CRITICAL BUSINESS LOGIC FIX)
- **Problem Solved**: Commission was previously calculated by applying ONE rate to ALL sales, causing incorrect calculations when sales were entered out of order
- **Root Cause**: If staff added sales late or in wrong sequence, the system didn't know when threshold was actually crossed chronologically
- **New Logic**: Commission now calculated by processing entries IN SEQUENCE, applying correct rate based on running total:
  - Before $30K threshold: 5% commission rate
  - Sale that crosses threshold: SPLIT calculation (portion before threshold gets 5%, portion after gets 10%)
  - After threshold: 10% commission rate
- **Implementation**: 
  - CommissionDisplay.tsx: Processes salesEntries array sequentially, tracking running total to determine when threshold is crossed
  - PayrollSummary.tsx: Same order-based calculation ensures payroll accuracy
  - Dashboard.tsx: Passes ordered entries (respects manual drag-and-drop sort) to both components
- **Example Scenario**: 
  - Staff at $25K adds sales: $2K, $500, $1K, $700, $1K (crosses $30K at last sale)
  - Next sales: $50, $150, $500 (all get 10% since after threshold)
  - If these 3 sales were entered late but occurred BEFORE the $1K sale, dragging them above it recalculates: they get 5% instead of 10%
- **Integration with Drag-and-Drop**: When entries are manually reordered, commission automatically recalculates based on new sequence
- **Edge Case Handling**: Safely handles empty arrays, undefined values, threshold-crossing sales
- **Testing**: E2E test confirmed commission recalculates correctly when entries are reordered across threshold
- **Architect Review**: Approved - logic correctly handles threshold crossing mid-sale, integrates cleanly with dashboard state

### October 13, 2025 - Manual Drag-and-Drop Sales Entry Sorting
- **Drag-and-Drop Interface**: Added manual sorting capability to sales entries table with visual drag handles (GripVertical icon)
- **Dynamic Running Totals**: Running total column automatically recalculates based on user's custom sort order
- **State Management**: Implemented `isManualSort` flag and `manuallySortedEntries` state to track custom ordering
- **Auto-Reset Logic**: Manual sort state automatically resets to chronological (oldest first) when:
  - Staff member is changed
  - Payroll period is switched
  - Entries are added, edited, or deleted
- **Technical Implementation**: 
  - Uses @dnd-kit/core with MouseSensor, TouchSensor, and KeyboardSensor for broad device compatibility
  - 8px activation distance prevents accidental drags
  - Drag handle in first table column with data-testid for testing
- **Use Cases**: Allows users to organize entries by location, customer, or any custom criteria while maintaining accurate running commission totals
- **User Preference**: Reset button removed per user request - manual sort auto-resets on data/context changes
- **Testing**: E2E test confirmed drag-and-drop works correctly, running totals recalculate properly
- **Architect Review**: Approved - implementation follows React best practices, handles edge cases, and integrates cleanly with existing code

### October 13, 2025 - Password Reset Feature (Admin)
- **Feature**: Admin users can now reset any user's password with a single click
- **Backend Implementation**:
  - POST /api/users/:id/reset-password route (admin only)
  - Cryptographically secure password generation using crypto.randomBytes (12 characters)
  - Character set includes uppercase, lowercase, numbers, and special characters (!@#$%)
  - Password is hashed using scrypt before storage
  - Returns plaintext password to admin (only time it's visible)
- **Frontend Implementation**:
  - KeyRound icon button in admin settings user list (between Edit and Delete)
  - Password Reset dialog displays:
    - Target username
    - Temporary password in code block
    - Copy to clipboard button with visual feedback (checkmark on success)
  - Toast notifications for success/error states
- **Security**:
  - Admin-only access enforced on backend route
  - Uses crypto.randomBytes instead of Math.random for secure password generation
  - Password only visible once to admin in dialog
  - Admin manually shares password with user via preferred communication method
- **Workflow**: Admin clicks reset → system generates secure password → admin copies password → admin shares with user → user logs in with temporary password
- **Testing**: E2E test verified complete flow including password generation, database update, clipboard copy, and successful login with new password
- **Architect Review**: Approved - cryptographic security properly implemented, admin gating correct, UX intuitive

### October 14, 2025 - Bizzflo Import Custom Note Feature
- **Feature**: Admins can now add a custom note when importing Bizzflo data, which is applied to all entries from that import batch
- **User Benefit**: Allows tracking and identifying groups of imported sales by reconciliation period, source, or any custom identifier (e.g., "Q4 Week 1 Import", "October Reconciliation")
- **Implementation**:
  - Added optional "Custom Note" input field in Bizzflo Import form (max 200 characters)
  - Custom note is stored with all Bizzflo entries from that import batch
  - When copying an entry to Sales, the custom note (if provided) is used instead of default "Copied from Bizzflo"
  - If no custom note was entered, falls back to "Copied from Bizzflo"
  - Note field properly persists to database and displays in edit dialog
- **Schema Updates**:
  - Explicitly added `note: z.string().optional()` to insertSalesEntrySchema for proper validation
  - BizzfloEntry interface updated to include optional note field
- **Bug Fix**: Initially, the note was saving correctly but not appearing in the Edit Sales Dialog due to schema validation issue. Fixed by explicitly defining note field in insertSalesEntrySchema.
- **Testing**: E2E test verified complete flow: custom note input → Bizzflo import → copy to sales → note appears in sales table → note appears in edit dialog
- **UX**: Clear helper text explains that the note will be added to all entries when copied to Sales

### October 14, 2025 - Bizzflo Parser Multi-Format Support
- **Problem Solved**: System would get stuck when importing Bizzflo data from certain sources due to format differences
- **Root Cause**: Parser only supported full dates (YYYY-MM-DD) and couldn't handle short date formats (M/DD), dollar signs, or commas in numbers
- **Fixed Issues**:
  - **Short date format**: Now handles M/DD and MM/DD formats by defaulting to current year when year is missing
  - **Currency symbols**: Dollar signs ($) already stripped by existing regex, confirmed working
  - **Thousand separators**: Commas in numbers (e.g., $1,824.00) already stripped by existing regex, confirmed working
  - **Empty item/service fields**: Now defaults to "-" instead of empty string for better visibility
- **Supported Formats**:
  - Format 1: `2025-09-29` dates, plain numbers, item descriptions
  - Format 2: `9/29` dates, `$1,824.00` with commas/symbols, empty item fields
- **Implementation**: Enhanced date parsing logic to detect and handle multiple date formats intelligently
- **Testing**: E2E test confirmed both formats import successfully without system hang
- **User Impact**: Can now import Bizzflo data from multiple export sources without compatibility issues

### October 14, 2025 - Sales Clerk Auto-Fill Fix & TypeScript Type Safety Improvements
- **Problem Solved**: Sales Clerk field in "Log Sale" form showed hardcoded "John Smith" for all staff members instead of the selected staff member's name
- **Root Cause**: SalesEntryForm component had a hardcoded mock value and wasn't receiving the selected staff member's name as a prop
- **Fixed Issues**:
  - Sales Clerk field now auto-fills with the selected staff member's actual name (e.g., "Sarah Johnson", "Mike Williams")
  - Field updates automatically when switching between staff members
  - Manual override still works - users can type a different name if needed
  - Fixed TypeScript type errors by using proper `Staff` type from schema instead of mock type
- **Implementation**:
  - Added `staffMemberName` prop to SalesEntryForm component
  - Dashboard imports and uses `Staff` type from `@shared/schema` for proper type safety
  - Dashboard passes selected staff member's name: `staffList?.find(s => s.id === selectedStaffId)?.name`
  - useEffect hook updates the Sales Clerk field whenever the staff member changes
  - Converted `null` to `undefined` for defaultLocation prop compatibility (using `?? undefined`)
- **Testing**: E2E test verified field shows correct staff name (not "John Smith") and manual override works
- **User Impact**: Sales Clerk field now accurately reflects the selected staff member, improving data accuracy and reducing manual corrections. Type safety improvements prevent future bugs.