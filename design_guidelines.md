# Design Guidelines: Staff Commission & Payroll Tracking System

## Design Approach: Productivity-Focused Dashboard System

**Selected Approach:** Modern productivity dashboard inspired by Linear, Notion, and enterprise tools like Stripe Dashboard. This is a data-heavy, utility-focused application requiring clarity, efficiency, and professional aesthetics.

**Key Principles:**
- Information hierarchy over decoration
- Data clarity and scannable layouts
- Efficient form interactions
- Professional, trustworthy appearance
- Consistent spacing and rhythm

---

## Core Design Elements

### A. Color Palette

**Dark Mode Primary (Default):**
- Background Base: `140 12% 14%` (Dark forest green)
- Surface Elevated: `140 12% 18%` (Card backgrounds with green tint)
- Surface Hover: `140 10% 24%` (Interactive surfaces)
- Primary Brand: `210 85% 55%` (Professional blue for CTAs)
- Primary Hover: `210 85% 48%`
- Success: `142 76% 45%` (Commission/positive indicators)
- Warning: `38 92% 50%` (Alerts, important notices)
- Danger: `0 84% 60%` (Errors, deletions)

**Light Mode:**
- Background Base: `140 15% 96%` (Soft sage green)
- Surface Elevated: `140 20% 99%` (Light green-tinted cards)
- Surface Hover: `140 15% 90%` (Subtle green hover)
- Text Primary: `140 20% 15%` (Dark green-tinted text)
- Text Secondary: `140 10% 45%` (Medium green-gray)

**Functional Colors:**
- Border Default: `140 10% 26%` (dark) / `140 12% 88%` (light)
- Border Focus: Primary brand color (blue)
- Input Background: `140 12% 18%` (dark) / `140 20% 99%` (light)

### B. Typography

**Font Stack:** 
- Primary: 'Inter' via Google Fonts CDN
- Monospace: 'JetBrains Mono' for numerical data and codes

**Type Scale:**
- Page Titles: `text-3xl font-semibold` (30px)
- Section Headers: `text-xl font-semibold` (20px)
- Card Titles: `text-base font-medium` (16px)
- Body Text: `text-sm` (14px)
- Small/Meta: `text-xs` (12px)
- Data Tables: `text-sm font-mono` for numbers

**Hierarchy:**
- Use font weight (medium/semibold) over size variation
- Maintain consistent line-height: `leading-relaxed` for body, `leading-tight` for headers

### C. Layout System

**Spacing Primitives:** Standardize on `2, 4, 6, 8, 12, 16, 24` for consistent rhythm
- Component padding: `p-4` to `p-6`
- Section spacing: `mb-8` to `mb-12`
- Card gaps: `gap-4` to `gap-6`
- Page margins: `px-6 md:px-8`

**Grid Structure:**
- Dashboard: Sidebar (fixed 280px) + Main content (fluid)
- Forms: Single column max-w-4xl with two-column inputs where appropriate
- Data Tables: Full-width with horizontal scroll on mobile
- Cards: Grid responsive: `grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4`

### D. Component Library

**Navigation:**
- Sticky sidebar with logo, user name, and main navigation links
- Active state: Subtle background `bg-white/5` (dark) with left border accent
- Icons: Heroicons outline style, 20px size

**Dashboard Cards:**
- White/elevated surface with subtle border
- Header with icon + title + optional action button
- Content area with consistent `p-6` padding
- Rounded corners: `rounded-lg`
- Shadow: Minimal `shadow-sm`, lift to `shadow-md` on hover

**Forms & Inputs:**
- All inputs share consistent height: `h-10`
- Dark backgrounds with light borders
- Focus state: Primary color border + subtle ring
- Labels: `text-sm font-medium mb-1.5`
- Helper text: `text-xs text-gray-400`
- Grouped inputs: Use `flex gap-4` for related fields (e.g., location + hours)

**Tables:**
- Zebra striping for rows: Subtle background alternation
- Fixed header on scroll
- Right-align numerical columns (monospace font)
- Action column (right-most): Icons for edit/delete
- Mobile: Convert to stacked cards below `md` breakpoint

**Buttons:**
- Primary: Solid background with primary color
- Secondary: Outline style with border
- Ghost: Text-only for tertiary actions
- Heights: `h-10` standard, `h-8` for compact contexts
- Padding: `px-4` standard, `px-6` for primary CTAs

**Data Visualization:**
- Progress bars for commission milestones (5% → 10% threshold)
- Badge components for status indicators (Hourly, Salary, locations)
- Stat cards with large numbers and trend indicators
- Running totals: Prominent display with monospace font

**Modal/Dialogs:**
- Admin password: Centered modal with backdrop blur
- Settings panel: Slide-in from right (400px width)
- Confirmation dialogs: Centered with clear primary/secondary actions

**Export Functionality:**
- Button with download icon (Heroicons: ArrowDownTrayIcon)
- Position: Top-right of data tables
- Toast notification on successful export

### E. Page-Specific Layouts

**Staff Dashboard:**
- Header: Name, pay period dates, location selector
- Quick Stats: 3-4 cards showing running totals (sales, hours, commission)
- Entry Form: Collapsible sections for different tracking types
- Recent Entries: Table with pagination, 10 rows per page

**Admin Panel:**
- Password-protected modal on first access
- Staff list: Cards or table with edit actions
- Settings form: Organized in logical sections (pay structure, commission tiers, locations)
- Save/Cancel actions: Sticky footer

**Sales Tracking Section:**
- Location dropdown (multi-select if applicable)
- Sales amount input with commission auto-calculation display
- Tips input (separate field, clear labeling)
- Running total indicator with progress bar to $10K threshold
- Notes textarea (3 rows, expandable)

**Hours Tracking:**
- Date picker (defaults to today)
- Category selector: Regular, PTO, WFH, Events, Other (Radio or tabs)
- Hours input (numeric, 0.5 increments)
- Location assignment
- Notes field

**Commission Calculation Display:**
- Clear breakdown: Base commission + Tips + Inside sales + Additional pay
- Monthly reset indicator when applicable
- Visual differentiation for staggered tier (color change when >$10K)

### F. Micro-interactions

- Button states: Subtle scale on active `active:scale-95`
- Input focus: Smooth border color transition
- Card hover: Lift with shadow increase (tables and dashboard cards)
- Loading states: Spinner + skeleton screens for data fetching
- Success feedback: Green toast notification (top-right, auto-dismiss 3s)
- Form validation: Inline error messages, red border on invalid inputs

**Animation Philosophy:** Minimal, purposeful, fast (150-200ms transitions)

---

## Images

**Not applicable** - This is a data-focused productivity application. No hero images or marketing visuals needed. Focus on clear data presentation, forms, and functional UI components.