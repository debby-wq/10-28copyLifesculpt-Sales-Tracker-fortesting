import { sql } from "drizzle-orm";
import { pgTable, text, varchar, numeric, integer, timestamp, boolean, date, uniqueIndex, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  staffId: varchar("staff_id").references(() => staff.id),
  isAdmin: boolean("is_admin").notNull().default(false),
  role: text("role").notNull().default('staff'), // 'staff', 'manager', or 'admin'
});

// Junction table for manager-staff relationships
export const userStaffAccess = pgTable("user_staff_access", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  staffId: varchar("staff_id").notNull().references(() => staff.id),
}, (table) => ({
  uniqueUserStaff: uniqueIndex("user_staff_access_unique").on(table.userId, table.staffId),
}));

export const staff = pgTable("staff", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  defaultLocation: text("default_location"),
  payType: text("pay_type").notNull(), // 'hourly' or 'salary'
  payRate: numeric("pay_rate", { precision: 12, scale: 2 }).notNull(), // hourly rate or biweekly salary
  baseCommission: numeric("base_commission", { precision: 5, scale: 2 }).notNull(), // percentage
  tierCommission: numeric("tier_commission", { precision: 5, scale: 2 }).notNull(), // percentage
  threshold: numeric("threshold", { precision: 12, scale: 2 }).notNull(), // sales threshold in dollars
  insideSaleCommission: numeric("inside_sale_commission", { precision: 12, scale: 2 }).notNull().default('30'), // default $30 per entry
  isInsideSales: boolean("is_inside_sales").notNull().default(false), // inside sales staff only use inside sales commission
});

// Track all changes to staff payment settings with effective dates
// This ensures historical payroll data uses the correct settings that were in effect at that time
export const staffSettingsHistory = pgTable("staff_settings_history", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  staffId: varchar("staff_id").notNull().references(() => staff.id),
  effectiveDate: date("effective_date").notNull(), // When these settings take effect
  payType: text("pay_type").notNull(), // 'hourly' or 'salary'
  payRate: numeric("pay_rate", { precision: 12, scale: 2 }).notNull(), // hourly rate or biweekly salary
  baseCommission: numeric("base_commission", { precision: 5, scale: 2 }).notNull(), // percentage
  tierCommission: numeric("tier_commission", { precision: 5, scale: 2 }).notNull(), // percentage
  threshold: numeric("threshold", { precision: 12, scale: 2 }).notNull(), // sales threshold in dollars
  insideSaleCommission: numeric("inside_sale_commission", { precision: 12, scale: 2 }).notNull(), // fixed dollar amount per inside sale entry
  isInsideSales: boolean("is_inside_sales").notNull().default(false), // inside sales staff only use inside sales commission
  createdAt: timestamp("created_at").notNull().defaultNow(), // When this record was created
  createdBy: text("created_by"), // Username who made the change
}, (table) => ({
  // Index for efficient lookups by staff and effective date
  staffDateIdx: uniqueIndex("staff_settings_history_staff_date_idx").on(table.staffId, table.effectiveDate),
}));

export const salesEntries = pgTable("sales_entries", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  staffId: varchar("staff_id").notNull().references(() => staff.id),
  location: text("location").notNull(),
  invoice: text("invoice").notNull(),
  date: timestamp("date").notNull(),
  client: text("client").notNull(),
  salesClerk: text("sales_clerk").notNull(),
  itemService: text("item_service"),
  total: numeric("total", { precision: 12, scale: 2 }).notNull(),
  tax: numeric("tax", { precision: 12, scale: 2 }).notNull(),
  netTotal: numeric("net_total", { precision: 12, scale: 2 }).notNull(),
  tips: numeric("tips", { precision: 12, scale: 2 }),
  note: text("note"),
  isInsideSale: boolean("is_inside_sale").notNull().default(false),
  displayOrder: integer("display_order"), // Manual sort order (null = chronological)
  editHistory: jsonb("edit_history"), // Array of { editedAt: timestamp, editedBy: username, changes: {...} }
});

export const insideSalesEntries = pgTable("inside_sales_entries", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  staffId: varchar("staff_id").notNull().references(() => staff.id),
  location: text("location").notNull(),
  date: timestamp("date").notNull(),
  amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
  commission: numeric("commission", { precision: 12, scale: 2 }).notNull().default('30'),
  description: text("description"),
});

export const additionalPayEntries = pgTable("additional_pay_entries", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  staffId: varchar("staff_id").notNull().references(() => staff.id),
  location: text("location").notNull(),
  date: timestamp("date").notNull(),
  amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
  category: text("category").notNull(),
  description: text("description"),
});

