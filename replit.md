# Staff Commission & Payroll Tracking System

## Overview

A productivity-focused dashboard application for tracking staff sales commissions, hours worked, and payroll calculations. The system manages biweekly payroll periods with automatic commission tier calculations, refund tracking, and comprehensive payroll summaries. Built as a single-page application with a modern, data-centric interface inspired by Linear and Stripe Dashboard.

**Core Purpose:** Enable staff members and administrators to track sales performance, log hours across multiple categories, manage refunds, and calculate accurate payroll compensation including tiered commission structures.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework & Build System:**
- React 18+ with TypeScript for type-safe component development
- Vite as the build tool and development server
- Wouter for lightweight client-side routing
- Single-page application architecture with component-based design

**UI Framework & Design System:**
- Shadcn/UI component library built on Radix UI primitives
- Tailwind CSS for utility-first styling with custom design tokens
- Dark mode as default theme with light mode support via ThemeProvider context
- Design follows productivity dashboard patterns with focus on data clarity and scannable layouts
- Custom color palette defined in CSS variables supporting both light/dark themes
- Typography using Inter for UI and JetBrains Mono for numerical data

**State Management:**
- TanStack Query (React Query) for server state management and caching
- Local React state with hooks for UI interactions
- Toast notifications via custom hook system for user feedback
- Form state managed through React Hook Form with Zod schema validation

**Key UI Patterns:**
- Commission tracking with visual progress indicators and tier thresholds
- Tabbed interfaces for organizing different data entry forms
- Data tables with running totals and inline editing capabilities
- Modal dialogs for edit operations and admin settings
- Role-based UI elements (admin vs. staff member views)

### Backend Architecture

**Server Framework:**
- Express.js with TypeScript for API server
- HTTP-only server (no WebSocket dependencies in production)
- RESTful API design with `/api` prefix for all application routes
- Session-based architecture prepared (connect-pg-simple for session storage)

**Development vs. Production:**
- Development: Vite middleware integration for HMR and fast refresh
- Production: Static file serving from compiled dist directory
- Middleware logging for API request/response tracking
- Error handling middleware for standardized error responses

**Data Layer:**
- In-memory storage interface (IStorage) as abstraction layer
- Prepared for database migration with defined CRUD operations
- User model includes username/password for authentication foundation

### Data Storage

**Database Configuration:**
- PostgreSQL via Neon serverless driver (@neondatabase/serverless)
- Drizzle ORM for type-safe database operations
- WebSocket connection for Neon serverless in development
- Schema-first approach with migrations directory

**Current Schema:**
- Users table with UUID primary keys, username (unique), and password fields
- Prepared for expansion with sales, hours, refunds, and payroll data models

**Schema Validation:**
- Drizzle-Zod integration for runtime schema validation
- Type inference from database schema to application types
- Insert schemas separated from select schemas for data integrity

### Key Business Logic

**Payroll Period System:**
- Biweekly pay periods with special first period (Sept 26 - Oct 10, 2025)
- Subsequent periods are 14-day cycles
- Paydate calculated as 7 days after period end
- Period calculation logic in PayrollPeriodDisplay component

**Commission Structure:**
- Tiered commission system with base rate and threshold-based tier rate
- Configurable per staff member (payType: hourly/salary, rates, thresholds)
- Automatic commission calculation based on monthly sales totals
- Visual progress tracking toward commission tier thresholds

**Data Entry Workflows:**
1. Sales Entry: Location, invoice, date validation, customer info, item/service, totals with tax
2. Hours Entry: Regular, PTO, WFH, Events, Other categories with location tracking
3. Inside Sales: Simplified sales with pre-defined amounts and commission
4. Additional Pay: Bonus, reimbursement, adjustment, other with descriptions
5. Refunds: Invoice tracking with amount owed vs. paid back running totals

**Payroll Calculation:**
- Combines hours (by type) × pay rate
- Plus commission from sales (tiered calculation)
- Plus inside sales commission
- Plus additional pay entries
- Minus refund balance (owed - paid back)
- Plus tips (separate tracking)
- Provides comprehensive payroll summary with breakdowns

