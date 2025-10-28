import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { passport } from "./passport";
import type { User } from "@shared/schema";
import { updateAffectedMonthlySummaries } from "./services/commission";
import {
  insertStaffSchema,
  insertSalesEntrySchema,
  insertInsideSalesEntrySchema,
  insertAdditionalPayEntrySchema,
  insertRefundSchema,
  insertHoursEntrySchema,
  insertPayrollPeriodSchema,
  insertPayrollNoteSchema,
  insertLocationSchema,
  insertClientSchema,
  insertCampaignSchema,
  insertWeightLossShotSchema,
} from "@shared/schema";
import { z } from "zod";
import { hashPassword, comparePasswords } from "./auth";
import { randomBytes } from "crypto";

// Query parameter validation schema
const dateRangeQuerySchema = z.object({
  staffId: z.string().optional(),
  startDate: z.string()
    .refine((val) => !isNaN(new Date(val).getTime()), { message: "Invalid start date" })
    .optional(),
  endDate: z.string()
    .refine((val) => !isNaN(new Date(val).getTime()), { message: "Invalid end date" })
    .optional(),
}).partial();

// Helper to safely parse and validate data
function validateSchema<T>(schema: z.ZodSchema<T>, data: unknown, res: Response): T | null {
  const result = schema.safeParse(data);
  if (!result.success) {
    res.status(400).json({ error: "Validation failed", details: result.error.flatten() });
    return null;
  }
  return result.data;
}

// Helper to wrap async route handlers
const asyncHandler = (fn: (req: Request, res: Response) => Promise<void>) => {
  return (req: Request, res: Response, next: (err?: any) => void) => {
    Promise.resolve(fn(req, res)).catch(next);
  };
};

// Authentication middleware
function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (req.isAuthenticated()) {
    return next();
  }
  res.status(401).json({ error: "Authentication required" });
}

// Get current user from session
function getCurrentUser(req: Request): User | null {
  return (req.user as User) || null;
}

// Helper to check if user can access a specific staff member's data
async function canAccessStaffData(user: User, targetStaffId: string): Promise<boolean> {
  if (user.isAdmin) return true;
  if (user.staffId === targetStaffId) return true;
  if (user.role === 'manager') {
    const accessibleStaff = await storage.getUserAccessibleStaff(user.id);
    return accessibleStaff.some(s => s.id === targetStaffId);
  }
  return false;
}