export const refunds = pgTable("refunds", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  staffId: varchar("staff_id").notNull().references(() => staff.id),
  location: text("location").notNull(),
  invoice: text("invoice").notNull(),
  refundDate: timestamp("refund_date").notNull(),
  client: text("client").notNull(),
  salesClerk: text("sales_clerk").notNull(),
  note: text("note"),
  refundAmount: numeric("refund_amount", { precision: 12, scale: 2 }).notNull(),
  commissionPercent: numeric("commission_percent", { precision: 5, scale: 2 }).notNull(),
  amountOwed: numeric("amount_owed", { precision: 12, scale: 2 }).notNull(),
  amountPaidBack: numeric("amount_paid_back", { precision: 12, scale: 2 }).notNull().default('0'),
  datePaid: timestamp("date_paid"),
});

export const hoursEntries = pgTable("hours_entries", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  staffId: varchar("staff_id").notNull().references(() => staff.id),
  date: date("date").notNull(),
  location: text("location").notNull(),
  regularHours: numeric("regular_hours", { precision: 6, scale: 2 }).notNull().default('0'),
  ptoHours: numeric("pto_hours", { precision: 6, scale: 2 }).notNull().default('0'),
  wfhHours: numeric("wfh_hours", { precision: 6, scale: 2 }).notNull().default('0'),
  eventHours: numeric("event_hours", { precision: 6, scale: 2 }).notNull().default('0'),
  otherHours: numeric("other_hours", { precision: 6, scale: 2 }).notNull().default('0'),
  startTime: text("start_time"), // Format: "HH:mm" (24-hour)
  endTime: text("end_time"), // Format: "HH:mm" (24-hour)
  breaks: jsonb("breaks"), // Array of { startTime: "HH:mm", endTime: "HH:mm" }
  customPayRate: numeric("custom_pay_rate", { precision: 12, scale: 2 }), // Optional custom hourly rate (admin/manager only)
  note: text("note"), // Optional note, required when otherHours > 0
});

export const payrollPeriods = pgTable("payroll_periods", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  startDate: date("start_date").notNull(),
  endDate: date("end_date").notNull(),
  payDate: date("pay_date").notNull(),
  isArchived: boolean("is_archived").notNull().default(false),
});

export const payrollCompletion = pgTable("payroll_completion", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  staffId: varchar("staff_id").notNull().references(() => staff.id),
  periodId: varchar("period_id").notNull().references(() => payrollPeriods.id),
  isComplete: boolean("is_complete").notNull().default(false),
}, (table) => ({
  uniqueStaffPeriod: uniqueIndex("payroll_completion_staff_period_unique").on(table.staffId, table.periodId),
}));

export const balanceForward = pgTable("balance_forward", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  staffId: varchar("staff_id").notNull().references(() => staff.id),
  periodId: varchar("period_id").notNull().references(() => payrollPeriods.id),
  month: varchar("month", { length: 7 }).notNull(), // Format: "2025-10"
  amount: numeric("amount", { precision: 12, scale: 2 }).notNull().default('0'),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (table) => ({
  uniqueStaffPeriodMonth: uniqueIndex("balance_forward_unique").on(table.staffId, table.periodId, table.month),
}));

export const payrollNotes = pgTable("payroll_notes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  staffId: varchar("staff_id").notNull().references(() => staff.id),
  periodId: varchar("period_id").notNull().references(() => payrollPeriods.id),
  note: text("note").notNull(),
  createdBy: text("created_by").notNull(), // username who created the note
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at"),
});

export const monthlyCommissionSummaries = pgTable("monthly_commission_summaries", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  staffId: varchar("staff_id").notNull().references(() => staff.id),
  month: varchar("month", { length: 7 }).notNull(), // Format: "2025-09"
  totalSales: numeric("total_sales", { precision: 12, scale: 2 }).notNull(),
  baseCommission: numeric("base_commission", { precision: 12, scale: 2 }).notNull(),
  tierCommission: numeric("tier_commission", { precision: 12, scale: 2 }).notNull(),
  totalCommission: numeric("total_commission", { precision: 12, scale: 2 }).notNull(),
  currentRate: numeric("current_rate", { precision: 5, scale: 2 }).notNull(), // 5 or 10
  thresholdReached: boolean("threshold_reached").notNull().default(false),
  lastUpdated: timestamp("last_updated").notNull().defaultNow(),
}, (table) => ({
  uniqueStaffMonth: uniqueIndex("monthly_summary_staff_month_unique").on(table.staffId, table.month),
}));

