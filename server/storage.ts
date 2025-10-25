import { 
  type User, 
  type InsertUser,
  type Staff,
  type InsertStaff,
  type StaffSettingsHistory,
  type InsertStaffSettingsHistory,
  type SalesEntry,
  type InsertSalesEntry,
  type InsideSalesEntry,
  type InsertInsideSalesEntry,
  type AdditionalPayEntry,
  type InsertAdditionalPayEntry,
  type Refund,
  type InsertRefund,
  type HoursEntry,
  type InsertHoursEntry,
  type PayrollPeriod,
  type InsertPayrollPeriod,
  type PayrollCompletion,
  type InsertPayrollCompletion,
  type MonthlySummary,
  type InsertMonthlySummary,
  type Location,
  type InsertLocation,
  type Customer,
  type InsertCustomer,
  type Campaign,
  type InsertCampaign,
  users,
  staff,
  staffSettingsHistory,
  salesEntries,
  insideSalesEntries,
  additionalPayEntries,
  refunds,
  hoursEntries,
  payrollPeriods,
  payrollCompletion,
  monthlyCommissionSummaries,
  locations,
  customers,
  campaigns,
  userStaffAccess,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, gte, lte, desc, inArray, sql } from "drizzle-orm";

export interface IStorage {
  // User methods
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getAllUsers(): Promise<User[]>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, user: Partial<Omit<InsertUser, 'password'>>): Promise<User>;
  updateUserPassword(id: string, hashedPassword: string): Promise<void>;
  deleteUser(id: string): Promise<void>;
  
  // User-Staff Access methods (for managers)
  getUserAccessibleStaff(userId: string): Promise<Staff[]>;
  addUserStaffAccess(userId: string, staffId: string): Promise<void>;
  removeUserStaffAccess(userId: string, staffId: string): Promise<void>;
  setUserStaffAccess(userId: string, staffIds: string[]): Promise<void>;
  
  // Staff methods
  getStaff(id: string): Promise<Staff | undefined>;
  getAllStaff(): Promise<Staff[]>;
  createStaff(staffMember: InsertStaff): Promise<Staff>;
  updateStaff(id: string, staffMember: Partial<InsertStaff>): Promise<Staff>;
  deleteStaff(id: string): Promise<void>;
  
  // Staff Settings History methods
  createStaffSettingsHistory(history: InsertStaffSettingsHistory): Promise<StaffSettingsHistory>;
  getStaffSettingsHistory(staffId: string): Promise<StaffSettingsHistory[]>;
  
  // Sales entry methods
  getSalesEntries(staffId?: string, startDate?: Date, endDate?: Date): Promise<SalesEntry[]>;
  createSalesEntry(entry: InsertSalesEntry): Promise<SalesEntry>;
  updateSalesEntry(id: string, entry: Partial<InsertSalesEntry>): Promise<SalesEntry>;
  deleteSalesEntry(id: string): Promise<void>;
  
  // Inside sales entry methods
  getInsideSalesEntries(staffId?: string, startDate?: Date, endDate?: Date): Promise<InsideSalesEntry[]>;
  createInsideSalesEntry(entry: InsertInsideSalesEntry): Promise<InsideSalesEntry>;
  updateInsideSalesEntry(id: string, entry: Partial<InsertInsideSalesEntry>): Promise<InsideSalesEntry>;
  deleteInsideSalesEntry(id: string): Promise<void>;
  
  // Additional pay entry methods
  getAdditionalPayEntries(staffId?: string, startDate?: Date, endDate?: Date): Promise<AdditionalPayEntry[]>;
  createAdditionalPayEntry(entry: InsertAdditionalPayEntry): Promise<AdditionalPayEntry>;
  updateAdditionalPayEntry(id: string, entry: Partial<InsertAdditionalPayEntry>): Promise<AdditionalPayEntry>;
  deleteAdditionalPayEntry(id: string): Promise<void>;
  
  // Refund methods
  getRefunds(staffId?: string, startDate?: Date, endDate?: Date): Promise<Refund[]>;
  createRefund(refund: InsertRefund): Promise<Refund>;
  updateRefund(id: string, refund: Partial<InsertRefund>): Promise<Refund>;
  deleteRefund(id: string): Promise<void>;
  
  // Hours entry methods
  getHoursEntries(staffId?: string, startDate?: Date, endDate?: Date): Promise<HoursEntry[]>;
  createHoursEntry(entry: InsertHoursEntry): Promise<HoursEntry>;
  updateHoursEntry(id: string, entry: Partial<InsertHoursEntry>): Promise<HoursEntry>;
  deleteHoursEntry(id: string): Promise<void>;
  
  // Payroll period methods
  getPayrollPeriods(includeArchived?: boolean): Promise<PayrollPeriod[]>;
  getCurrentPayrollPeriod(): Promise<PayrollPeriod | undefined>;
  createPayrollPeriod(period: InsertPayrollPeriod): Promise<PayrollPeriod>;
  archivePayrollPeriod(id: string): Promise<void>;
  unarchivePayrollPeriod(id: string): Promise<void>;
  deletePayrollPeriod(id: string): Promise<void>;
  
  // Payroll completion methods
  getPayrollCompletion(staffId: string, periodId: string): Promise<PayrollCompletion | undefined>;
  updatePayrollCompletion(staffId: string, periodId: string, isComplete: boolean): Promise<PayrollCompletion>;
  
  // Monthly summary methods
  getMonthlySummaries(staffId: string, months: string[]): Promise<MonthlySummary[]>;
  upsertMonthlySummary(summary: InsertMonthlySummary): Promise<MonthlySummary>;
  
  // Location methods
  getAllLocations(): Promise<Location[]>;
  createLocation(location: InsertLocation): Promise<Location>;
  updateLocation(id: string, location: Partial<InsertLocation>): Promise<Location>;
  deleteLocation(id: string): Promise<void>;
  findOrCreateLocation(name: string): Promise<Location>;
  
  // Customer methods
  getCustomers(location?: string): Promise<Customer[]>;
  getCustomer(id: string): Promise<Customer | undefined>;
  createCustomer(customer: InsertCustomer): Promise<Customer>;
  updateCustomer(id: string, customer: Partial<InsertCustomer>): Promise<Customer>;
  deleteCustomer(id: string): Promise<void>;
  findOrCreateCustomer(name: string, location: string): Promise<Customer>;
  
  // Campaign methods
  getCampaigns(location?: string): Promise<Campaign[]>;
  getCampaign(id: string): Promise<Campaign | undefined>;
  createCampaign(campaign: InsertCampaign): Promise<Campaign>;
  updateCampaign(id: string, campaign: Partial<InsertCampaign>): Promise<Campaign>;
  deleteCampaign(id: string): Promise<void>;
  
  // Dashboard analytics methods
  getDashboardAnalytics(month?: string): Promise<{
    entryCounts: {
      sales: number;
      insideSales: number;
      hours: number;
      additionalPay: number;
      refunds: number;
    };
    locationRevenues: Array<{ 
      location: string; 
      revenue: string; 
      count: number;
      staffBreakdown: Array<{ staffId: string; staffName: string; revenue: string }>;
    }>;
    revenueGrowth: Array<{ month: string; revenue: string }>;
  }>;
}