### External Dependencies

**UI Component Libraries:**
- Radix UI primitives for accessible, unstyled components (dialogs, dropdowns, menus, tooltips, etc.)
- Embla Carousel for carousel functionality
- CMDK for command palette patterns
- Lucide React for icon system

**Development & Build Tools:**
- TypeScript for type safety across full stack
- ESBuild for server-side bundling in production
- TSX for TypeScript execution in development
- Drizzle Kit for database migrations and schema management

**Utility Libraries:**
- date-fns for date manipulation and formatting
- class-variance-authority (CVA) for component variant management
- clsx + tailwind-merge for className composition
- Zod for schema validation and type inference

**Replit Integration:**
- Vite plugins for runtime error overlay and development tools
- Cartographer and dev banner plugins in development mode only
- Environment-aware plugin loading based on REPL_ID

**Authentication Implemented:**
- Passport.js local strategy with scrypt password hashing
- Express session with MemoryStore (ready for PostgreSQL session store if needed)
- Session-based authentication with HTTP-only cookies
- Role-based access control: staff members see only their data, admins see all
- Protected API routes with requireAuth middleware
- Ownership verification on all PATCH routes to prevent privilege escalation
- Frontend authentication context and login page
- Protected routes redirect to login when unauthenticated
- Header shows logged-in user with logout functionality

## Recent Changes

### October 12, 2025 - Bizzflo Reconciliation Matching Logic Update
- Updated reconciliation logic to allow flexible matching:
  - Status shows "Match" when: Invoice matches AND (Total OR Net Total matches)
  - Status shows "Missing" for all other cases
  - Matching tolerance: 0.01 for minor rounding differences
- Updated badge labels: "In Sales" → "Match" for clearer status indication
- E2E tested: Verified exact matches, partial matches (Net Total only), and non-matches all display correct status

### October 12, 2025 - Show/Hide Password Toggle on Login
- Added password visibility toggle to login page
- Eye icon button positioned on the right side of password field
- Click to reveal password as plain text (EyeOff icon)
- Click again to hide password (Eye icon)
- Includes proper accessibility labels (aria-label)
- E2E tested - toggle works correctly during and after typing

### October 12, 2025 - Users List Display in Admin Settings
- Added GET /api/users endpoint (admin-only) to fetch all users
- Implemented getAllUsers() method in storage interface and DbStorage class
- Added "Existing Users" list display in Admin Settings → Users tab
  - Shows username with admin badge (if admin)
  - Displays staff linkage (if user is linked to a staff member)
  - Auto-updates when new user is created via query invalidation
  - Matches the design pattern of "Existing Staff Members" list
- E2E tested successfully - users list displays and updates correctly

### October 12, 2025 - Bizzflo Import Column Mapping Fix
- Fixed bug where $0 tax entries caused negative Net Totals
- Issue: Bizzflo exports have an empty column between Item/Service and Total (10 columns total)
- Previous logic assumed 8-column format, reading Total and Tax from wrong indices
- Updated parseExcelData to detect empty column at index 6 before switching formats:
  - 10-column format (with empty spacer): Total at parts[7], Tax at parts[8]
  - 8-column format (no spacer): Total at parts[6], Tax at parts[7]
- Logic verifies parts[6] is actually empty/blank before using 10-column indices
- E2E tested with both formats - Net Totals now calculate correctly and remain positive

### October 12, 2025 - Create New Staff Member Feature
- Added "Create New Staff Member" form to Admin Settings dialog (Staff Settings tab)
  - Form includes all required staff fields: name, pay type, pay rate, commission settings
  - Commission fields: base commission %, tier commission %, sales threshold, inside sale commission
  - Pay type selector: hourly rate or biweekly salary (label updates dynamically)
  - All fields have proper validation and default values
- Staff list display added to show existing staff members
  - Shows name, pay rate (formatted as "$X/hr" or "$X/biweekly")
  - Displays commission structure with percentages and threshold
  - Auto-updates when new staff member is created via query invalidation