export async function registerRoutes(app: Express): Promise<Server> {
  // ===== Authentication Routes =====
  app.post("/api/auth/login", (req, res, next) => {
    passport.authenticate("local", (err: any, user: User | false, info: any) => {
      if (err) {
        return next(err);
      }
      if (!user) {
        return res.status(401).json({ error: info?.message || "Invalid credentials" });
      }
      req.logIn(user, (err) => {
        if (err) {
          return next(err);
        }
        // Return user without password
        const { password, ...userWithoutPassword } = user;
        return res.json({ user: userWithoutPassword });
      });
    })(req, res, next);
  });

  app.post("/api/auth/logout", (req, res) => {
    req.logout((err) => {
      if (err) {
        return res.status(500).json({ error: "Logout failed" });
      }
      res.json({ success: true });
    });
  });

  app.get("/api/auth/me", asyncHandler(async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ error: "Not authenticated" });
    }
    const user = getCurrentUser(req);
    if (!user) {
      return res.status(401).json({ error: "Not authenticated" });
    }
    
    // For managers, get their accessible staff members
    let accessibleStaff = [];
    if (user.role === 'manager') {
      accessibleStaff = await storage.getUserAccessibleStaff(user.id);
    }
    
    // Return user without password
    const { password, ...userWithoutPassword } = user;
    res.json({ user: userWithoutPassword, accessibleStaff });
  }));

  // ===== User Management Routes =====
  // Get all users (admin only)
  app.get("/api/users", requireAuth, asyncHandler(async (req, res) => {
    const user = getCurrentUser(req);
    if (!user || !user.isAdmin) {
      res.status(403).json({ error: "Admin access required" });
      return;
    }

    const users = await storage.getAllUsers();
    // Return users without passwords
    const usersWithoutPasswords = users.map((u) => {
      const { password, ...userWithoutPassword } = u;
      return userWithoutPassword;
    });
    res.json(usersWithoutPasswords);
  }));

  // Create new user (admin only)
  app.post("/api/users", requireAuth, asyncHandler(async (req, res) => {
    const user = getCurrentUser(req);
    if (!user || !user.isAdmin) {
      res.status(403).json({ error: "Admin access required" });
      return;
    }

    const createUserSchema = z.object({
      username: z.string().min(1, "Username is required"),
      password: z.string().min(6, "Password must be at least 6 characters"),
      staffId: z.string().optional(),
      isAdmin: z.boolean().default(false),
      role: z.enum(['staff', 'manager', 'admin']).default('staff'),
      staffAssignments: z.array(z.string()).optional(), // For managers only
    });

    const validated = validateSchema(createUserSchema, req.body, res);
    if (!validated) return;

    // Check if username already exists
    const existingUser = await storage.getUserByUsername(validated.username);
    if (existingUser) {
      res.status(400).json({ error: "Username already exists" });
      return;
    }

    // Determine role based on isAdmin flag or explicit role
    let finalRole = validated.role;
    if (validated.isAdmin) {
      finalRole = 'admin';
    }

    // Hash password
    const hashedPassword = await hashPassword(validated.password);

    // Create user
    const newUser = await storage.createUser({
      username: validated.username,
      password: hashedPassword,
      staffId: validated.staffId || null,
      isAdmin: validated.isAdmin,
      role: finalRole,
    });

    // If role is manager and staff assignments provided, set them
    if (finalRole === 'manager' && validated.staffAssignments && validated.staffAssignments.length > 0) {
      await storage.setUserStaffAccess(newUser.id, validated.staffAssignments);
    }

    // Return user without password
    const { password, ...userWithoutPassword } = newUser;
    res.json(userWithoutPassword);
  }));

  // Change password
  app.patch("/api/users/:id/password", requireAuth, asyncHandler(async (req, res) => {
    const user = getCurrentUser(req);
    if (!user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const userId = req.params.id;

    // Users can only change their own password, unless they're admin
    if (userId !== user.id && !user.isAdmin) {
      res.status(403).json({ error: "You can only change your own password" });
      return;
    }

    // If changing own password (not admin changing someone else's), require current password
    const isChangingOwnPassword = userId === user.id;
    
    const changePasswordSchema = isChangingOwnPassword 
      ? z.object({
          currentPassword: z.string().min(1, "Current password is required"),
          newPassword: z.string().min(6, "Password must be at least 6 characters"),
        })
      : z.object({
          currentPassword: z.string().optional(),
          newPassword: z.string().min(6, "Password must be at least 6 characters"),
        });

    const validated = validateSchema(changePasswordSchema, req.body, res);
    if (!validated) return;

    // Get the target user
    const targetUser = await storage.getUser(userId);
    if (!targetUser) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    // If changing own password, verify current password (required now)
    if (isChangingOwnPassword && validated.currentPassword) {
      const isValid = await comparePasswords(validated.currentPassword, targetUser.password);
      if (!isValid) {
        res.status(401).json({ error: "Current password is incorrect" });
        return;
      }
    }

    // Hash new password
    const hashedPassword = await hashPassword(validated.newPassword);

    // Update password
    await storage.updateUserPassword(userId, hashedPassword);

    res.json({ success: true, message: "Password updated successfully" });
  }));

  // Reset password (admin only) - generates a new random password
  app.post("/api/users/:id/reset-password", requireAuth, asyncHandler(async (req, res) => {
    const user = getCurrentUser(req);
    if (!user || !user.isAdmin) {
      res.status(403).json({ error: "Admin access required" });
      return;
    }

    const userId = req.params.id;

    // Get the target user
    const targetUser = await storage.getUser(userId);
    if (!targetUser) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    // Generate a cryptographically secure random password
    const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%';
    const passwordLength = 12;
    const randomBuffer = randomBytes(passwordLength);
    const newPassword = Array.from(randomBuffer)
      .map(byte => chars[byte % chars.length])
      .join('');

    // Hash the new password
    const hashedPassword = await hashPassword(newPassword);

    // Update password
    await storage.updateUserPassword(userId, hashedPassword);

    // Return the plaintext password to the admin (only time it's visible)
    res.json({ 
      success: true, 
      message: "Password reset successfully",
      newPassword: newPassword,
      username: targetUser.username
    });
  }));

  // Update user (admin only)
  app.patch("/api/users/:id", requireAuth, asyncHandler(async (req, res) => {
    const user = getCurrentUser(req);
    if (!user || !user.isAdmin) {
      res.status(403).json({ error: "Admin access required" });
      return;
    }

    const updateUserSchema = z.object({
      username: z.string().min(1, "Username is required").optional(),
      staffId: z.string().nullable().optional(),
      isAdmin: z.boolean().optional(),
      role: z.enum(['staff', 'manager', 'admin']).optional(),
      staffAssignments: z.array(z.string()).optional(), // For managers only
    });

    const validated = validateSchema(updateUserSchema, req.body, res);
    if (!validated) return;

    // If username is being changed, check if it's already taken
    if (validated.username) {
      const existingUser = await storage.getUserByUsername(validated.username);
      if (existingUser && existingUser.id !== req.params.id) {
        res.status(400).json({ error: "Username already exists" });
        return;
      }
    }

    // Determine role based on isAdmin flag or explicit role
    let finalRole = validated.role;
    if (validated.isAdmin !== undefined) {
      finalRole = validated.isAdmin ? 'admin' : (finalRole || 'staff');
    }

    // Update user
    const updateData: any = {};
    if (validated.username) updateData.username = validated.username;
    if (validated.staffId !== undefined) updateData.staffId = validated.staffId;
    if (validated.isAdmin !== undefined) updateData.isAdmin = validated.isAdmin;
    if (finalRole) updateData.role = finalRole;

    const updatedUser = await storage.updateUser(req.params.id, updateData);

    // If staff assignments provided (for managers), update them
    if (validated.staffAssignments !== undefined) {
      await storage.setUserStaffAccess(req.params.id, validated.staffAssignments);
    }
    
    // Return user without password
    const { password, ...userWithoutPassword } = updatedUser;
    res.json(userWithoutPassword);
  }));

  // Delete user (admin only)
  app.delete("/api/users/:id", requireAuth, asyncHandler(async (req, res) => {
    const user = getCurrentUser(req);
    if (!user || !user.isAdmin) {
      res.status(403).json({ error: "Admin access required" });
      return;
    }

    // Prevent deleting own account
    if (req.params.id === user.id) {
      res.status(400).json({ error: "Cannot delete your own account" });
      return;
    }

    await storage.deleteUser(req.params.id);
    res.json({ success: true });
  }));

  // Get user staff assignments (admin only)
  app.get("/api/users/:id/staff-access", requireAuth, asyncHandler(async (req, res) => {
    const user = getCurrentUser(req);
    if (!user || !user.isAdmin) {
      res.status(403).json({ error: "Admin access required" });
      return;
    }

    const accessibleStaff = await storage.getUserAccessibleStaff(req.params.id);
    res.json(accessibleStaff);
  }));

  // ===== Staff Routes =====
  app.get("/api/staff", requireAuth, asyncHandler(async (req, res) => {
    const user = getCurrentUser(req);
    if (!user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    // Admins can see all staff
    if (user.isAdmin) {
      const allStaff = await storage.getAllStaff();
      res.json(allStaff);
    } 
    // Managers can see their assigned staff
    else if (user.role === 'manager') {
      const accessibleStaff = await storage.getUserAccessibleStaff(user.id);
      res.json(accessibleStaff);
    }
    // Regular users can only see themselves
    else if (user.staffId) {
      const staff = await storage.getStaff(user.staffId);
      res.json(staff ? [staff] : []);
    } else {
      res.json([]);
    }
  }));

  app.get("/api/staff/:id", requireAuth, asyncHandler(async (req, res) => {
    const user = getCurrentUser(req);
    if (!user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    // Check authorization
    if (!user.isAdmin && user.staffId !== req.params.id) {
      res.status(403).json({ error: "Forbidden" });
      return;
    }

    const staff = await storage.getStaff(req.params.id);
    if (!staff) {
      res.status(404).json({ error: "Staff member not found" });
      return;
    }
    res.json(staff);
  }));

  app.post("/api/staff", requireAuth, asyncHandler(async (req, res) => {
    const user = getCurrentUser(req);
    if (!user?.isAdmin) {
      res.status(403).json({ error: "Admin access required" });
      return;
    }

    const validated = validateSchema(insertStaffSchema, req.body, res);
    if (!validated) return;
    const staff = await storage.createStaff(validated);
    res.json(staff);
  }));

  app.patch("/api/staff/:id", requireAuth, asyncHandler(async (req, res) => {
    const user = getCurrentUser(req);
    if (!user?.isAdmin) {
      res.status(403).json({ error: "Admin access required" });
      return;
    }

    const validated = validateSchema(insertStaffSchema.partial().extend({
      effectiveDate: z.union([z.string(), z.date()]).optional().transform(val => 
        val ? (typeof val === 'string' ? new Date(val) : val) : undefined
      ),
    }), req.body, res);
    if (!validated) return;
    
    // Extract effective date if provided (defaults to today)
    const { effectiveDate, ...staffUpdates } = validated;
    const effectiveDateToUse = effectiveDate || new Date();
    
    // Check if any payment-related settings are being updated
    const paymentFields = ['payType', 'payRate', 'baseCommission', 'tierCommission', 'threshold', 'insideSaleCommission', 'isInsideSales'];
    const hasPaymentUpdates = paymentFields.some(field => field in staffUpdates);
    
    // If payment settings are changing, create a history record
    if (hasPaymentUpdates) {
      // Get current staff data to fill in any missing fields
      const currentStaff = await storage.getStaff(req.params.id);
      if (!currentStaff) {
        res.status(404).json({ error: "Staff member not found" });
        return;
      }
      
      // Create history record with new settings (fill in from current staff for fields not being updated)
      await storage.createStaffSettingsHistory({
        staffId: req.params.id,
        effectiveDate: effectiveDateToUse,
        payType: staffUpdates.payType || currentStaff.payType,
        payRate: staffUpdates.payRate || currentStaff.payRate,
        baseCommission: staffUpdates.baseCommission || currentStaff.baseCommission,
        tierCommission: staffUpdates.tierCommission || currentStaff.tierCommission,
        threshold: staffUpdates.threshold || currentStaff.threshold,
        insideSaleCommission: staffUpdates.insideSaleCommission || currentStaff.insideSaleCommission,
        isInsideSales: staffUpdates.isInsideSales !== undefined ? staffUpdates.isInsideSales : currentStaff.isInsideSales,
        createdBy: user.username,
      });
    }
    
    // Update the staff record
    const staff = await storage.updateStaff(req.params.id, staffUpdates);
    res.json(staff);
  }));

  app.delete("/api/staff/:id", requireAuth, asyncHandler(async (req, res) => {
    const user = getCurrentUser(req);
    if (!user?.isAdmin) {
      res.status(403).json({ error: "Admin access required" });
      return;
    }

    await storage.deleteStaff(req.params.id);
    res.json({ success: true });
  }));

  // Get staff settings for a specific date (returns historical settings)
  app.get("/api/staff/:id/settings-for-date", requireAuth, asyncHandler(async (req, res) => {
    const user = getCurrentUser(req);
    if (!user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    // Check authorization
    if (!user.isAdmin && user.staffId !== req.params.id) {
      res.status(403).json({ error: "Forbidden" });
      return;
    }

    const effectiveDate = req.query.date as string;
    if (!effectiveDate) {
      res.status(400).json({ error: "Date parameter is required" });
      return;
    }

    const { getPayrollSettingsForDate } = await import('./services/staffSettingsHistory');
    const settings = await getPayrollSettingsForDate(req.params.id, effectiveDate);
    
    if (!settings) {
      res.status(404).json({ error: "No settings found for this staff member on the specified date" });
      return;
    }
    
    res.json(settings);
  }));

  // Get staff settings history
  app.get("/api/staff/:id/settings-history", requireAuth, asyncHandler(async (req, res) => {
    const user = getCurrentUser(req);
    if (!user?.isAdmin) {
      res.status(403).json({ error: "Admin access required" });
      return;
    }

    const history = await storage.getStaffSettingsHistory(req.params.id);
    res.json(history);
  }));

  // ===== Sales Entry Routes =====
  app.get("/api/sales-entries", requireAuth, asyncHandler(async (req, res) => {
    const user = getCurrentUser(req);
    if (!user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const queryParams = validateSchema(dateRangeQuerySchema, req.query, res);
    if (!queryParams) return;
    
    // Determine which staff data user can access
    let staffId: string | undefined;
    if (user.isAdmin) {
      staffId = queryParams.staffId;
    } else if (user.role === 'manager') {
      // Managers can only access their assigned staff
      if (queryParams.staffId) {
        if (await canAccessStaffData(user, queryParams.staffId)) {
          staffId = queryParams.staffId;
        } else {
          res.status(403).json({ error: "Cannot access this staff member's data" });
          return;
        }
      } else {
        // No staffId provided - return entries for all accessible staff
        const accessibleStaff = await storage.getUserAccessibleStaff(user.id);
        const startDate = queryParams.startDate ? new Date(queryParams.startDate) : undefined;
        const endDate = queryParams.endDate ? new Date(queryParams.endDate) : undefined;
        const allEntries = [];
        for (const staff of accessibleStaff) {
          const staffEntries = await storage.getSalesEntries(staff.id, startDate, endDate);
          allEntries.push(...staffEntries);
        }
        res.json(allEntries);
        return;
      }
    } else {
      staffId = user.staffId || undefined;
    }
    
    const startDate = queryParams.startDate ? new Date(queryParams.startDate) : undefined;
    const endDate = queryParams.endDate ? new Date(queryParams.endDate) : undefined;
    
    const entries = await storage.getSalesEntries(staffId, startDate, endDate);
    res.json(entries);
  }));

  app.post("/api/sales-entries", requireAuth, asyncHandler(async (req, res) => {
    const user = getCurrentUser(req);
    if (!user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const validated = validateSchema(insertSalesEntrySchema, req.body, res);
    if (!validated) return;

    // Check if user can create entries for the target staff
    if (!await canAccessStaffData(user, validated.staffId)) {
      res.status(403).json({ error: "Cannot create entries for this staff member" });
      return;
    }

    // Auto-create client if doesn't exist
    if (validated.client && validated.location) {
      await storage.findOrCreateClient(validated.client, validated.location);
    }

    const entry = await storage.createSalesEntry(validated);
    
    // Update monthly commission summary
    await updateAffectedMonthlySummaries(storage, validated.staffId, [new Date(validated.date)]);
    
    res.json(entry);
  }));

  // Update display order for multiple entries (for drag-and-drop reordering)
  // MUST come before /:id route to avoid "update-order" being treated as an id
  app.patch("/api/sales-entries/update-order", requireAuth, asyncHandler(async (req, res) => {
    const user = getCurrentUser(req);
    if (!user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const { updates } = req.body as { updates: Array<{ id: string; displayOrder: number }> };
    
    if (!Array.isArray(updates)) {
      res.status(400).json({ error: "Invalid request format" });
      return;
    }

    // Verify user can access all entries
    const existing = await storage.getSalesEntries(undefined, undefined, undefined);
    for (const update of updates) {
      const entry = existing.find(e => e.id === update.id);
      if (!entry) {
        res.status(404).json({ error: `Entry ${update.id} not found` });
        return;
      }
      if (!await canAccessStaffData(user, entry.staffId)) {
        res.status(403).json({ error: "Cannot update these entries" });
        return;
      }
    }

    // Update display order for all entries
    for (const update of updates) {
      await storage.updateSalesEntry(update.id, { displayOrder: update.displayOrder });
    }

    res.json({ success: true });
  }));

  app.patch("/api/sales-entries/:id", requireAuth, asyncHandler(async (req, res) => {
    const user = getCurrentUser(req);
    if (!user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const validated = validateSchema(insertSalesEntrySchema.partial(), req.body, res);
    if (!validated) return;

    // Load existing entry to verify ownership
    const existing = await storage.getSalesEntries(undefined, undefined, undefined);
    const existingEntry = existing.find(e => e.id === req.params.id);
    
    if (!existingEntry) {
      res.status(404).json({ error: "Entry not found" });
      return;
    }

    // Check if user can access this entry
    if (!await canAccessStaffData(user, existingEntry.staffId)) {
      res.status(403).json({ error: "Cannot update this entry" });
      return;
    }

    // Prevent changing staffId unless admin
    if (!user.isAdmin && validated.staffId && validated.staffId !== existingEntry.staffId) {
      res.status(403).json({ error: "Cannot change staff assignment" });
      return;
    }

    // Auto-create client if client name or location changed
    const clientName = validated.client || existingEntry.client;
    const location = validated.location || existingEntry.location;
    if (clientName && location) {
      await storage.findOrCreateClient(clientName, location);
    }

    // Track changes for edit history
    const changes: Record<string, { from: any, to: any }> = {};
    const fieldsToTrack = ['location', 'invoice', 'date', 'client', 'salesClerk', 'itemService', 'total', 'tax', 'netTotal', 'tips', 'note', 'isInsideSale'] as const;
    
    for (const field of fieldsToTrack) {
      if ((validated as any)[field] !== undefined) {
        const oldValue = (existingEntry as any)[field];
        const newValue = (validated as any)[field];
        
        // Compare values (handling dates and numbers)
        const oldStr = oldValue instanceof Date ? oldValue.toISOString() : String(oldValue);
        const newStr = newValue instanceof Date ? newValue.toISOString() : String(newValue);
        
        if (oldStr !== newStr) {
          changes[field] = {
            from: oldValue instanceof Date ? oldValue.toISOString() : oldValue,
            to: newValue instanceof Date ? newValue.toISOString() : newValue
          };
        }
      }
    }

    // Add edit log entry if there are changes
    let updatedData: any = { ...validated };
    if (Object.keys(changes).length > 0) {
      const existingHistory = (existingEntry.editHistory as any[]) || [];
      const newHistoryEntry = {
        editedAt: new Date().toISOString(),
        editedBy: user.username,
        changes
      };
      updatedData.editHistory = [...existingHistory, newHistoryEntry];
    }

    const entry = await storage.updateSalesEntry(req.params.id, updatedData);
    
    // Update monthly commission summary for affected months
    const affectedDates = [];
    if (validated.date) {
      affectedDates.push(new Date(validated.date)); // New date
      affectedDates.push(new Date(existingEntry.date)); // Old date
    } else {
      affectedDates.push(new Date(existingEntry.date)); // Keep old date
    }
    await updateAffectedMonthlySummaries(storage, existingEntry.staffId, affectedDates);
    
    res.json(entry);
  }));

  app.delete("/api/sales-entries/:id", requireAuth, asyncHandler(async (req, res) => {
    const user = getCurrentUser(req);
    if (!user?.isAdmin) {
      res.status(403).json({ error: "Admin access required" });
      return;
    }

    // Get entry before deleting to know which month to update
    const existing = await storage.getSalesEntries(undefined, undefined, undefined);
    const entry = existing.find(e => e.id === req.params.id);
    
    if (!entry) {
      res.status(404).json({ error: "Entry not found" });
      return;
    }

    await storage.deleteSalesEntry(req.params.id);
    
    // Update monthly commission summary
    await updateAffectedMonthlySummaries(storage, entry.staffId, [new Date(entry.date)]);
    
    res.json({ success: true });
  }));

  // ===== Inside Sales Entry Routes =====
  app.get("/api/inside-sales-entries", requireAuth, asyncHandler(async (req, res) => {
    const user = getCurrentUser(req);
    if (!user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const queryParams = validateSchema(dateRangeQuerySchema, req.query, res);
    if (!queryParams) return;
    
    // Determine which staff data user can access
    let staffId: string | undefined;
    if (user.isAdmin) {
      staffId = queryParams.staffId;
    } else if (user.role === 'manager') {
      if (queryParams.staffId) {
        if (await canAccessStaffData(user, queryParams.staffId)) {
          staffId = queryParams.staffId;
        } else {
          res.status(403).json({ error: "Cannot access this staff member's data" });
          return;
        }
      } else {
        // No staffId provided - return entries for all accessible staff
        const accessibleStaff = await storage.getUserAccessibleStaff(user.id);
        const startDate = queryParams.startDate ? new Date(queryParams.startDate) : undefined;
        const endDate = queryParams.endDate ? new Date(queryParams.endDate) : undefined;
        const allEntries = [];
        for (const staff of accessibleStaff) {
          const staffEntries = await storage.getInsideSalesEntries(staff.id, startDate, endDate);
          allEntries.push(...staffEntries);
        }
        res.json(allEntries);
        return;
      }
    } else {
      staffId = user.staffId || undefined;
    }
    const startDate = queryParams.startDate ? new Date(queryParams.startDate) : undefined;
    const endDate = queryParams.endDate ? new Date(queryParams.endDate) : undefined;
    
    const entries = await storage.getInsideSalesEntries(staffId, startDate, endDate);
    res.json(entries);
  }));

  app.post("/api/inside-sales-entries", requireAuth, asyncHandler(async (req, res) => {
    const user = getCurrentUser(req);
    if (!user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const validated = validateSchema(insertInsideSalesEntrySchema, req.body, res);
    if (!validated) return;

    if (!user.isAdmin && validated.staffId !== user.staffId) {
      res.status(403).json({ error: "Can only create entries for yourself" });
      return;
    }

    const entry = await storage.createInsideSalesEntry(validated);
    res.json(entry);
  }));

  app.patch("/api/inside-sales-entries/:id", requireAuth, asyncHandler(async (req, res) => {
    const user = getCurrentUser(req);
    if (!user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const validated = validateSchema(insertInsideSalesEntrySchema.partial(), req.body, res);
    if (!validated) return;

    // Load existing entry to verify ownership
    const existing = await storage.getInsideSalesEntries(undefined, undefined, undefined);
    const existingEntry = existing.find(e => e.id === req.params.id);
    
    if (!existingEntry) {
      res.status(404).json({ error: "Entry not found" });
      return;
    }

    // Check if user can access this entry
    if (!await canAccessStaffData(user, existingEntry.staffId)) {
      res.status(403).json({ error: "Cannot update this entry" });
      return;
    }

    // Prevent changing staffId unless admin
    if (!user.isAdmin && validated.staffId && validated.staffId !== existingEntry.staffId) {
      res.status(403).json({ error: "Cannot change staff assignment" });
      return;
    }

    const entry = await storage.updateInsideSalesEntry(req.params.id, validated);
    res.json(entry);
  }));

  app.delete("/api/inside-sales-entries/:id", requireAuth, asyncHandler(async (req, res) => {
    const user = getCurrentUser(req);
    if (!user?.isAdmin) {
      res.status(403).json({ error: "Admin access required" });
      return;
    }

    await storage.deleteInsideSalesEntry(req.params.id);
    res.json({ success: true });
  }));

  // ===== Additional Pay Entry Routes =====
  app.get("/api/additional-pay-entries", requireAuth, asyncHandler(async (req, res) => {
    const user = getCurrentUser(req);
    if (!user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const queryParams = validateSchema(dateRangeQuerySchema, req.query, res);
    if (!queryParams) return;
    
    // Determine which staff data user can access
    let staffId: string | undefined;
    if (user.isAdmin) {
      staffId = queryParams.staffId;
    } else if (user.role === 'manager') {
      if (queryParams.staffId) {
        if (await canAccessStaffData(user, queryParams.staffId)) {
          staffId = queryParams.staffId;
        } else {
          res.status(403).json({ error: "Cannot access this staff member's data" });
          return;
        }
      } else {
        // No staffId provided - return entries for all accessible staff
        const accessibleStaff = await storage.getUserAccessibleStaff(user.id);
        const startDate = queryParams.startDate ? new Date(queryParams.startDate) : undefined;
        const endDate = queryParams.endDate ? new Date(queryParams.endDate) : undefined;
        const allEntries = [];
        for (const staff of accessibleStaff) {
          const staffEntries = await storage.getAdditionalPayEntries(staff.id, startDate, endDate);
          allEntries.push(...staffEntries);
        }
        res.json(allEntries);
        return;
      }
    } else {
      staffId = user.staffId || undefined;
    }
    const startDate = queryParams.startDate ? new Date(queryParams.startDate) : undefined;
    const endDate = queryParams.endDate ? new Date(queryParams.endDate) : undefined;
    
    const entries = await storage.getAdditionalPayEntries(staffId, startDate, endDate);
    res.json(entries);
  }));

  app.post("/api/additional-pay-entries", requireAuth, asyncHandler(async (req, res) => {
    const user = getCurrentUser(req);
    if (!user?.isAdmin) {
      res.status(403).json({ error: "Admin access required" });
      return;
    }

    const validated = validateSchema(insertAdditionalPayEntrySchema, req.body, res);
    if (!validated) return;
    const entry = await storage.createAdditionalPayEntry(validated);
    res.json(entry);
  }));

  app.patch("/api/additional-pay-entries/:id", requireAuth, asyncHandler(async (req, res) => {
    const user = getCurrentUser(req);
    if (!user?.isAdmin) {
      res.status(403).json({ error: "Admin access required" });
      return;
    }

    const validated = validateSchema(insertAdditionalPayEntrySchema.partial(), req.body, res);
    if (!validated) return;
    const entry = await storage.updateAdditionalPayEntry(req.params.id, validated);
    res.json(entry);
  }));

  app.delete("/api/additional-pay-entries/:id", requireAuth, asyncHandler(async (req, res) => {
    const user = getCurrentUser(req);
    if (!user?.isAdmin) {
      res.status(403).json({ error: "Admin access required" });
      return;
    }

    await storage.deleteAdditionalPayEntry(req.params.id);
    res.json({ success: true });
  }));

  // ===== Refund Routes =====
  app.get("/api/refunds", requireAuth, asyncHandler(async (req, res) => {
    const user = getCurrentUser(req);
    if (!user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const queryParams = validateSchema(dateRangeQuerySchema, req.query, res);
    if (!queryParams) return;
    
    // Determine which staff data user can access
    let staffId: string | undefined;
    if (user.isAdmin) {
      staffId = queryParams.staffId;
    } else if (user.role === 'manager') {
      if (queryParams.staffId) {
        if (await canAccessStaffData(user, queryParams.staffId)) {
          staffId = queryParams.staffId;
        } else {
          res.status(403).json({ error: "Cannot access this staff member's data" });
          return;
        }
      } else {
        // No staffId provided - return entries for all accessible staff
        const accessibleStaff = await storage.getUserAccessibleStaff(user.id);
        const startDate = queryParams.startDate ? new Date(queryParams.startDate) : undefined;
        const endDate = queryParams.endDate ? new Date(queryParams.endDate) : undefined;
        const allEntries = [];
        for (const staff of accessibleStaff) {
          const staffEntries = await storage.getRefunds(staff.id, startDate, endDate);
          allEntries.push(...staffEntries);
        }
        res.json(allEntries);
        return;
      }
    } else {
      staffId = user.staffId || undefined;
    }
    const startDate = queryParams.startDate ? new Date(queryParams.startDate) : undefined;
    const endDate = queryParams.endDate ? new Date(queryParams.endDate) : undefined;
    
    const refunds = await storage.getRefunds(staffId, startDate, endDate);
    res.json(refunds);
  }));

  app.post("/api/refunds", requireAuth, asyncHandler(async (req, res) => {
    const user = getCurrentUser(req);
    if (!user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const validated = validateSchema(insertRefundSchema, req.body, res);
    if (!validated) return;

    // Check if user can create entries for the target staff
    if (!await canAccessStaffData(user, validated.staffId)) {
      res.status(403).json({ error: "Cannot create entries for this staff member" });
      return;
    }

    const refund = await storage.createRefund(validated);
    res.json(refund);
  }));

  app.patch("/api/refunds/:id", requireAuth, asyncHandler(async (req, res) => {
    const user = getCurrentUser(req);
    if (!user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const validated = validateSchema(insertRefundSchema.partial(), req.body, res);
    if (!validated) return;

    // Load existing entry to verify ownership
    const existing = await storage.getRefunds(undefined, undefined, undefined);
    const existingEntry = existing.find(e => e.id === req.params.id);
    
    if (!existingEntry) {
      res.status(404).json({ error: "Entry not found" });
      return;
    }

    // Check if user can access this entry
    if (!await canAccessStaffData(user, existingEntry.staffId)) {
      res.status(403).json({ error: "Cannot update this entry" });
      return;
    }

    // Prevent changing staffId unless admin
    if (!user.isAdmin && validated.staffId && validated.staffId !== existingEntry.staffId) {
      res.status(403).json({ error: "Cannot change staff assignment" });
      return;
    }

    const refund = await storage.updateRefund(req.params.id, validated);
    res.json(refund);
  }));

  app.delete("/api/refunds/:id", requireAuth, asyncHandler(async (req, res) => {
    const user = getCurrentUser(req);
    if (!user?.isAdmin) {
      res.status(403).json({ error: "Admin access required" });
      return;
    }

    await storage.deleteRefund(req.params.id);
    res.json({ success: true });
  }));

  // ===== Hours Entry Routes =====
  app.get("/api/hours-entries", requireAuth, asyncHandler(async (req, res) => {
    const user = getCurrentUser(req);
    if (!user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const queryParams = validateSchema(dateRangeQuerySchema, req.query, res);
    if (!queryParams) return;
    
    // Determine which staff data user can access
    let staffId: string | undefined;
    if (user.isAdmin) {
      staffId = queryParams.staffId;
    } else if (user.role === 'manager') {
      // Managers can only access their assigned staff
      if (queryParams.staffId) {
        if (await canAccessStaffData(user, queryParams.staffId)) {
          staffId = queryParams.staffId;
        } else {
          res.status(403).json({ error: "Cannot access this staff member's data" });
          return;
        }
      } else {
        // No staffId provided - return entries for all accessible staff
        const accessibleStaff = await storage.getUserAccessibleStaff(user.id);
        const startDate = queryParams.startDate ? new Date(queryParams.startDate) : undefined;
        const endDate = queryParams.endDate ? new Date(queryParams.endDate) : undefined;
        const allEntries = [];
        for (const staff of accessibleStaff) {
          const staffEntries = await storage.getHoursEntries(staff.id, startDate, endDate);
          allEntries.push(...staffEntries);
        }
        res.json(allEntries);
        return;
      }
    } else {
      staffId = user.staffId || undefined;
    }
    
    const startDate = queryParams.startDate ? new Date(queryParams.startDate) : undefined;
    const endDate = queryParams.endDate ? new Date(queryParams.endDate) : undefined;
    
    const entries = await storage.getHoursEntries(staffId, startDate, endDate);
    res.json(entries);
  }));

  app.post("/api/hours-entries", requireAuth, asyncHandler(async (req, res) => {
    const user = getCurrentUser(req);
    if (!user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const validated = validateSchema(insertHoursEntrySchema, req.body, res);
    if (!validated) return;

    // Check if user can create entries for the target staff
    if (!await canAccessStaffData(user, validated.staffId)) {
      res.status(403).json({ error: "Cannot create entries for this staff member" });
      return;
    }

    const entry = await storage.createHoursEntry(validated);
    res.json(entry);
  }));

  app.patch("/api/hours-entries/:id", requireAuth, asyncHandler(async (req, res) => {
    const user = getCurrentUser(req);
    if (!user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const validated = validateSchema(insertHoursEntrySchema.partial(), req.body, res);
    if (!validated) return;

    // Load existing entry to verify ownership
    const existing = await storage.getHoursEntries(undefined, undefined, undefined);
    const existingEntry = existing.find(e => e.id === req.params.id);
    
    if (!existingEntry) {
      res.status(404).json({ error: "Entry not found" });
      return;
    }

    // Check if user can access this entry
    if (!await canAccessStaffData(user, existingEntry.staffId)) {
      res.status(403).json({ error: "Cannot update this entry" });
      return;
    }

    // Prevent changing staffId unless admin
    if (!user.isAdmin && validated.staffId && validated.staffId !== existingEntry.staffId) {
      res.status(403).json({ error: "Cannot change staff assignment" });
      return;
    }

    const entry = await storage.updateHoursEntry(req.params.id, validated);
    res.json(entry);
  }));

  app.delete("/api/hours-entries/:id", requireAuth, asyncHandler(async (req, res) => {
    const user = getCurrentUser(req);
    if (!user?.isAdmin) {
      res.status(403).json({ error: "Admin access required" });
      return;
    }

    await storage.deleteHoursEntry(req.params.id);
    res.json({ success: true });
  }));

  // ===== Monthly Commission Summary Routes =====
  app.get("/api/monthly-summaries", requireAuth, asyncHandler(async (req, res) => {
    const user = getCurrentUser(req);
    if (!user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const staffId = req.query.staffId as string;
    const months = req.query.months as string; // Comma-separated list

    if (!staffId || !months) {
      res.status(400).json({ error: "staffId and months are required" });
      return;
    }

    // Authorization check: staff can only fetch their own data
    if (!user.isAdmin && user.staffId !== staffId) {
      res.status(403).json({ error: "Forbidden" });
      return;
    }

    const monthArray = months.split(',').filter(m => m.trim());
    const summaries = await storage.getMonthlySummaries(staffId, monthArray);
    res.json(summaries);
  }));

  // ===== Payroll Period Routes =====
  app.get("/api/payroll-periods", requireAuth, asyncHandler(async (req, res) => {
    const includeArchived = req.query.includeArchived === 'true';
    const periods = await storage.getPayrollPeriods(includeArchived);
    res.json(periods);
  }));

  app.get("/api/payroll-periods/current", requireAuth, asyncHandler(async (req, res) => {
    const period = await storage.getCurrentPayrollPeriod();
    res.json(period || null);
  }));

  app.post("/api/payroll-periods", requireAuth, asyncHandler(async (req, res) => {
    const user = getCurrentUser(req);
    if (!user?.isAdmin) {
      res.status(403).json({ error: "Admin access required" });
      return;
    }

    const validated = validateSchema(insertPayrollPeriodSchema, req.body, res);
    if (!validated) return;
    const period = await storage.createPayrollPeriod(validated);
    res.json(period);
  }));

  app.patch("/api/payroll-periods/:id/archive", requireAuth, asyncHandler(async (req, res) => {
    const user = getCurrentUser(req);
    if (!user?.isAdmin) {
      res.status(403).json({ error: "Admin access required" });
      return;
    }

    // Verify password
    const { password } = req.body;
    if (!password) {
      res.status(400).json({ error: "Password is required to archive a payroll period" });
      return;
    }

    // Get current user's full record to verify password
    const currentUser = await storage.getUser(user.id);
    if (!currentUser) {
      res.status(401).json({ error: "User not found" });
      return;
    }

    // Verify password
    const isPasswordValid = await comparePasswords(password, currentUser.password);
    if (!isPasswordValid) {
      res.status(401).json({ error: "Incorrect password" });
      return;
    }

    await storage.archivePayrollPeriod(req.params.id);
    res.json({ success: true });
  }));

  app.patch("/api/payroll-periods/:id/unarchive", requireAuth, asyncHandler(async (req, res) => {
    const user = getCurrentUser(req);
    if (!user?.isAdmin) {
      res.status(403).json({ error: "Admin access required" });
      return;
    }

    await storage.unarchivePayrollPeriod(req.params.id);
    res.json({ success: true });
  }));

  app.delete("/api/payroll-periods/:id", requireAuth, asyncHandler(async (req, res) => {
    const user = getCurrentUser(req);
    if (!user?.isAdmin) {
      res.status(403).json({ error: "Admin access required" });
      return;
    }

    await storage.deletePayrollPeriod(req.params.id);
    res.json({ success: true });
  }));

  // ===== Payroll Completion Routes =====
  app.get("/api/payroll-completion/:staffId/:periodId", requireAuth, asyncHandler(async (req, res) => {
    const user = getCurrentUser(req);
    if (!user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    // Users can only check their own completion status
    if (!user.isAdmin && user.staffId !== req.params.staffId) {
      res.status(403).json({ error: "Can only check your own completion status" });
      return;
    }

    const completion = await storage.getPayrollCompletion(req.params.staffId, req.params.periodId);
    res.json(completion || { isComplete: false });
  }));

  app.put("/api/payroll-completion/:staffId/:periodId", requireAuth, asyncHandler(async (req, res) => {
    const user = getCurrentUser(req);
    if (!user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    // Users can only update their own completion status
    if (!user.isAdmin && user.staffId !== req.params.staffId) {
      res.status(403).json({ error: "Can only update your own completion status" });
      return;
    }

    const validated = validateSchema(z.object({ isComplete: z.boolean() }), req.body, res);
    if (!validated) return;
    const completion = await storage.updatePayrollCompletion(
      req.params.staffId,
      req.params.periodId,
      validated.isComplete
    );
    res.json(completion);
  }));

  // ===== Balance Forward Routes =====
  app.get("/api/balance-forward/:staffId/:periodId", requireAuth, asyncHandler(async (req, res) => {
    const user = getCurrentUser(req);
    if (!user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    if (!await canAccessStaffData(user, req.params.staffId)) {
      res.status(403).json({ error: "Cannot access balance forward for this staff member" });
      return;
    }

    const balances = await storage.getBalanceForwardsForPeriod(req.params.staffId, req.params.periodId);
    res.json(balances);
  }));

  app.put("/api/balance-forward/:staffId/:periodId/:month", requireAuth, asyncHandler(async (req, res) => {
    const user = getCurrentUser(req);
    if (!user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    if (!await canAccessStaffData(user, req.params.staffId)) {
      res.status(403).json({ error: "Cannot update balance forward for this staff member" });
      return;
    }

    const validated = validateSchema(z.object({ amount: z.union([z.string(), z.number()]).transform(val => String(val)) }), req.body, res);
    if (!validated) return;

    const balance = await storage.upsertBalanceForward(
      req.params.staffId,
      req.params.periodId,
      req.params.month,
      validated.amount
    );
    res.json(balance);
  }));

  // ===== Payroll Notes Routes =====
  app.get("/api/payroll-notes/:staffId/:periodId", requireAuth, asyncHandler(async (req, res) => {
    const user = getCurrentUser(req);
    if (!user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    // Check if user has access to this staff member's data
    if (!await canAccessStaffData(user, req.params.staffId)) {
      res.status(403).json({ error: "Cannot access this staff member's notes" });
      return;
    }

    const notes = await storage.getPayrollNotes(req.params.staffId, req.params.periodId);
    res.json(notes);
  }));

  app.post("/api/payroll-notes", requireAuth, asyncHandler(async (req, res) => {
    const user = getCurrentUser(req);
    if (!user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const validated = validateSchema(insertPayrollNoteSchema, req.body, res);
    if (!validated) return;

    // Check if user has access to create notes for this staff member
    if (!await canAccessStaffData(user, validated.staffId)) {
      res.status(403).json({ error: "Cannot create notes for this staff member" });
      return;
    }

    // Set createdBy to current user's username
    const noteData = {
      ...validated,
      createdBy: user.username,
    };

    const note = await storage.createPayrollNote(noteData);
    res.json(note);
  }));

  app.patch("/api/payroll-notes/:id", requireAuth, asyncHandler(async (req, res) => {
    const user = getCurrentUser(req);
    if (!user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    // Only validate note field (exclude staffId, periodId, createdBy)
    const validated = validateSchema(z.object({ note: z.string() }), req.body, res);
    if (!validated) return;

    // Get the existing note by ID to check ownership/access
    const existingNote = await storage.getPayrollNoteById(req.params.id);
    
    if (!existingNote) {
      res.status(404).json({ error: "Note not found" });
      return;
    }

    // Only the creator or users with access to this staff can edit
    const isCreator = existingNote.createdBy === user.username;
    
    if (!user.isAdmin && !isCreator) {
      // Check if user has access to this staff member
      if (!await canAccessStaffData(user, existingNote.staffId)) {
        res.status(403).json({ error: "Cannot edit notes for this staff member" });
        return;
      }
    }

    const note = await storage.updatePayrollNote(req.params.id, validated);
    res.json(note);
  }));

  app.delete("/api/payroll-notes/:id", requireAuth, asyncHandler(async (req, res) => {
    const user = getCurrentUser(req);
    if (!user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    // Only admins can delete notes
    if (!user.isAdmin) {
      res.status(403).json({ error: "Admin access required to delete notes" });
      return;
    }

    await storage.deletePayrollNote(req.params.id);
    res.json({ success: true });
  }));

  // ===== Location Routes =====
  app.get("/api/locations", requireAuth, asyncHandler(async (req, res) => {
    const locations = await storage.getAllLocations();
    res.json(locations);
  }));

  app.post("/api/locations", requireAuth, asyncHandler(async (req, res) => {
    const user = getCurrentUser(req);
    if (!user?.isAdmin) {
      res.status(403).json({ error: "Admin access required" });
      return;
    }

    const validated = validateSchema(insertLocationSchema, req.body, res);
    if (!validated) return;
    
    const location = await storage.createLocation(validated);
    res.json(location);
  }));

  app.patch("/api/locations/:id", requireAuth, asyncHandler(async (req, res) => {
    const user = getCurrentUser(req);
    if (!user?.isAdmin) {
      res.status(403).json({ error: "Admin access required" });
      return;
    }

    const validated = validateSchema(insertLocationSchema.partial(), req.body, res);
    if (!validated) return;
    
    const location = await storage.updateLocation(req.params.id, validated);
    res.json(location);
  }));

  app.delete("/api/locations/:id", requireAuth, asyncHandler(async (req, res) => {
    const user = getCurrentUser(req);
    if (!user?.isAdmin) {
      res.status(403).json({ error: "Admin access required" });
      return;
    }

    await storage.deleteLocation(req.params.id);
    res.json({ success: true });
  }));

  // ===== Campaign Routes =====
  app.get("/api/campaigns", requireAuth, asyncHandler(async (req, res) => {
    const location = req.query.location as string | undefined;
    const campaigns = await storage.getCampaigns(location);
    res.json(campaigns);
  }));

  app.get("/api/campaigns/:id", requireAuth, asyncHandler(async (req, res) => {
    const campaign = await storage.getCampaign(req.params.id);
    if (!campaign) {
      res.status(404).json({ error: "Campaign not found" });
      return;
    }
    res.json(campaign);
  }));

  app.post("/api/campaigns", requireAuth, asyncHandler(async (req, res) => {
    const validated = validateSchema(insertCampaignSchema, req.body, res);
    if (!validated) return;
    
    const campaign = await storage.createCampaign(validated);
    res.json(campaign);
  }));

  app.patch("/api/campaigns/:id", requireAuth, asyncHandler(async (req, res) => {
    const validated = validateSchema(insertCampaignSchema.partial(), req.body, res);
    if (!validated) return;
    
    const campaign = await storage.updateCampaign(req.params.id, validated);
    res.json(campaign);
  }));

  app.delete("/api/campaigns/:id", requireAuth, asyncHandler(async (req, res) => {
    await storage.deleteCampaign(req.params.id);
    res.json({ success: true });
  }));

  // ===== Weight Loss Shots Routes =====
  app.get("/api/weight-loss-shots", requireAuth, asyncHandler(async (req, res) => {
    const location = req.query.location as string | undefined;
    const shots = await storage.getWeightLossShots(location);
    res.json(shots);
  }));

  app.get("/api/weight-loss-shots/:id", requireAuth, asyncHandler(async (req, res) => {
    const shot = await storage.getWeightLossShot(req.params.id);
    if (!shot) {
      res.status(404).json({ error: "Weight loss shot entry not found" });
      return;
    }
    res.json(shot);
  }));

  app.post("/api/weight-loss-shots", requireAuth, asyncHandler(async (req, res) => {
    const validated = validateSchema(insertWeightLossShotSchema, req.body, res);
    if (!validated) return;
    
    const shot = await storage.createWeightLossShot(validated);
    res.json(shot);
  }));

  app.patch("/api/weight-loss-shots/:id", requireAuth, asyncHandler(async (req, res) => {
    const validated = validateSchema(insertWeightLossShotSchema.partial(), req.body, res);
    if (!validated) return;
    
    const shot = await storage.updateWeightLossShot(req.params.id, validated);
    res.json(shot);
  }));

  app.delete("/api/weight-loss-shots/:id", requireAuth, asyncHandler(async (req, res) => {
    await storage.deleteWeightLossShot(req.params.id);
    res.json({ success: true });
  }));

  // ===== Client Routes =====
  app.get("/api/clients", requireAuth, asyncHandler(async (req, res) => {
    const location = req.query.location as string | undefined;
    const clients = await storage.getClients(location);
    res.json(clients);
  }));

  app.get("/api/clients/:id", requireAuth, asyncHandler(async (req, res) => {
    const client = await storage.getClient(req.params.id);
    if (!client) {
      res.status(404).json({ error: "Client not found" });
      return;
    }
    res.json(client);
  }));

  app.post("/api/clients", requireAuth, asyncHandler(async (req, res) => {
    const validated = validateSchema(insertClientSchema, req.body, res);
    if (!validated) return;
    
    const client = await storage.createClient(validated);
    res.json(client);
  }));

  app.patch("/api/clients/:id", requireAuth, asyncHandler(async (req, res) => {
    const validated = validateSchema(insertClientSchema.partial(), req.body, res);
    if (!validated) return;
    
    const client = await storage.updateClient(req.params.id, validated);
    res.json(client);
  }));

  app.delete("/api/clients/:id", requireAuth, asyncHandler(async (req, res) => {
    const user = getCurrentUser(req);
    if (!user?.isAdmin) {
      res.status(403).json({ error: "Admin access required" });
      return;
    }
    
    await storage.deleteClient(req.params.id);
    res.json({ success: true });
  }));

  // ===== Dashboard Analytics Route =====
  app.get("/api/dashboard/analytics", requireAuth, asyncHandler(async (req, res) => {
    const user = getCurrentUser(req);
    if (!user || !user.isAdmin) {
      res.status(403).json({ error: "Admin access required" });
      return;
    }

    const month = req.query.month as string | undefined;
    const analytics = await storage.getDashboardAnalytics(month);
    res.json(analytics);
  }));

  const httpServer = createServer(app);

  return httpServer;
}
