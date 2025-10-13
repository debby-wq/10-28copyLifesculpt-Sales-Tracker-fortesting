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