export class DbStorage implements IStorage {
  // User methods
  async getUser(id: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
    return result[0];
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.username, username)).limit(1);
    return result[0];
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users);
  }

  async createUser(user: InsertUser): Promise<User> {
    const result = await db.insert(users).values(user).returning();
    return result[0];
  }

  async updateUser(id: string, user: Partial<Omit<InsertUser, 'password'>>): Promise<User> {
    const result = await db.update(users).set(user).where(eq(users.id, id)).returning();
    return result[0];
  }

  async updateUserPassword(id: string, hashedPassword: string): Promise<void> {
    await db.update(users).set({ password: hashedPassword }).where(eq(users.id, id));
  }

  async deleteUser(id: string): Promise<void> {
    await db.delete(users).where(eq(users.id, id));
  }

  // User-Staff Access methods (for managers)
  async getUserAccessibleStaff(userId: string): Promise<Staff[]> {
    const accessRecords = await db
      .select({ staff })
      .from(userStaffAccess)
      .innerJoin(staff, eq(userStaffAccess.staffId, staff.id))
      .where(eq(userStaffAccess.userId, userId));
    
    return accessRecords.map(record => record.staff);
  }

  async addUserStaffAccess(userId: string, staffId: string): Promise<void> {
    await db.insert(userStaffAccess).values({ userId, staffId }).onConflictDoNothing();
  }

  async removeUserStaffAccess(userId: string, staffId: string): Promise<void> {
    await db.delete(userStaffAccess)
      .where(and(
        eq(userStaffAccess.userId, userId),
        eq(userStaffAccess.staffId, staffId)
      ));
  }

  async setUserStaffAccess(userId: string, staffIds: string[]): Promise<void> {
    // Remove all existing access for this user
    await db.delete(userStaffAccess).where(eq(userStaffAccess.userId, userId));
    
    // Add new access records
    if (staffIds.length > 0) {
      await db.insert(userStaffAccess).values(
        staffIds.map(staffId => ({ userId, staffId }))
      );
    }
  }

  // Staff methods
  async getStaff(id: string): Promise<Staff | undefined> {
    const result = await db.select().from(staff).where(eq(staff.id, id)).limit(1);
    return result[0];
  }

  async getAllStaff(): Promise<Staff[]> {
    return await db.select().from(staff);
  }

  async createStaff(staffMember: InsertStaff): Promise<Staff> {
    const result = await db.insert(staff).values(staffMember).returning();
    return result[0];
  }

  async updateStaff(id: string, staffMember: Partial<InsertStaff>): Promise<Staff> {
    const result = await db.update(staff).set(staffMember).where(eq(staff.id, id)).returning();
    return result[0];
  }

  async deleteStaff(id: string): Promise<void> {
    await db.delete(staff).where(eq(staff.id, id));
  }

  // Staff Settings History methods
  async createStaffSettingsHistory(history: InsertStaffSettingsHistory): Promise<StaffSettingsHistory> {
    const result = await db.insert(staffSettingsHistory).values(history).returning();
    return result[0];
  }

  async getStaffSettingsHistory(staffId: string): Promise<StaffSettingsHistory[]> {
    return db.select().from(staffSettingsHistory)
      .where(eq(staffSettingsHistory.staffId, staffId))
      .orderBy(desc(staffSettingsHistory.effectiveDate));
  }

  // Sales entry methods
  async getSalesEntries(staffId?: string, startDate?: Date, endDate?: Date): Promise<SalesEntry[]> {
    let query = db.select().from(salesEntries);
    
    const conditions = [];
    if (staffId) conditions.push(eq(salesEntries.staffId, staffId));
    if (startDate) conditions.push(gte(salesEntries.date, startDate));
    if (endDate) conditions.push(lte(salesEntries.date, endDate));
    
    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as any;
    }
    
    return await query.orderBy(desc(salesEntries.date));
  }

  async createSalesEntry(entry: InsertSalesEntry): Promise<SalesEntry> {
    const result = await db.insert(salesEntries).values(entry).returning();
    return result[0];
  }

  async updateSalesEntry(id: string, entry: Partial<InsertSalesEntry>): Promise<SalesEntry> {
    const result = await db.update(salesEntries).set(entry).where(eq(salesEntries.id, id)).returning();
    return result[0];
  }

  async deleteSalesEntry(id: string): Promise<void> {
    await db.delete(salesEntries).where(eq(salesEntries.id, id));
  }

  // Inside sales entry methods
  async getInsideSalesEntries(staffId?: string, startDate?: Date, endDate?: Date): Promise<InsideSalesEntry[]> {
    let query = db.select().from(insideSalesEntries);
    
    const conditions = [];
    if (staffId) conditions.push(eq(insideSalesEntries.staffId, staffId));
    if (startDate) conditions.push(gte(insideSalesEntries.date, startDate));
    if (endDate) conditions.push(lte(insideSalesEntries.date, endDate));
    
    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as any;
    }
    
    return await query.orderBy(desc(insideSalesEntries.date));
  }

  async createInsideSalesEntry(entry: InsertInsideSalesEntry): Promise<InsideSalesEntry> {
    const result = await db.insert(insideSalesEntries).values(entry).returning();
    return result[0];
  }

  async updateInsideSalesEntry(id: string, entry: Partial<InsertInsideSalesEntry>): Promise<InsideSalesEntry> {
    const result = await db.update(insideSalesEntries).set(entry).where(eq(insideSalesEntries.id, id)).returning();
    return result[0];
  }

  async deleteInsideSalesEntry(id: string): Promise<void> {
    await db.delete(insideSalesEntries).where(eq(insideSalesEntries.id, id));
  }

  // Additional pay entry methods
  async getAdditionalPayEntries(staffId?: string, startDate?: Date, endDate?: Date): Promise<AdditionalPayEntry[]> {
    let query = db.select().from(additionalPayEntries);
    
    const conditions = [];
    if (staffId) conditions.push(eq(additionalPayEntries.staffId, staffId));
    if (startDate) conditions.push(gte(additionalPayEntries.date, startDate));
    if (endDate) conditions.push(lte(additionalPayEntries.date, endDate));
    
    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as any;
    }
    
    return await query.orderBy(desc(additionalPayEntries.date));
  }

  async createAdditionalPayEntry(entry: InsertAdditionalPayEntry): Promise<AdditionalPayEntry> {
    const result = await db.insert(additionalPayEntries).values(entry).returning();
    return result[0];
  }

  async updateAdditionalPayEntry(id: string, entry: Partial<InsertAdditionalPayEntry>): Promise<AdditionalPayEntry> {
    const result = await db.update(additionalPayEntries).set(entry).where(eq(additionalPayEntries.id, id)).returning();
    return result[0];
  }

  async deleteAdditionalPayEntry(id: string): Promise<void> {
    await db.delete(additionalPayEntries).where(eq(additionalPayEntries.id, id));
  }

  // Refund methods
  async getRefunds(staffId?: string, startDate?: Date, endDate?: Date): Promise<Refund[]> {
    let query = db.select().from(refunds);
    
    const conditions = [];
    if (staffId) conditions.push(eq(refunds.staffId, staffId));
    if (startDate) conditions.push(gte(refunds.refundDate, startDate));
    if (endDate) conditions.push(lte(refunds.refundDate, endDate));
    
    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as any;
    }
    
    return await query.orderBy(desc(refunds.refundDate));
  }

  async createRefund(refund: InsertRefund): Promise<Refund> {
    const result = await db.insert(refunds).values(refund).returning();
    return result[0];
  }

  async updateRefund(id: string, refund: Partial<InsertRefund>): Promise<Refund> {
    const result = await db.update(refunds).set(refund).where(eq(refunds.id, id)).returning();
    return result[0];
  }

  async deleteRefund(id: string): Promise<void> {
    await db.delete(refunds).where(eq(refunds.id, id));
  }

  // Hours entry methods
  async getHoursEntries(staffId?: string, startDate?: Date, endDate?: Date): Promise<HoursEntry[]> {
    let query = db.select().from(hoursEntries);
    
    const conditions = [];
    if (staffId) conditions.push(eq(hoursEntries.staffId, staffId));
    if (startDate) conditions.push(gte(hoursEntries.date, startDate.toISOString().split('T')[0]));
    if (endDate) conditions.push(lte(hoursEntries.date, endDate.toISOString().split('T')[0]));
    
    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as any;
    }
    
    return await query.orderBy(desc(hoursEntries.date));
  }

  async createHoursEntry(entry: InsertHoursEntry): Promise<HoursEntry> {
    const result = await db.insert(hoursEntries).values(entry).returning();
    return result[0];
  }

  async updateHoursEntry(id: string, entry: Partial<InsertHoursEntry>): Promise<HoursEntry> {
    const result = await db.update(hoursEntries).set(entry).where(eq(hoursEntries.id, id)).returning();
    return result[0];
  }

  async deleteHoursEntry(id: string): Promise<void> {
    await db.delete(hoursEntries).where(eq(hoursEntries.id, id));
  }

  // Payroll period methods
  async getPayrollPeriods(includeArchived: boolean = false): Promise<PayrollPeriod[]> {
    let query = db.select().from(payrollPeriods);
    
    if (!includeArchived) {
      query = query.where(eq(payrollPeriods.isArchived, false)) as any;
    }
    
    return await query.orderBy(payrollPeriods.startDate);
  }

  async getCurrentPayrollPeriod(): Promise<PayrollPeriod | undefined> {
    const now = new Date().toISOString().split('T')[0];
    const result = await db.select()
      .from(payrollPeriods)
      .where(and(
        lte(payrollPeriods.startDate, now),
        gte(payrollPeriods.endDate, now),
        eq(payrollPeriods.isArchived, false)
      ))
      .limit(1);
    return result[0];
  }

  async createPayrollPeriod(period: InsertPayrollPeriod): Promise<PayrollPeriod> {
    const result = await db.insert(payrollPeriods).values(period).returning();
    return result[0];
  }

  async archivePayrollPeriod(id: string): Promise<void> {
    await db.update(payrollPeriods).set({ isArchived: true }).where(eq(payrollPeriods.id, id));
  }

  async unarchivePayrollPeriod(id: string): Promise<void> {
    await db.update(payrollPeriods).set({ isArchived: false }).where(eq(payrollPeriods.id, id));
  }

  async deletePayrollPeriod(id: string): Promise<void> {
    await db.delete(payrollPeriods).where(eq(payrollPeriods.id, id));
  }

  // Payroll completion methods
  async getPayrollCompletion(staffId: string, periodId: string): Promise<PayrollCompletion | undefined> {
    const result = await db.select()
      .from(payrollCompletion)
      .where(and(
        eq(payrollCompletion.staffId, staffId),
        eq(payrollCompletion.periodId, periodId)
      ))
      .limit(1);
    return result[0];
  }

  async updatePayrollCompletion(staffId: string, periodId: string, isComplete: boolean): Promise<PayrollCompletion> {
    // Use upsert with onConflict to handle duplicates idempotently
    const result = await db.insert(payrollCompletion)
      .values({ staffId, periodId, isComplete })
      .onConflictDoUpdate({
        target: [payrollCompletion.staffId, payrollCompletion.periodId],
        set: { isComplete },
      })
      .returning();
    return result[0];
  }

  // Monthly summary methods
  async getMonthlySummaries(staffId: string, months: string[]): Promise<MonthlySummary[]> {
    if (months.length === 0) return [];
    
    const result = await db
      .select()
      .from(monthlyCommissionSummaries)
      .where(
        and(
          eq(monthlyCommissionSummaries.staffId, staffId),
          inArray(monthlyCommissionSummaries.month, months)
        )
      )
      .orderBy(monthlyCommissionSummaries.month);
    
    return result;
  }

  async upsertMonthlySummary(summary: InsertMonthlySummary): Promise<MonthlySummary> {
    // Try to find existing summary
    const existing = await db
      .select()
      .from(monthlyCommissionSummaries)
      .where(
        and(
          eq(monthlyCommissionSummaries.staffId, summary.staffId),
          eq(monthlyCommissionSummaries.month, summary.month)
        )
      )
      .limit(1);

    if (existing.length > 0) {
      // Update existing
      const result = await db
        .update(monthlyCommissionSummaries)
        .set({ ...summary, lastUpdated: new Date() })
        .where(eq(monthlyCommissionSummaries.id, existing[0].id))
        .returning();
      return result[0];
    } else {
      // Insert new
      const result = await db
        .insert(monthlyCommissionSummaries)
        .values(summary)
        .returning();
      return result[0];
    }
  }

  // Location methods
  async getAllLocations(): Promise<Location[]> {
    return await db.select().from(locations).orderBy(locations.displayOrder);
  }

  async createLocation(location: InsertLocation): Promise<Location> {
    const result = await db.insert(locations).values(location).returning();
    return result[0];
  }

  async updateLocation(id: string, location: Partial<InsertLocation>): Promise<Location> {
    const result = await db.update(locations).set(location).where(eq(locations.id, id)).returning();
    return result[0];
  }

  async deleteLocation(id: string): Promise<void> {
    await db.delete(locations).where(eq(locations.id, id));
  }
  
  async findOrCreateLocation(name: string): Promise<Location> {
    console.log('[findOrCreateLocation] Looking for location:', name);
    // Try to find existing location
    const existing = await db.select()
      .from(locations)
      .where(eq(locations.name, name))
      .limit(1);
    
    if (existing.length > 0) {
      console.log('[findOrCreateLocation] Found existing location:', existing[0]);
      return existing[0];
    }
    
    console.log('[findOrCreateLocation] Creating new location:', name);
    // Create new location if not found
    // Set displayOrder to the max existing displayOrder + 1
    const maxOrder = await db.select({ max: sql<number>`COALESCE(MAX(${locations.displayOrder}), -1)` })
      .from(locations);
    const nextOrder = (maxOrder[0]?.max ?? -1) + 1;
    
    const newLocation = await this.createLocation({ name, displayOrder: nextOrder });
    console.log('[findOrCreateLocation] Created location:', newLocation);
    return newLocation;
  }
  
  // Customer methods
  async getCustomers(location?: string): Promise<Customer[]> {
    let query = db.select().from(customers);
    
    if (location) {
      query = query.where(eq(customers.location, location)) as any;
    }
    
    return await query.orderBy(desc(customers.createdAt));
  }
  
  async getCustomer(id: string): Promise<Customer | undefined> {
    const result = await db.select().from(customers).where(eq(customers.id, id)).limit(1);
    return result[0];
  }
  
  async createCustomer(customer: InsertCustomer): Promise<Customer> {
    const result = await db.insert(customers).values(customer).returning();
    return result[0];
  }
  
  async updateCustomer(id: string, customer: Partial<InsertCustomer>): Promise<Customer> {
    const result = await db.update(customers).set(customer).where(eq(customers.id, id)).returning();
    return result[0];
  }
  
  async deleteCustomer(id: string): Promise<void> {
    await db.delete(customers).where(eq(customers.id, id));
  }
  
  async findOrCreateCustomer(name: string, location: string): Promise<Customer> {
    // First ensure the location exists
    await this.findOrCreateLocation(location);
    
    // Try to find existing customer with this name and location
    const existing = await db.select()
      .from(customers)
      .where(and(
        eq(customers.name, name),
        eq(customers.location, location)
      ))
      .limit(1);
    
    if (existing.length > 0) {
      return existing[0];
    }
    
    // Create new customer if not found
    return await this.createCustomer({ name, location });
  }
  
  // Campaign methods
  async getCampaigns(location?: string): Promise<Campaign[]> {
    let query = db.select().from(campaigns);
    
    if (location) {
      query = query.where(eq(campaigns.location, location)) as any;
    }
    
    return await query.orderBy(desc(campaigns.createdAt));
  }
  
  async getCampaign(id: string): Promise<Campaign | undefined> {
    const result = await db.select().from(campaigns).where(eq(campaigns.id, id)).limit(1);
    return result[0];
  }
  
  async createCampaign(campaign: InsertCampaign): Promise<Campaign> {
    const result = await db.insert(campaigns).values(campaign).returning();
    return result[0];
  }
  
  async updateCampaign(id: string, campaign: Partial<InsertCampaign>): Promise<Campaign> {
    const updateData = { ...campaign, updatedAt: new Date() };
    const result = await db.update(campaigns).set(updateData).where(eq(campaigns.id, id)).returning();
    if (!result[0]) {
      throw new Error('Campaign not found');
    }
    return result[0];
  }
  
  async deleteCampaign(id: string): Promise<void> {
    await db.delete(campaigns).where(eq(campaigns.id, id));
  }
  
  async getDashboardAnalytics(month?: string) {
    // Build month filter condition if month is provided (format: "yyyy-MM")
    const monthFilter = month 
      ? sql`to_char(${salesEntries.date}, 'YYYY-MM') = ${month}`
      : undefined;
    
    const [salesCount] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(salesEntries)
      .where(monthFilter);
    
    const [insideSalesCount] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(insideSalesEntries)
      .where(month ? sql`to_char(${insideSalesEntries.date}, 'YYYY-MM') = ${month}` : undefined);
    
    const [hoursCount] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(hoursEntries)
      .where(month ? sql`to_char(${hoursEntries.date}, 'YYYY-MM') = ${month}` : undefined);
    
    const [additionalPayCount] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(additionalPayEntries)
      .where(month ? sql`to_char(${additionalPayEntries.date}, 'YYYY-MM') = ${month}` : undefined);
    
    const [refundsCount] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(refunds)
      .where(month ? sql`to_char(${refunds.refundDate}, 'YYYY-MM') = ${month}` : undefined);
    
    const locationRevenues = await db
      .select({
        location: salesEntries.location,
        revenue: sql<string>`coalesce(sum(${salesEntries.netTotal}), 0)::text`,
        count: sql<number>`count(*)::int`,
      })
      .from(salesEntries)
      .where(monthFilter)
      .groupBy(salesEntries.location)
      .orderBy(sql`coalesce(sum(${salesEntries.netTotal}), 0) desc`);
    
    const staffBreakdown = await db
      .select({
        location: salesEntries.location,
        staffId: salesEntries.staffId,
        staffName: staff.name,
        revenue: sql<string>`coalesce(sum(${salesEntries.netTotal}), 0)::text`,
      })
      .from(salesEntries)
      .innerJoin(staff, eq(salesEntries.staffId, staff.id))
      .where(monthFilter)
      .groupBy(salesEntries.location, salesEntries.staffId, staff.name)
      .orderBy(salesEntries.location, sql`coalesce(sum(${salesEntries.netTotal}), 0) desc`);
    
    const locationRevenuesWithStaff = locationRevenues.map(loc => ({
      ...loc,
      staffBreakdown: staffBreakdown
        .filter(sb => sb.location === loc.location)
        .map(sb => ({
          staffId: sb.staffId,
          staffName: sb.staffName,
          revenue: sb.revenue,
        })),
    }));
    
    const revenueGrowth = await db
      .select({
        month: sql<string>`to_char(${salesEntries.date}, 'YYYY-MM')`,
        revenue: sql<string>`coalesce(sum(${salesEntries.netTotal}), 0)::text`,
      })
      .from(salesEntries)
      .groupBy(sql`to_char(${salesEntries.date}, 'YYYY-MM')`)
      .orderBy(sql`to_char(${salesEntries.date}, 'YYYY-MM') desc`)
      .limit(12);
    
    return {
      entryCounts: {
        sales: salesCount?.count || 0,
        insideSales: insideSalesCount?.count || 0,
        hours: hoursCount?.count || 0,
        additionalPay: additionalPayCount?.count || 0,
        refunds: refundsCount?.count || 0,
      },
      locationRevenues: locationRevenuesWithStaff,
      revenueGrowth: revenueGrowth.reverse(),
    };
  }
}

export const storage = new DbStorage();
