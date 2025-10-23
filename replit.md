# Staff Commission & Payroll Tracking System

## Overview

A dashboard application for tracking staff sales commissions, hours, and payroll. It automates commission tier calculations, manages refunds, and provides comprehensive payroll summaries. The system aims to enhance productivity with a modern, data-centric interface, allowing staff and administrators to monitor sales performance, log hours, manage refunds, and calculate payroll with tiered commission structures. The project's ambition is to provide a robust, accurate, and user-friendly solution for complex payroll and commission management, increasing operational efficiency and transparency.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### UI/UX Decisions

The frontend is a single-page application designed with a dark mode default, focusing on data clarity. It features visual commission tracking, tabbed interfaces, data tables with inline editing, modal dialogs, and role-based views.

### Technical Implementations

The frontend is built with React 18+, TypeScript, Vite, Wouter for routing, Shadcn/UI (Radix UI), and Tailwind CSS for styling. It uses TanStack Query for server state management and React Hook Form with Zod for form validation. The backend is an Express.js server developed with TypeScript, providing a RESTful API and using session-based architecture with PostgreSQL for session storage.

**Date Handling:** All date pickers use timezone-safe date handling to prevent the +1 day offset issue. Dates from `<input type="date">` are treated as simple "YYYY-MM-DD" strings without UTC conversion. A utility library (`client/src/lib/dateUtils.ts`) provides helper functions: `dateStringToLocal(dateStr)` converts "YYYY-MM-DD" strings to Date objects using local timezone (`new Date(year, month-1, day)`), and `dateToInputString(date)` converts Date objects to "YYYY-MM-DD" format for input fields. This ensures selected dates stay exactly the same regardless of the user's timezone.

### Feature Specifications

The system supports biweekly payroll periods with configurable start dates. It implements a tiered commission structure with **monthly reset cycles** where commissions are calculated by processing entries in sequential order to accurately handle threshold crossings. Commission tiers ($30K threshold) reset at the beginning of each calendar month. When a payroll period spans multiple months (e.g., 9/27-10/10), sales are grouped by their calendar month and each month's running total is calculated independently. 

**Commission Tracker:** The tracker displays **cumulative monthly running totals** by fetching ALL sales for the calendar months that overlap with the current payroll period. For example, viewing period 10/11-10/24 shows all October sales including those from 10/1-10/10 in the previous period. The tracker is collapsible with total commission always visible, and updates in real-time when sales are added, edited, deleted, or toggled as inside sales. When periods span multiple months, separate progress bars show each month's independent running total and tier status.

Data entry workflows cover sales, hours, inside sales, additional pay, and refunds. 

**Hours Logging:** Staff can log hours by date, location, and type (Regular, PTO, WFH, Events, Other). The system supports two entry modes:

1. **Time-based entry**: Staff log start time, end time, and breaks. The system automatically calculates total hours as (end time - start time) - total break time. Supports overnight shifts by detecting when end time is before start time. Staff must select which hour type (Regular, PTO, etc.) the calculated hours should be applied to. Multiple breaks can be added per entry.

2. **Manual entry**: Staff directly enter hours for each type without time tracking.

Hours are stored in the database with:
- Separate columns for each type (regularHours, ptoHours, wfhHours, eventHours, otherHours)
- Optional time tracking fields: startTime (text "HH:MM"), endTime (text "HH:MM"), breaks (JSONB array of {startTime, endTime} objects)
- Associated with payroll period based on entry date

The Recent Hours table displays start/end times with 12-hour AM/PM formatting and shows breaks in a tooltip badge indicating count and total duration. Hours can be edited through a dialog that supports toggling between time-based and manual entry modes (destructive toggle - switching modes clears previous values). Total hours display in the top panel quick stats, and breakdown by type appears in the payroll summary. Hours can be logged for past payroll periods as long as they are not locked.

**Custom Hourly Rates:** Admins and managers can set custom hourly rates for individual hours entries, overriding the staff member's default rate for that specific entry. This feature only applies to hourly employees (not salaried staff). The custom pay rate field appears in both the hours entry form and edit dialog when the user has admin/manager permissions and the selected staff member has a pay type of "hourly". When a custom rate is set, the hours entry displays a badge indicator in the Recent Hours table. Payroll calculations automatically use the custom rate when present; otherwise, they default to the staff member's standard hourly rate. The custom rate is stored in the `hoursEntries.customPayRate` field (nullable numeric). All hours entry deletions now require user confirmation via a browser dialog to prevent accidental data loss.

**Excel Import Matching:** The Excel import feature now uses a three-state matching system: "Matched" (green) when invoice number, total, and net total all match a sales entry; "Mismatch" (orange) when invoice is found but amounts differ; "Missing" (yellow) when invoice is not in sales. Only matched entries are excluded from the copy-to-sales option.

**Staff Settings Integration:** The payroll summary, commission display, and Excel export now correctly use each staff member's actual pay rate, commission tiers, and threshold settings from the database (previously used hardcoded mock values).

**Inside Sales Separation:** Inside sales are tracked separately from regular sales using a flagging system. Sales can be marked as "inside sales" during manual entry, when editing existing sales, or when importing from Excel. Inside sales receive a fixed commission (configurable per staff member, default $30) and **do NOT count towards the running total or tier threshold calculations**. The system displays two separate sections: "Recent Sales Entries" for regular sales and "Recent Inside Sales" for inside sales. The payroll summary includes both regular sales commission and inside sales commission in the total pay calculation, with location breakdowns when applicable. **Query architecture:** All sales mutations (add, edit, delete, toggle, copy) trigger real-time commission tracker updates by invalidating the `/api/monthly-summaries` query key, ensuring running totals and tier calculations immediately reflect changes.