export const locations = pgTable("locations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull().unique(),
  displayOrder: integer("display_order").notNull().default(0),
});

export const clients = pgTable("clients", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  email: text("email"),
  phone: text("phone"),
  location: text("location").notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const campaigns = pgTable("campaigns", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  location: text("location").notNull(),
  staffIds: jsonb("staff_ids").notNull(), // Array of staff IDs
  budget: numeric("budget", { precision: 12, scale: 2 }).notNull().default('0'),
  spent: numeric("spent", { precision: 12, scale: 2 }).notNull().default('0'),
  leads: integer("leads").notNull().default(0),
  appointmentGoal: integer("appointment_goal").notNull().default(0),
  appointmentsPerWeek: integer("appointments_per_week").notNull().default(0),
  newConsultsBooked: integer("new_consults_booked").notNull().default(0),
  closingRate: numeric("closing_rate", { precision: 5, scale: 2 }).notNull().default('0'), // percentage
  appointmentsFromGoalBooked: integer("appointments_from_goal_booked").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const weightLossShots = pgTable("weight_loss_shots", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  location: text("location").notNull(),
  clientName: text("client_name").notNull(),
  amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
  medication: text("medication").notNull(),
  unitsSold: numeric("units_sold", { precision: 10, scale: 2 }).notNull(),
  dateSold: date("date_sold").notNull(),
  drVisitDate: date("dr_visit_date").notNull(),
  startingWeight: numeric("starting_weight", { precision: 6, scale: 2 }).notNull(),
  doseAmount: numeric("dose_amount", { precision: 10, scale: 2 }).notNull(),
  dosages: jsonb("dosages").notNull(), // Array of { doseNumber: number, dateApplied: string, units: number, weight: number }
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({ id: true });
export const insertStaffSchema = createInsertSchema(staff).omit({ id: true });
export const insertStaffSettingsHistorySchema = createInsertSchema(staffSettingsHistory).omit({ id: true, createdAt: true }).extend({
  effectiveDate: z.union([z.string(), z.date()]).transform(val => {
    if (typeof val === 'string') {
      const [year, month, day] = val.split('-').map(Number);
      return new Date(year, month - 1, day);
    }
    return val;
  }),
  payRate: z.union([z.string(), z.number()]).transform(val => String(val)),
  baseCommission: z.union([z.string(), z.number()]).transform(val => String(val)),
  tierCommission: z.union([z.string(), z.number()]).transform(val => String(val)),
  threshold: z.union([z.string(), z.number()]).transform(val => String(val)),
  insideSaleCommission: z.union([z.string(), z.number()]).transform(val => String(val)),
});
export const insertSalesEntrySchema = createInsertSchema(salesEntries).omit({ id: true }).extend({
  date: z.union([z.string(), z.date()]).transform(val => {
    if (typeof val === 'string') {
      // Parse YYYY-MM-DD as local date to avoid UTC conversion
      const [year, month, day] = val.split('-').map(Number);
      return new Date(year, month - 1, day);
    }
    return val;
  }),
  total: z.union([z.string(), z.number()]).transform(val => String(val)),
  tax: z.union([z.string(), z.number()]).transform(val => String(val)),
  netTotal: z.union([z.string(), z.number()]).transform(val => String(val)),
  tips: z.union([z.string(), z.number(), z.undefined()]).transform(val => val === undefined ? undefined : String(val)).optional(),
  note: z.string().optional(),
  isInsideSale: z.boolean().optional(),
  editHistory: z.any().optional(), // Array of edit history entries
});
export const insertInsideSalesEntrySchema = createInsertSchema(insideSalesEntries).omit({ id: true }).extend({
  date: z.union([z.string(), z.date()]).transform(val => {
    if (typeof val === 'string') {
      const [year, month, day] = val.split('-').map(Number);
      return new Date(year, month - 1, day);
    }
    return val;
  }),
  amount: z.union([z.string(), z.number()]).transform(val => String(val)),
  commission: z.union([z.string(), z.number()]).transform(val => String(val)),
});
export const insertAdditionalPayEntrySchema = createInsertSchema(additionalPayEntries).omit({ id: true }).extend({
  date: z.union([z.string(), z.date()]).transform(val => {
    if (typeof val === 'string') {
      const [year, month, day] = val.split('-').map(Number);
      return new Date(year, month - 1, day);
    }
    return val;
  }),
  amount: z.union([z.string(), z.number()]).transform(val => String(val)),
});
export const insertRefundSchema = createInsertSchema(refunds).omit({ id: true }).extend({
  refundDate: z.union([z.string(), z.date()]).transform(val => {
    if (typeof val === 'string') {
      const [year, month, day] = val.split('-').map(Number);
      return new Date(year, month - 1, day);
    }
    return val;
  }),
  refundAmount: z.union([z.string(), z.number()]).transform(val => String(val)),
  commissionPercent: z.union([z.string(), z.number()]).transform(val => String(val)),
  amountOwed: z.union([z.string(), z.number()]).transform(val => String(val)),
  amountPaidBack: z.union([z.string(), z.number()]).transform(val => String(val)),
  datePaid: z.union([z.string(), z.date(), z.null(), z.undefined()]).transform(val => {
    if (val === null || val === undefined) return null;
    if (typeof val === 'string') {
      const [year, month, day] = val.split('-').map(Number);
      return new Date(year, month - 1, day);
    }
    return val;
  }).optional().nullable(),
});
const breakSchema = z.object({
  startTime: z.string(),
  endTime: z.string(),
});

export const insertHoursEntrySchema = createInsertSchema(hoursEntries).omit({ id: true }).extend({
  date: z.union([z.string(), z.date()]).transform(val => {
    if (typeof val === 'string') {
      const [year, month, day] = val.split('-').map(Number);
      return new Date(year, month - 1, day);
    }
    return val;
  }),
  regularHours: z.union([z.string(), z.number()]).transform(val => String(val)),
  ptoHours: z.union([z.string(), z.number()]).transform(val => String(val)),
  wfhHours: z.union([z.string(), z.number()]).transform(val => String(val)),
  eventHours: z.union([z.string(), z.number()]).transform(val => String(val)),
  otherHours: z.union([z.string(), z.number()]).transform(val => String(val)),
  startTime: z.string().optional(),
  endTime: z.string().optional(),
  breaks: z.array(breakSchema).optional(),
  customPayRate: z.union([z.string(), z.number(), z.null(), z.undefined()]).transform(val => 
    val === null || val === undefined ? null : String(val)
  ).optional().nullable(),
  note: z.string().optional(),
}).refine(
  (data) => {
    const otherHours = parseFloat(data.otherHours) || 0;
    if (otherHours > 0 && (!data.note || data.note.trim() === '')) {
      return false;
    }
    return true;
  },
  {
    message: "Note is required when logging Other hours",
    path: ["note"],
  }
);
export const insertPayrollPeriodSchema = createInsertSchema(payrollPeriods).omit({ id: true }).extend({
  startDate: z.union([z.string(), z.date()]).transform(val => {
    if (typeof val === 'string') {
      const [year, month, day] = val.split('-').map(Number);
      return new Date(year, month - 1, day);
    }
    return val;
  }),
  endDate: z.union([z.string(), z.date()]).transform(val => {
    if (typeof val === 'string') {
      const [year, month, day] = val.split('-').map(Number);
      return new Date(year, month - 1, day);
    }
    return val;
  }),
  payDate: z.union([z.string(), z.date()]).transform(val => {
    if (typeof val === 'string') {
      const [year, month, day] = val.split('-').map(Number);
      return new Date(year, month - 1, day);
    }
    return val;
  }),
});
export const insertPayrollCompletionSchema = createInsertSchema(payrollCompletion).omit({ id: true });
export const insertBalanceForwardSchema = createInsertSchema(balanceForward).omit({ id: true, createdAt: true, updatedAt: true }).extend({
  amount: z.union([z.string(), z.number()]).transform(val => String(val)),
});
export const insertPayrollNoteSchema = createInsertSchema(payrollNotes).omit({ id: true, createdBy: true, createdAt: true, updatedAt: true });
export const insertMonthlySummarySchema = createInsertSchema(monthlyCommissionSummaries).omit({ id: true, lastUpdated: true }).extend({
  totalSales: z.union([z.string(), z.number()]).transform(val => String(val)),
  baseCommission: z.union([z.string(), z.number()]).transform(val => String(val)),
  tierCommission: z.union([z.string(), z.number()]).transform(val => String(val)),
  totalCommission: z.union([z.string(), z.number()]).transform(val => String(val)),
  currentRate: z.union([z.string(), z.number()]).transform(val => String(val)),
});
export const insertLocationSchema = createInsertSchema(locations).omit({ id: true });
export const insertUserStaffAccessSchema = createInsertSchema(userStaffAccess).omit({ id: true });
export const insertClientSchema = createInsertSchema(clients).omit({ id: true, createdAt: true });
export const insertCampaignSchema = createInsertSchema(campaigns).omit({ id: true, createdAt: true, updatedAt: true }).extend({
  staffIds: z.array(z.string()).min(1, "At least one staff member is required"),
  budget: z.union([z.string(), z.number()]).transform(val => String(val)),
  spent: z.union([z.string(), z.number()]).transform(val => String(val)),
  leads: z.number().int().min(0),
  appointmentGoal: z.number().int().min(0),
  appointmentsPerWeek: z.number().int().min(0),
  newConsultsBooked: z.number().int().min(0),
  closingRate: z.union([z.string(), z.number()]).transform(val => String(val)),
  appointmentsFromGoalBooked: z.number().int().min(0),
});

const dosageSchema = z.object({
  doseNumber: z.number().int().min(1).max(16),
  dateApplied: z.union([z.string(), z.date()]).transform(val => typeof val === 'string' ? val : val.toISOString()),
  units: z.union([z.string(), z.number()]).transform(val => typeof val === 'string' ? parseFloat(val) : val),
  weight: z.union([z.string(), z.number()]).transform(val => typeof val === 'string' ? parseFloat(val) : val),
});

export const insertWeightLossShotSchema = createInsertSchema(weightLossShots).omit({ id: true, createdAt: true }).extend({
  amount: z.union([z.string(), z.number()]).transform(val => String(val)),
  unitsSold: z.union([z.string(), z.number()]).transform(val => String(val)),
  dateSold: z.union([z.string(), z.date()]).transform(val => typeof val === 'string' ? new Date(val) : val),
  drVisitDate: z.union([z.string(), z.date()]).transform(val => typeof val === 'string' ? new Date(val) : val),
  startingWeight: z.union([z.string(), z.number()]).transform(val => String(val)),
  doseAmount: z.union([z.string(), z.number()]).transform(val => String(val)),
  dosages: z.array(dosageSchema),
});

// Types
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertStaff = z.infer<typeof insertStaffSchema>;
export type Staff = typeof staff.$inferSelect;
export type InsertStaffSettingsHistory = z.infer<typeof insertStaffSettingsHistorySchema>;
export type StaffSettingsHistory = typeof staffSettingsHistory.$inferSelect;
export type InsertSalesEntry = z.infer<typeof insertSalesEntrySchema>;
export type SalesEntry = typeof salesEntries.$inferSelect;
export type InsertInsideSalesEntry = z.infer<typeof insertInsideSalesEntrySchema>;
export type InsideSalesEntry = typeof insideSalesEntries.$inferSelect;
export type InsertAdditionalPayEntry = z.infer<typeof insertAdditionalPayEntrySchema>;
export type AdditionalPayEntry = typeof additionalPayEntries.$inferSelect;
export type InsertRefund = z.infer<typeof insertRefundSchema>;
export type Refund = typeof refunds.$inferSelect;
export type InsertHoursEntry = z.infer<typeof insertHoursEntrySchema>;
export type HoursEntry = typeof hoursEntries.$inferSelect;
export type InsertPayrollPeriod = z.infer<typeof insertPayrollPeriodSchema>;
export type PayrollPeriod = typeof payrollPeriods.$inferSelect;
export type InsertPayrollCompletion = z.infer<typeof insertPayrollCompletionSchema>;
export type PayrollCompletion = typeof payrollCompletion.$inferSelect;
export type InsertBalanceForward = z.infer<typeof insertBalanceForwardSchema>;
export type BalanceForward = typeof balanceForward.$inferSelect;
export type InsertPayrollNote = z.infer<typeof insertPayrollNoteSchema>;
export type PayrollNote = typeof payrollNotes.$inferSelect;
export type InsertMonthlySummary = z.infer<typeof insertMonthlySummarySchema>;
export type MonthlySummary = typeof monthlyCommissionSummaries.$inferSelect;
export type InsertLocation = z.infer<typeof insertLocationSchema>;
export type Location = typeof locations.$inferSelect;
export type InsertUserStaffAccess = z.infer<typeof insertUserStaffAccessSchema>;
export type UserStaffAccess = typeof userStaffAccess.$inferSelect;
export type InsertClient = z.infer<typeof insertClientSchema>;
export type Client = typeof clients.$inferSelect;
export type InsertCampaign = z.infer<typeof insertCampaignSchema>;
export type Campaign = typeof campaigns.$inferSelect;
export type InsertWeightLossShot = z.infer<typeof insertWeightLossShotSchema>;
export type WeightLossShot = typeof weightLossShots.$inferSelect;
