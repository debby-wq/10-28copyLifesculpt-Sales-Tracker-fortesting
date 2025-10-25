import { db } from '../db';
import { staff, staffSettingsHistory } from '../../shared/schema';
import { sql, eq } from 'drizzle-orm';

/**
 * Migration script to populate initial staff settings history
 * This creates a historical record for each staff member with their current settings
 * The effective date is set to a past date to ensure all existing payroll data uses these settings
 */
async function populateStaffSettingsHistory() {
  try {
    console.log('Populating initial staff settings history...');
    
    // Get all current staff
    const allStaff = await db.select().from(staff);
    
    // For each staff member, create an initial history record with their current settings
    // Use a date far in the past (2020-01-01) to ensure all existing data uses these settings
    const initialEffectiveDate = new Date('2020-01-01');
    
    for (const staffMember of allStaff) {
      // Check if history already exists for this staff member
      const existingHistory = await db
        .select()
        .from(staffSettingsHistory)
        .where(eq(staffSettingsHistory.staffId, staffMember.id))
        .limit(1);
      
      if (existingHistory.length === 0) {
        await db.insert(staffSettingsHistory).values({
          staffId: staffMember.id,
          effectiveDate: initialEffectiveDate,
          payType: staffMember.payType,
          payRate: staffMember.payRate,
          baseCommission: staffMember.baseCommission,
          tierCommission: staffMember.tierCommission,
          threshold: staffMember.threshold,
          insideSaleCommission: staffMember.insideSaleCommission,
          isInsideSales: staffMember.isInsideSales,
          createdBy: 'system_migration',
        });
        
        console.log(`Created initial history for staff: ${staffMember.name}`);
      } else {
        console.log(`History already exists for staff: ${staffMember.name}, skipping`);
      }
    }
    
    console.log('Staff settings history population complete!');
  } catch (error) {
    console.error('Error populating staff settings history:', error);
    throw error;
  }
}

export { populateStaffSettingsHistory };

// Run the migration when this file is executed
populateStaffSettingsHistory()
  .then(() => {
    console.log('Migration completed successfully');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Migration failed:', error);
    process.exit(1);
  });
