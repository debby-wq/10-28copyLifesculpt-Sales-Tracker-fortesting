# Staff Commission & Payroll Tracking System

## Overview

A dashboard application for tracking staff sales commissions, hours, and payroll. It automates commission tier calculations, manages refunds, and provides comprehensive payroll summaries. The system aims to enhance productivity with a modern, data-centric interface, allowing staff and administrators to monitor sales performance, log hours, manage refunds, and calculate payroll with tiered commission structures. The project's ambition is to provide a robust, accurate, and user-friendly solution for complex payroll and commission management, increasing operational efficiency and transparency.

## User Preferences

Preferred communication style: Simple, everyday language.

## Recent Changes (October 24, 2025)

- **Enhanced Customer Management with Autocomplete and Admin Controls:**
  - Restricted client deletion to admin-only access while allowing all users to edit client records
  - Implemented CustomerAutocomplete component using Command and Popover UI with debounced search
  - Added location-based customer filtering to prevent invalid location-customer combinations
  - Integrated autocomplete into SalesEntryForm and EditSalesDialog, replacing plain text inputs
  - Smart customer field reset logic clears customer only when location actually changes to a different value
  - Comprehensive validation ensures location, invoice, and customer fields are all required before submission
  - Backend protection: DELETE /api/customers/:id endpoint requires admin access
  - Duplicate detection already working via findOrCreateCustomer() method for both manual entry and Excel imports
  - Data-testid attributes added for automated testing support

- **Redesigned Campaigns feature with inline spreadsheet-style editing:**
  - Transformed from dialog-based forms to inline table editing for faster, more intuitive data entry
  - Each editable row uses row-scoped React Hook Form instance with single Form provider per row
  - "Add Campaign" button inserts inline editable row at top of table with Save/Cancel actions
  - Edit mode allows inline modification of existing campaigns with per-row Save/Cancel buttons
  - StaffSelectorPopover component enables multi-select staff assignment via popover with checkboxes
  - Calculated fields (CPL, Goal %, Cost per Booked Appt) auto-update in real-time using form.watch()
  - Numeric coercion (Number()) on all watched values prevents Infinity/NaN errors during calculations
  - Loading guards prevent rendering editable rows when location/staff data is unavailable
  - Form validation displays inline beneath cells using FormMessage components
  - Campaign tracking fields: name, location, assigned staff (multi-select), budget, spent, leads, appointment goal, appointments per week, new consults booked, closing rate, appointments from goal booked
  - Location-based filtering with alphabetically sorted dropdowns
  - Database schema uses JSONB array for staff IDs
  - API endpoints with proper error handling (returns 404 when updating non-existent campaigns)
  - Data-testid attributes throughout for automated testing support
  
- **Implemented 15-minute inactivity timeout:**
  - Users are automatically logged out after 15 minutes of inactivity
  - Activity is tracked via mouse movements, clicks, keypresses, scrolls, and touch events
  - Timer resets on any user activity to keep the session alive
  - After timeout, users are automatically redirected to the login screen
  - Timeout only activates for authenticated users
  - Event listeners and timers are properly cleaned up to prevent memory leaks

## Previous Changes (October 23, 2025)

- Fixed hours logging bug where manual entry mode was incorrectly persisting startTime/endTime data from previous time-based entries
- Restricted Excel Copy and Paste import tool to admin-only access
- Implemented alphabetical sorting for all staff, user, and location lists throughout the application
- Enhanced PayrollSummary component with three new features:
  - Separated inside sales totals from regular sales totals for better visibility
  - Added custom hourly pay rate display showing date, location, hours, rate, and pay for all entries with custom rates
  - Implemented visual highlighting (text-primary + font-medium) for hours types that have logged hours > 0
  - Hours breakdown and custom rate information now displayed for both hourly and salaried employees
- **Implemented payroll period date validation across all entry forms:**
  - All entry forms (Hours, Sales, Additional Pay, Refunds, Inside Sales) now validate that submitted dates fall within the selected payroll period
  - Prevents data entry errors and maintains data integrity by blocking out-of-period submissions
  - Provides clear error messages showing the valid date range when validation fails
  - Validation only applies when a payroll period is selected (periodStart and periodEnd are both defined)

## System Architecture

### UI/UX Decisions

The frontend is a single-page application with a dark mode default, focusing on data clarity. It features visual commission tracking, tabbed interfaces, data tables with inline editing, modal dialogs, and role-based views.

### Technical Implementations

The frontend uses React 18+, TypeScript, Vite, Wouter for routing, Shadcn/UI (Radix UI), and Tailwind CSS. TanStack Query manages server state, and React Hook Form with Zod handles form validation. The backend is an Express.js server in TypeScript, providing a RESTful API and using session-based architecture with PostgreSQL for session storage. Date handling is timezone-safe, treating `<input type="date">` as "YYYY-MM-DD" strings to prevent UTC conversion issues.

The system supports biweekly payroll periods with configurable start dates and implements a tiered commission structure with monthly reset cycles. The Commission Tracker displays cumulative monthly running totals and updates in real-time. Data entry workflows cover sales, hours, inside sales, additional pay, and refunds. Hours logging supports both time-based (with automatic calculation for breaks and overnight shifts) and manual entry (admin/manager only) modes, with options for custom hourly rates. Inside sales are tracked separately with fixed commissions and do not count towards tiered commission thresholds. Staff can be designated as "Inside Sales" employees, meaning all their sales use a fixed commission rate. The Payroll Summary provides location breakdowns for hours and sales. Refund management allows logging and tracking refunds, with balances deducted from total pay. Admins have access to an Analytics Dashboard for system-wide metrics, a Customer Management system (Clients tab) for full CRUD operations on customer records, and an Excel Copy and Paste import tool for bulk data entry from spreadsheets (admin-only), with automatic customer and location creation on sales entry.

### System Design Choices

PostgreSQL is the primary database, accessed via Neon serverless driver and Drizzle ORM for type-safe operations. Drizzle-Zod provides runtime schema validation. Authentication uses Passport.js with a local strategy and scrypt hashing, managed by `express-session` with a PostgreSQL store. Role-based access control (staff/admin) and ownership verification are implemented.

## External Dependencies

-   **UI Component Libraries:** Radix UI, Shadcn/UI, Embla Carousel, CMDK, Lucide React.
-   **Development & Build Tools:** TypeScript, Vite, ESBuild, TSX, Drizzle Kit.
-   **Utility Libraries:** date-fns, class-variance-authority (CVA), clsx, tailwind-merge, Zod, @dnd-kit/core.
-   **Database:** PostgreSQL (via @neondatabase/serverless), Drizzle ORM.
-   **Authentication:** Passport.js, connect-pg-simple.