- Mutation uses POST /api/staff endpoint (admin-only)
  - Form resets to default values after successful creation
  - Error handling with toast notifications
  - Loading state shown on submit button ("Creating...")
- E2E tested successfully - staff members created and displayed correctly
- Note: Toast notification has minor timing/visibility issue (doesn't affect functionality)

### October 12, 2025 - Historical Payroll Period Viewing
- Implemented PayrollPeriodSelector component in dashboard header
  - Dropdown displays all payroll periods (current + historical)
  - Format: "Sep 26 - Oct 10, 2025 (Paydate: Oct 17)"
  - Fetches periods from GET /api/payroll-periods endpoint
  - Users can switch between current and historical periods
- Added read-only mode for historical payroll period viewing
  - All data entry forms (Sales, Hours, Inside Sales, Refunds, Additional Pay) accept disabled prop
  - Forms display read-only banner when viewing historical periods: "Viewing historical payroll period - form is read-only"
  - All inputs (Select, Input, Textarea) and submit buttons are disabled in historical view
  - Dashboard tracks `isHistoricalView` state (selectedPeriodId !== currentPeriodId)
  - Forms remain fully interactive when viewing current payroll period
- E2E testing confirmed all functionality works correctly
- Future consideration: Add server-side guards to prevent historical-period mutations

### October 12, 2025 - Location Fields Added to All Forms
- Added location column to database schema for insideSalesEntries, refunds, and additionalPayEntries
- Made hoursEntries.location NOT NULL to match sales entries
- Created shared LOCATIONS constant (shared/constants.ts) with standardized locations:
  - Naperville, IL
  - OakBrook, IL  
  - Mokena, IL
  - Arlington Heights, IL
  - Springville, UT
- Updated all data entry forms to include location dropdown:
  - InsideSalesForm: Location as first field
  - RefundsForm: Location as first field
  - AdditionalPayForm: Location as first field
  - HoursEntryForm: Now uses shared LOCATIONS constant
  - SalesEntryForm: Already had location, now uses shared constant
- All forms now use consistent location values across the application
- Database schema successfully pushed with new location columns

### October 12, 2025 - User Management & Password Security Complete
- Added POST /api/users endpoint for admin user creation with optional staff linking
- Added PATCH /api/users/:id/password endpoint with security features:
  - Current password verification required for self-service password changes
  - Admins can reset other users' passwords without current password
  - Zod schema validation adapts based on who is changing the password
- Created AdminSettingsDialog "Users" tab with user creation form
  - Username and password fields with validation
  - Optional staff member linking via dropdown
  - Admin role checkbox
  - Fixed SelectItem empty value bug (must use non-empty values)
- Created ChangePasswordDialog component accessible to all users
  - Form with current password, new password, and confirm password fields
  - Integrated into dashboard header for easy access
  - Toast notifications for success/error feedback
- Implemented role-based UI visibility:
  - Staff selector hidden for non-admin users (admins only)
  - Admin badge displayed only for admin users
  - Password change available to all users
- Security hardening:
  - Current password mandatory for self-service password updates
  - Backend enforces different validation schemas based on user context
  - All password operations use scrypt hashing
- E2E testing verified all user management flows work correctly

### October 11, 2025 - Backend API & Authentication Complete
- Created PostgreSQL database schema with numeric(12,2) for all financial columns
- Implemented complete REST API with CRUD operations for all data models
- Added Zod validation with 400-level error responses on validation failures
- Implemented Passport.js authentication with session management
- Added role-based access control with ownership verification on PATCH routes
- Created frontend authentication context with login page and protected routes
- Added logout functionality and user info display in dashboard header
- Database seeded with 3 staff members and 10 payroll periods

**Next Steps:**
- Replace mock data in Dashboard with real API calls using TanStack Query
- Update forms to use mutations for POST/PATCH operations
- Add proper error handling and loading states
- Test end-to-end functionality with authentication