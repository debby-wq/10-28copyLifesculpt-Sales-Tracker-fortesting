import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import {
  insertStaffSchema,
  insertSalesEntrySchema,
  insertInsideSalesEntrySchema,
  insertAdditionalPayEntrySchema,
  insertRefundSchema,
  insertHoursEntrySchema,
  insertPayrollPeriodSchema,
} from "@shared/schema";
import { z } from "zod";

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

export async function registerRoutes(app: Express): Promise<Server> {
  // ===== Staff Routes =====
  app.get("/api/staff", asyncHandler(async (req, res) => {
    const allStaff = await storage.getAllStaff();
    res.json(allStaff);
  }));

  app.get("/api/staff/:id", asyncHandler(async (req, res) => {
    const staff = await storage.getStaff(req.params.id);
    if (!staff) {
      res.status(404).json({ error: "Staff member not found" });
      return;
    }
    res.json(staff);
  }));

  app.post("/api/staff", asyncHandler(async (req, res) => {
    const validated = validateSchema(insertStaffSchema, req.body, res);
    if (!validated) return;
    const staff = await storage.createStaff(validated);
    res.json(staff);
  }));

  app.patch("/api/staff/:id", asyncHandler(async (req, res) => {
    const validated = validateSchema(insertStaffSchema.partial(), req.body, res);
    if (!validated) return;
    const staff = await storage.updateStaff(req.params.id, validated);
    res.json(staff);
  }));

  app.delete("/api/staff/:id", asyncHandler(async (req, res) => {
    await storage.deleteStaff(req.params.id);
    res.json({ success: true });
  }));

  // ===== Sales Entry Routes =====
  app.get("/api/sales-entries", asyncHandler(async (req, res) => {
    const queryParams = validateSchema(dateRangeQuerySchema, req.query, res);
    if (!queryParams) return;
    
    const startDate = queryParams.startDate ? new Date(queryParams.startDate) : undefined;
    const endDate = queryParams.endDate ? new Date(queryParams.endDate) : undefined;
    
    const entries = await storage.getSalesEntries(queryParams.staffId, startDate, endDate);
    res.json(entries);
  }));

  app.post("/api/sales-entries", asyncHandler(async (req, res) => {
    const validated = validateSchema(insertSalesEntrySchema, req.body, res);
    if (!validated) return;
    const entry = await storage.createSalesEntry(validated);
    res.json(entry);
  }));

  app.patch("/api/sales-entries/:id", asyncHandler(async (req, res) => {
    const validated = validateSchema(insertSalesEntrySchema.partial(), req.body, res);
    if (!validated) return;
    const entry = await storage.updateSalesEntry(req.params.id, validated);
    res.json(entry);
  }));

  app.delete("/api/sales-entries/:id", asyncHandler(async (req, res) => {
    await storage.deleteSalesEntry(req.params.id);
    res.json({ success: true });
  }));

  // ===== Inside Sales Entry Routes =====
  app.get("/api/inside-sales-entries", asyncHandler(async (req, res) => {
    const queryParams = validateSchema(dateRangeQuerySchema, req.query, res);
    if (!queryParams) return;
    
    const startDate = queryParams.startDate ? new Date(queryParams.startDate) : undefined;
    const endDate = queryParams.endDate ? new Date(queryParams.endDate) : undefined;
    
    const entries = await storage.getInsideSalesEntries(queryParams.staffId, startDate, endDate);
    res.json(entries);
  }));

  app.post("/api/inside-sales-entries", asyncHandler(async (req, res) => {
    const validated = validateSchema(insertInsideSalesEntrySchema, req.body, res);
    if (!validated) return;
    const entry = await storage.createInsideSalesEntry(validated);
    res.json(entry);
  }));

  app.patch("/api/inside-sales-entries/:id", asyncHandler(async (req, res) => {
    const validated = validateSchema(insertInsideSalesEntrySchema.partial(), req.body, res);
    if (!validated) return;
    const entry = await storage.updateInsideSalesEntry(req.params.id, validated);
    res.json(entry);
  }));

  app.delete("/api/inside-sales-entries/:id", asyncHandler(async (req, res) => {
    await storage.deleteInsideSalesEntry(req.params.id);
    res.json({ success: true });
  }));

  // ===== Additional Pay Entry Routes =====
  app.get("/api/additional-pay-entries", asyncHandler(async (req, res) => {
    const queryParams = validateSchema(dateRangeQuerySchema, req.query, res);
    if (!queryParams) return;
    
    const startDate = queryParams.startDate ? new Date(queryParams.startDate) : undefined;
    const endDate = queryParams.endDate ? new Date(queryParams.endDate) : undefined;
    
    const entries = await storage.getAdditionalPayEntries(queryParams.staffId, startDate, endDate);
    res.json(entries);
  }));

  app.post("/api/additional-pay-entries", asyncHandler(async (req, res) => {
    const validated = validateSchema(insertAdditionalPayEntrySchema, req.body, res);
    if (!validated) return;
    const entry = await storage.createAdditionalPayEntry(validated);
    res.json(entry);
  }));

  app.patch("/api/additional-pay-entries/:id", asyncHandler(async (req, res) => {
    const validated = validateSchema(insertAdditionalPayEntrySchema.partial(), req.body, res);
    if (!validated) return;
    const entry = await storage.updateAdditionalPayEntry(req.params.id, validated);
    res.json(entry);
  }));

  app.delete("/api/additional-pay-entries/:id", asyncHandler(async (req, res) => {
    await storage.deleteAdditionalPayEntry(req.params.id);
    res.json({ success: true });
  }));

  // ===== Refund Routes =====
  app.get("/api/refunds", asyncHandler(async (req, res) => {
    const queryParams = validateSchema(dateRangeQuerySchema, req.query, res);
    if (!queryParams) return;
    
    const startDate = queryParams.startDate ? new Date(queryParams.startDate) : undefined;
    const endDate = queryParams.endDate ? new Date(queryParams.endDate) : undefined;
    
    const refunds = await storage.getRefunds(queryParams.staffId, startDate, endDate);
    res.json(refunds);
  }));

  app.post("/api/refunds", asyncHandler(async (req, res) => {
    const validated = validateSchema(insertRefundSchema, req.body, res);
    if (!validated) return;
    const refund = await storage.createRefund(validated);
    res.json(refund);
  }));

  app.patch("/api/refunds/:id", asyncHandler(async (req, res) => {
    const validated = validateSchema(insertRefundSchema.partial(), req.body, res);
    if (!validated) return;
    const refund = await storage.updateRefund(req.params.id, validated);
    res.json(refund);
  }));

  app.delete("/api/refunds/:id", asyncHandler(async (req, res) => {
    await storage.deleteRefund(req.params.id);
    res.json({ success: true });
  }));

  // ===== Hours Entry Routes =====
  app.get("/api/hours-entries", asyncHandler(async (req, res) => {
    const queryParams = validateSchema(dateRangeQuerySchema, req.query, res);
    if (!queryParams) return;
    
    const startDate = queryParams.startDate ? new Date(queryParams.startDate) : undefined;
    const endDate = queryParams.endDate ? new Date(queryParams.endDate) : undefined;
    
    const entries = await storage.getHoursEntries(queryParams.staffId, startDate, endDate);
    res.json(entries);
  }));

  app.post("/api/hours-entries", asyncHandler(async (req, res) => {
    const validated = validateSchema(insertHoursEntrySchema, req.body, res);
    if (!validated) return;
    const entry = await storage.createHoursEntry(validated);
    res.json(entry);
  }));

  app.patch("/api/hours-entries/:id", asyncHandler(async (req, res) => {
    const validated = validateSchema(insertHoursEntrySchema.partial(), req.body, res);
    if (!validated) return;
    const entry = await storage.updateHoursEntry(req.params.id, validated);
    res.json(entry);
  }));

  app.delete("/api/hours-entries/:id", asyncHandler(async (req, res) => {
    await storage.deleteHoursEntry(req.params.id);
    res.json({ success: true });
  }));

  // ===== Payroll Period Routes =====
  app.get("/api/payroll-periods", asyncHandler(async (req, res) => {
    const periods = await storage.getPayrollPeriods();
    res.json(periods);
  }));

  app.get("/api/payroll-periods/current", asyncHandler(async (req, res) => {
    const period = await storage.getCurrentPayrollPeriod();
    res.json(period || null);
  }));

  app.post("/api/payroll-periods", asyncHandler(async (req, res) => {
    const validated = validateSchema(insertPayrollPeriodSchema, req.body, res);
    if (!validated) return;
    const period = await storage.createPayrollPeriod(validated);
    res.json(period);
  }));

  // ===== Payroll Completion Routes =====
  app.get("/api/payroll-completion/:staffId/:periodId", asyncHandler(async (req, res) => {
    const completion = await storage.getPayrollCompletion(req.params.staffId, req.params.periodId);
    res.json(completion || { isComplete: false });
  }));

  app.put("/api/payroll-completion/:staffId/:periodId", asyncHandler(async (req, res) => {
    const validated = validateSchema(z.object({ isComplete: z.boolean() }), req.body, res);
    if (!validated) return;
    const completion = await storage.updatePayrollCompletion(
      req.params.staffId,
      req.params.periodId,
      validated.isComplete
    );
    res.json(completion);
  }));

  const httpServer = createServer(app);

  return httpServer;
}
