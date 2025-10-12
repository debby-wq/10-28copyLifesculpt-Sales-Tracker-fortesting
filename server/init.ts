import { db } from "./db";
import { staff, users, payrollPeriods } from "@shared/schema";
import { hashPassword } from "./auth";
import { count } from "drizzle-orm";

export async function initializeDatabase() {
  try {
    // Check if users already exist
    const result = await db.select({ count: count() }).from(users);
    const userCount = result[0]?.count || 0;

    if (userCount > 0) {
      console.log("Database already initialized with users");
      return;
    }

    console.log("Initializing database with default data...");

    // Create staff members
    const staffMembers = await db.insert(staff).values([
      {
        name: "John Smith",
        payType: "hourly",
        payRate: "25.00",
        baseCommission: "5.00",
        tierCommission: "10.00",
        threshold: "30000.00",
        insideSaleCommission: "30.00",
      },
      {
        name: "Sarah Johnson",
        payType: "salary",
        payRate: "2000.00",
        baseCommission: "5.00",
        tierCommission: "10.00",
        threshold: "30000.00",
        insideSaleCommission: "30.00",
      },
      {
        name: "Mike Williams",
        payType: "hourly",
        payRate: "22.50",
        baseCommission: "5.00",
        tierCommission: "10.00",
        threshold: "30000.00",
        insideSaleCommission: "30.00",
      },
    ]).returning();

    console.log(`Created ${staffMembers.length} staff members`);

    // Create users with password "password123"
    const password = await hashPassword("password123");
    
    await db.insert(users).values([
      {
        username: "john",
        password,
        staffId: staffMembers[0].id,
        isAdmin: false,
      },
      {
        username: "sarah",
        password,
        staffId: staffMembers[1].id,
        isAdmin: false,
      },
      {
        username: "mike",
        password,
        staffId: staffMembers[2].id,
        isAdmin: false,
      },
      {
        username: "admin",
        password,
        staffId: null,
        isAdmin: true,
      },
    ]);

    console.log("Created user accounts (password: password123)");

    // Create payroll periods (starting from Sept 27, 2025 - Saturday)
    const periods = [];
    const firstStartDate = new Date(2025, 8, 27); // Sept 27, 2025 (Saturday)
    
    for (let i = 0; i < 10; i++) {
      const startDate = new Date(firstStartDate);
      startDate.setDate(startDate.getDate() + (i * 14));
      
      const endDate = new Date(startDate);
      endDate.setDate(endDate.getDate() + 13);
      
      const payDate = new Date(endDate);
      payDate.setDate(payDate.getDate() + 7);
      
      periods.push({
        startDate: startDate.toISOString().split('T')[0],
        endDate: endDate.toISOString().split('T')[0],
        payDate: payDate.toISOString().split('T')[0],
      });
    }

    await db.insert(payrollPeriods).values(periods);
    console.log(`Created ${periods.length} payroll periods`);

    console.log("✅ Database initialization complete!");
  } catch (error) {
    console.error("Database initialization failed:", error);
    throw error;
  }
}
