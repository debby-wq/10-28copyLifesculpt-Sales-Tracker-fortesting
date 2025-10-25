# Staff Commission & Payroll Tracking System

## Overview

This dashboard application automates staff sales commission, hours, and payroll tracking. It calculates tiered commissions, manages refunds, and provides comprehensive payroll summaries. The system aims to boost productivity with a modern, data-centric interface for monitoring sales performance, logging hours, and calculating complex payroll structures. The project's ambition is to deliver a robust, accurate, and user-friendly solution, thereby increasing operational efficiency and transparency.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### UI/UX Decisions

The frontend is a single-page application with a dark mode default, prioritizing data clarity. It features visual commission tracking, tabbed interfaces, data tables with inline editing, modal dialogs, and role-based views.

### Technical Implementations

The frontend uses React 18+, TypeScript, Vite, Wouter for routing, Shadcn/UI (Radix UI), and Tailwind CSS. TanStack Query manages server state, and React Hook Form with Zod handles form validation. The backend is an Express.js server in TypeScript, providing a RESTful API and using session-based architecture with PostgreSQL for session storage. Date handling is timezone-safe, treating `<input type="date">` as "YYYY-MM-DD" strings to prevent UTC conversion issues, ensuring exact calendar dates are shown and saved regardless of timezone.

The system supports biweekly payroll with configurable start dates and implements a tiered commission structure with monthly resets. Commission tracking shows cumulative monthly running totals with per-sale commission calculations that account for threshold crossings. Data entry covers sales, hours, inside sales, additional pay, and refunds. Sales entries support drag-and-drop manual reordering with persistent storage via the `displayOrder` field - when entries are manually reordered, the new order is saved to the database and preserved across page reloads. Hours logging supports time-based (with automatic break/overnight shift calculation) and manual entry (admin/manager only) with custom hourly rates. Inside sales are tracked separately with fixed commissions and do not count towards tiered thresholds. Staff can be designated as "Inside Sales" employees, applying a fixed commission rate to all their sales. The Payroll Summary provides location breakdowns. Refund management logs and tracks refunds, deducting balances from total pay. Admins access an Analytics Dashboard, a Customer Management system (Clients tab) for full CRUD, and an Excel Copy/Paste import tool for bulk data entry (admin-only), with automatic customer and location creation. Role-Based Access Control restricts access to tabs and features based on user roles (staff, manager, admin). The system also features a 15-minute inactivity timeout, automatically logging out authenticated users.

### Staff Settings History System

All payment setting changes (Pay Type, Rate, base/tier commissions, thresholds, Inside Sales flag) are tracked with effective dates in a dedicated history table. When calculating commissions or generating payroll summaries, the system fetches historical settings for the relevant payroll period and applies the correct settings to each sale based on its date. This ensures mid-month settings changes are handled accurately: sales before the effective date use old settings, sales after use new settings. The running total for tier threshold calculation continues across the month without resetting on settings changes. Admins can view the complete history of payment setting changes for each staff member.

### System Design Choices

PostgreSQL is the primary database, accessed via Neon serverless driver and Drizzle ORM. Drizzle-Zod provides runtime schema validation. Authentication uses Passport.js with a local strategy and scrypt hashing, managed by `express-session` with a PostgreSQL store. Role-based access control (staff/admin) and ownership verification are implemented.

## External Dependencies

-   **UI Component Libraries:** Radix UI, Shadcn/UI, Embla Carousel, CMDK, Lucide React.
-   **Development & Build Tools:** TypeScript, Vite, ESBuild, TSX, Drizzle Kit.
-   **Utility Libraries:** date-fns, class-variance-authority (CVA), clsx, tailwind-merge, Zod, @dnd-kit/core.
-   **Database:** PostgreSQL (via @neondatabase/serverless), Drizzle ORM.
-   **Authentication:** Passport.js, connect-pg-simple.