**Inside Sales Staff Designation:** Staff members can be designated as "Inside Sales" employees through a checkbox in the Admin Settings when creating or editing staff. When a staff member is marked as Inside Sales (`isInsideSales` field in database), ALL their sales (both regular and inside sales) use only the fixed inside sales commission rate, and base/tier commission calculations are completely skipped. This is useful for employees who exclusively handle inside sales and should not participate in the tiered commission structure. The staff list displays an "Inside Sales" badge for designated employees, and their commission details show "Inside Sales only" instead of base/tier percentages. The commission calculation logic in `server/services/commission.ts` short-circuits for Inside Sales staff, applying the fixed commission per sale without accumulating running totals or checking threshold crossings.

**Location Breakdowns:** The Payroll Summary now displays hours and sales broken down by location when entries exist from multiple locations. The Hours by Location section shows total hours per location within the Base Pay details. The Sales by Location section shows total sales amount and count per location within the Regular Sales Commission details. These breakdowns only appear when there are entries from more than one location, providing visibility into multi-location operations.

**Refund Management:** Staff can log refunds through the RefundsForm in the Refunds tab. The form includes fields for location, refund date (auto-filled to period start), invoice number, customer, sales clerk, notes, amount owed, and amount paid back. Refunds are saved to the database via POST to /api/refunds and appear immediately in the Recent Refunds table. The Payroll Summary displays individual refund entries with complete details showing invoice number, customer name, refund date, optional paid date, amount owed, amount paid back, and remaining balance. Refund balances (amount owed minus amount paid back) are deducted from total pay. The datePaid field tracks when staff members pay back refunds.

Payroll calculations combine all components, accounting for refund balances. All calculations (commission tracker, running totals, total sales) use net totals rather than gross totals. Historical payroll viewing is supported, with past periods editable by admins. Default location auto-fill streamlines data entry. Admins can reset user passwords securely. Custom notes can be added to Excel imports, and the Excel parser supports multiple date and number formats. Payroll periods can be archived (soft delete) with password confirmation to preserve data while hiding periods from normal views; archived periods are accessible via a toggle in Admin Settings and can be restored.

**Analytics Dashboard (Admin-Only):** The application includes a comprehensive analytics dashboard accessible only to administrators. The dashboard is accessed through a tab-based navigation system with two main tabs: "Commission Tracker" (the existing payroll tracking interface) and "Dashboard" (analytics overview). The Dashboard tab displays system-wide metrics including entry counts for all data types (sales, inside sales, hours, additional pay, refunds), revenue by location with bar charts, and revenue growth trends over the last 12 months with line charts. The analytics endpoint uses SQL aggregations with COALESCE to handle empty tables gracefully, and the frontend includes error handling and NaN sanitization to ensure charts render correctly even with missing data.

**Customer Management (Clients Tab):** The application includes a comprehensive customer management system accessible through the "Clients" tab in the main navigation. The Clients tab provides full CRUD (Create, Read, Update, Delete) operations for customer records with location-based filtering. Staff can add new customers with information including name (required), email, phone, location (required), and notes. The customer list can be filtered by location using a dropdown that shows all locations or a specific location. Each customer record displays contact information (email/phone icons), location (map pin icon), notes, and creation date. Inline edit and delete buttons allow quick modifications to customer records. The system uses a modal dialog for both adding new customers and editing existing ones, with form validation ensuring required fields (name and location) are completed. Customer data is persisted in the PostgreSQL database through RESTful API endpoints (/api/customers) that support GET, POST, PATCH, and DELETE operations with proper authentication and authorization.

**Automatic Customer and Location Creation:** When sales are logged through the API (POST/PATCH /api/sales-entries), the backend automatically creates customer and location records if they don't exist. The `findOrCreateCustomer` method checks for existing customers by name+location combination and creates new records as needed. The `findOrCreateLocation` method ensures locations exist in the locations table before creating customers. This backend feature works correctly when sales data is submitted programmatically, but the current UI limits its practical use: the sales form location field is a SELECT dropdown showing only existing locations, preventing users from typing new location names through the interface. To fully utilize automatic location creation, the UI would need to be updated to use a Combobox or similar component that allows free-text entry. Currently, new locations must be added manually through Admin Settings before they can be selected in sales forms.

Deployment resilience includes robust database initialization with timeouts, error handling for PostgreSQL session store, and lazy-loading in production.

### System Design Choices

PostgreSQL is the primary database, accessed via the Neon serverless driver and Drizzle ORM for type-safe operations, following a schema-first approach. Drizzle-Zod is integrated for runtime schema validation. Authentication is managed by Passport.js with a local strategy and scrypt password hashing, using `express-session` with a PostgreSQL store. Role-based access control differentiates between staff and admin views, with ownership verification on data modification routes.

## External Dependencies

-   **UI Component Libraries:** Radix UI, Shadcn/UI, Embla Carousel, CMDK, Lucide React.
-   **Development & Build Tools:** TypeScript, Vite, ESBuild, TSX, Drizzle Kit.
-   **Utility Libraries:** date-fns, class-variance-authority (CVA), clsx, tailwind-merge, Zod, @dnd-kit/core.
-   **Database:** PostgreSQL (via @neondatabase/serverless), Drizzle ORM.
-   **Authentication:** Passport.js, connect-pg-simple.