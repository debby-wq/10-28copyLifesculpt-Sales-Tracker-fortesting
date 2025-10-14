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

### Feature Specifications

The system supports biweekly payroll periods with configurable start dates. It implements a tiered commission structure where commissions are calculated by processing entries in sequential order to accurately handle threshold crossings, allowing for dynamic recalculations based on manual sorting of sales entries. Data entry workflows cover sales, hours, inside sales, additional pay, and refunds. Payroll calculations combine all components, accounting for refund balances. Historical payroll viewing is supported, with past periods editable by admins. Default location auto-fill streamlines data entry. Admins can reset user passwords securely. Custom notes can be added to Bizzflo imports, and the Bizzflo parser supports multiple date and number formats. Payroll periods can be archived (soft delete) with password confirmation to preserve data while hiding periods from normal views; archived periods are accessible via a toggle in Admin Settings and can be restored. Deployment resilience includes robust database initialization with timeouts, error handling for PostgreSQL session store, and lazy-loading in production.

### System Design Choices

PostgreSQL is the primary database, accessed via the Neon serverless driver and Drizzle ORM for type-safe operations, following a schema-first approach. Drizzle-Zod is integrated for runtime schema validation. Authentication is managed by Passport.js with a local strategy and scrypt password hashing, using `express-session` with a PostgreSQL store. Role-based access control differentiates between staff and admin views, with ownership verification on data modification routes.

## External Dependencies

-   **UI Component Libraries:** Radix UI, Shadcn/UI, Embla Carousel, CMDK, Lucide React.
-   **Development & Build Tools:** TypeScript, Vite, ESBuild, TSX, Drizzle Kit.
-   **Utility Libraries:** date-fns, class-variance-authority (CVA), clsx, tailwind-merge, Zod, @dnd-kit/core.
-   **Database:** PostgreSQL (via @neondatabase/serverless), Drizzle ORM.
-   **Authentication:** Passport.js, connect-pg-simple.