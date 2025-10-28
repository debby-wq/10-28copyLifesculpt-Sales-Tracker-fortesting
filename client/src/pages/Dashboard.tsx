import { useState, useEffect, useMemo } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { isWithinInterval, startOfMonth, endOfMonth, parseISO } from "date-fns";
import type { PayrollPeriod, Staff } from "@shared/schema";
import { StaffSelector } from "@/components/StaffSelector";
import { PayrollPeriodSelector, getCurrentPayrollPeriod } from "@/components/PayrollPeriodDisplay";
import { QuickStatsCard } from "@/components/QuickStatsCard";
import { SalesEntryForm } from "@/components/SalesEntryForm";
import { HoursEntryForm } from "@/components/HoursEntryForm";
import { InsideSalesForm } from "@/components/InsideSalesForm";
import { AdditionalPayForm } from "@/components/AdditionalPayForm";
import { RefundsForm } from "@/components/RefundsForm";
import { CommissionDisplay } from "@/components/CommissionDisplay";
import { PayrollSummary } from "@/components/PayrollSummary";
import { EntriesTable } from "@/components/EntriesTable";
import { RefundsTable } from "@/components/RefundsTable";
import { HoursTable } from "@/components/HoursTable";
import { EditSalesDialog } from "@/components/EditSalesDialog";
import { EditRefundDialog } from "@/components/EditRefundDialog";
import { EditInsideSaleDialog } from "@/components/EditInsideSaleDialog";
import { EditAdditionalPayDialog } from "@/components/EditAdditionalPayDialog";
import { EditHoursDialog } from "@/components/EditHoursDialog";
import { PayrollCompletionControl } from "@/components/PayrollCompletionControl";
import { PayrollNotes } from "@/components/PayrollNotes";
import { BizzfloPasteForm } from "@/components/BizzfloPasteForm";
import { BizzfloEntriesTable } from "@/components/BizzfloEntriesTable";
import { InsideSalesTable } from "@/components/InsideSalesTable";
import { AdditionalPayTable } from "@/components/AdditionalPayTable";
import { AdminSettingsDialog } from "@/components/AdminSettingsDialog";
import { ChangePasswordDialog } from "@/components/ChangePasswordDialog";
import { ThemeToggle } from "@/components/ThemeToggle";
import { DashboardAnalytics } from "@/components/DashboardAnalytics";
import { ClientsTab } from "@/components/ClientsTab";
import Campaigns from "./Campaigns";
import { DollarSign, Clock, TrendingUp, Download, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";
import { useToast } from "@/hooks/use-toast";
import * as XLSX from 'xlsx';
import { format } from "date-fns";
import { normalizeDate } from "@/lib/dateUtils";
import lifeSculptLogo from "@assets/Black LifeSculpt Logo_1761173293808.jpg";

// Shared Entry type
interface Entry {
  id: string;
  location: string;
  invoice: string;
  date: Date;
  customer: string;
  salesClerk: string;
  itemService: string;
  total: number;
  tax: number;
  netTotal: number;
  tips?: number;
  note?: string;
}

// todo: remove mock functionality
const mockStaff = [
  { id: "staff1", name: "John Smith" },
  { id: "staff2", name: "Sarah Johnson" },
  { id: "staff3", name: "Mike Williams" },
];

const mockEntries: Entry[] = [
  {
    id: "1",
    location: "Naperville, IL",
    invoice: "INV-2450",
    date: new Date(2025, 9, 3),
    customer: "Acme Corporation",
    salesClerk: "John Smith",
    itemService: "Premium Package - Corporate Event",
    total: 2650.00,
    tax: 200.00,
    netTotal: 2450.00,
    tips: 50.00,
    note: "Rush order - client requested expedited delivery for Friday event",
  },
  {
    id: "2",
    location: "OakBrook, IL",
    invoice: "INV-2451",
    date: new Date(2025, 9, 5),
    customer: "Jane Williams",
    salesClerk: "John Smith",
    itemService: "Wedding Photography Package",
    total: 1800.00,
    tax: 135.00,
    netTotal: 1665.00,
    tips: 100.00,
    note: "Includes 8 hours coverage plus album",
  },
  {
    id: "3",
    location: "Naperville, IL",
    invoice: "INV-2452",
    date: new Date(2025, 9, 8),
    customer: "TechStart Inc",
    salesClerk: "John Smith",
    itemService: "Consulting Services - Q4",
    total: 3800.00,
    tax: 285.00,
    netTotal: 3515.00,
  },
];

const mockRefunds = [
  {
    id: "r1",
    invoice: "INV-2440",
    refundDate: new Date(2025, 9, 2),
    customer: "Bob Anderson",
    salesClerk: "John Smith",
    note: "Product damaged on arrival",
    amountOwed: 500.00,
    amountPaidBack: 500.00,
  },
  {
    id: "r2",
    invoice: "INV-2445",
    refundDate: new Date(2025, 9, 4),
    customer: "Mary Johnson",
    salesClerk: "John Smith",
    note: "Wrong size ordered",
    amountOwed: 350.00,
    amountPaidBack: 200.00,
  },
];

// Mock hours data
const mockHoursData = {
  regular: 60,
  pto: 8,
  wfh: 10,
  event: 5,
  other: 2,
};

// Mock inside sales entries
const mockInsideSalesEntries: Array<{
  id: string;
  date: Date;
  amount: number;
  commission: number;
  description?: string;
}> = [
  {
    id: "is1",
    date: new Date(2025, 9, 3),
    amount: 450,
    commission: 30,
    description: "Online order - product accessories",
  },
  {
    id: "is2",
    date: new Date(2025, 9, 7),
    amount: 750,
    commission: 30,
    description: "Phone sale - customer loyalty program",
  },
  {
    id: "is3",
    date: new Date(2025, 9, 9),
    amount: 1200,
    commission: 30,
    description: "Remote consultation",
  },
  {
    id: "is4",
    date: new Date(2025, 9, 10),
    amount: 950,
    commission: 45,
    description: "Website order",
  },
  {
    id: "is5",
    date: new Date(2025, 9, 11),
    amount: 2000,
    commission: 30,
    description: "Virtual appointment",
  },
];

// Mock additional pay entries
const mockAdditionalPayEntries: Array<{
  id: string;
  date: Date;
  amount: number;
  category: string;
  description?: string;
}> = [
  {
    id: "ap1",
    date: new Date(2025, 9, 5),
    amount: 100,
    category: "Bonus",
    description: "Monthly performance bonus",
  },
  {
    id: "ap2",
    date: new Date(2025, 9, 8),
    amount: 50,
    category: "Reimbursement",
    description: "Travel reimbursement",
  },
];


// Mock staff settings - these would come from admin settings in real app
const mockStaffSettings = {
  payType: "hourly" as const,
  payRate: 18.50, // $18.50/hr
  baseCommission: 5, // 5%
  tierCommission: 10, // 10%
  threshold: 30000, // $30,000
  insideSaleCommission: 30, // $30 per inside sale entry
};

export default function Dashboard() {
  const { toast } = useToast();
  const { user, accessibleStaff, logout } = useAuth();
  const [selectedStaffId, setSelectedStaffId] = useState<string | null>(null);
  const [selectedPeriodId, setSelectedPeriodId] = useState<string | null>(null);
  const [bizzfloEntries, setBizzfloEntries] = useState<Entry[]>([]);
  const [customPayTypes, setCustomPayTypes] = useState<string[]>([]);
  
  // Month selector for Dashboard tab - defaults to current month
  const [selectedMonth, setSelectedMonth] = useState<string>(format(new Date(), 'yyyy-MM'));
  
  // Edit dialog states
  const [editingEntry, setEditingEntry] = useState<any | null>(null);
  const [editingRefund, setEditingRefund] = useState<any | null>(null);
  const [editingInsideSale, setEditingInsideSale] = useState<any | null>(null);
  const [editingAdditionalPay, setEditingAdditionalPay] = useState<any | null>(null);
  const [editingHours, setEditingHours] = useState<any | null>(null);
  const [showEditSalesDialog, setShowEditSalesDialog] = useState(false);
  const [showEditRefundDialog, setShowEditRefundDialog] = useState(false);
  const [showEditInsideSaleDialog, setShowEditInsideSaleDialog] = useState(false);
  const [showEditAdditionalPayDialog, setShowEditAdditionalPayDialog] = useState(false);
  const [showEditHoursDialog, setShowEditHoursDialog] = useState(false);
  
  // Admin and payroll completion states - now from auth context
  const isAdmin = user?.isAdmin || false;
  const isManager = user?.role === 'manager';

  // Fetch all periods to determine if viewing historical data
  const { data: periods } = useQuery<PayrollPeriod[]>({
    queryKey: ["/api/payroll-periods"],
  });

  // Fetch real staff list from API
  const { data: staffList } = useQuery<Staff[]>({
    queryKey: ["/api/staff"],
  });

  // Sync selectedStaffId with user's staffId when user data loads
  // For admins without a staffId, auto-select the first staff member
  // For managers, don't auto-select - wait for them to choose
  useEffect(() => {
    if (user?.staffId && !isManager) {
      // Regular staff user: use their linked staff
      setSelectedStaffId(user.staffId);
    } else if (user?.isAdmin && !isManager && staffList && staffList.length > 0 && selectedStaffId === null) {
      // Admin without linked staffId: auto-select first staff member from real staff list
      setSelectedStaffId(staffList[0].id);
    }
    // Managers must manually select from their accessible staff - no auto-select
  }, [user?.staffId, user?.isAdmin, isManager, selectedStaffId, staffList]);

  const today = new Date();
  const currentPeriodInDb = periods?.find(period => 
    isWithinInterval(today, {
      start: new Date(period.startDate),
      end: new Date(period.endDate),
    })
  );

  // Get current period or selected period
  const activePeriod = periods?.find(p => p.id === (selectedPeriodId || currentPeriodInDb?.id));
  const periodStart = activePeriod?.startDate;
  const periodEnd = activePeriod?.endDate;

  // Fetch historical settings for the selected staff member and period
  // This ensures we use the settings that were in effect during the payroll period
  const { data: historicalSettings } = useQuery({
    queryKey: ["/api/staff", selectedStaffId, "settings-for-date", periodStart],
    enabled: !!selectedStaffId && !!periodStart,
  });

  // Calculate months for commission tracker (all calendar months that overlap with period)
  const commissionMonths = useMemo(() => {
    if (!periodStart || !periodEnd) return [];
    
    const start = typeof periodStart === 'string' ? parseISO(periodStart) : periodStart;
    const end = typeof periodEnd === 'string' ? parseISO(periodEnd) : periodEnd;
    
    const months: string[] = [];
    let current = startOfMonth(start);
    const lastMonth = startOfMonth(end);
    
    while (current <= lastMonth) {
      months.push(format(current, 'yyyy-MM'));
      current = new Date(current.getFullYear(), current.getMonth() + 1, 1);
    }
    
    return months;
  }, [periodStart, periodEnd]);

  // Build query params for API calls
  const queryParams = new URLSearchParams();
  if (selectedStaffId) queryParams.append('staffId', selectedStaffId);
  if (periodStart) queryParams.append('startDate', periodStart);
  if (periodEnd) queryParams.append('endDate', periodEnd);
  const queryString = queryParams.toString();

  // Fetch all sales for the affected months (for running total calculation)
  const { data: allMonthSales = [] } = useQuery<any[]>({
    queryKey: ['/api/sales-entries-for-months', selectedStaffId, ...commissionMonths],
    queryFn: async () => {
      if (!selectedStaffId || commissionMonths.length === 0) return [];
      
      // Fetch sales for each month
      const salesByMonth = await Promise.all(
        commissionMonths.map(async (month) => {
          const monthStart = `${month}-01`;
          const monthEndDate = endOfMonth(parseISO(monthStart));
          const monthEnd = format(monthEndDate, 'yyyy-MM-dd');
          
          const response = await fetch(
            `/api/sales-entries?staffId=${selectedStaffId}&startDate=${monthStart}&endDate=${monthEnd}`
          );
          return response.json();
        })
      );
      
      // Flatten all sales
      return salesByMonth.flat();
    },
    enabled: !!selectedStaffId && commissionMonths.length > 0,
  });
  
  // Calculate starting running totals for each month (from sales before payroll period)
  const monthStartingTotals = useMemo(() => {
    const totals = new Map<string, number>();
    
    if (!periodStart || allMonthSales.length === 0) return totals;
    
    const periodStartDate = typeof periodStart === 'string' ? parseISO(periodStart) : new Date(periodStart);
    
    // For each month, calculate the running total from sales before the payroll period start
    commissionMonths.forEach(month => {
      const monthSales = allMonthSales.filter(sale => {
        const saleDate = typeof sale.date === 'string' ? parseISO(sale.date) : new Date(sale.date);
        const saleMonth = format(startOfMonth(saleDate), 'yyyy-MM');
        return saleMonth === month && saleDate < periodStartDate && !sale.isInsideSale;
      });
      
      // Sort by date to ensure correct running total
      monthSales.sort((a, b) => {
        const dateA = typeof a.date === 'string' ? parseISO(a.date) : new Date(a.date);
        const dateB = typeof b.date === 'string' ? parseISO(b.date) : new Date(b.date);
        return dateA.getTime() - dateB.getTime();
      });
      
      const total = monthSales.reduce((sum, sale) => sum + Number(sale.netTotal || 0), 0);
      totals.set(month, total);
    });
    
    return totals;
  }, [allMonthSales, periodStart, commissionMonths]);

  // Fetch real data from API - filtered by staffId and period
  const { data: entriesRaw = [] } = useQuery<any[]>({
    queryKey: ['/api/sales-entries', selectedStaffId, periodStart, periodEnd],
    queryFn: () => fetch(`/api/sales-entries?${queryString}`).then(res => res.json()).then(entries => 
      // Normalize dates from ISO strings to local Date objects at the fetch boundary
      entries.map((entry: any) => ({
        ...entry,
        date: normalizeDate(entry.date)
      }))
    ),
    enabled: !!selectedStaffId && !!periodStart && !!periodEnd,
  });

  // State for manual sorting
  const [manuallySortedEntries, setManuallySortedEntries] = useState<any[]>([]);
  const [isManualSort, setIsManualSort] = useState(false);

  // Sort entries by displayOrder (if set), otherwise by date (ascending) then invoice (ascending)
  const chronologicalEntries = useMemo(() => {
    const hasManualOrder = entriesRaw.some(e => e.displayOrder != null);
    
    return [...entriesRaw].sort((a, b) => {
      // If any entry has a displayOrder, use that for all entries
      if (hasManualOrder) {
        const orderA = a.displayOrder ?? 999999;
        const orderB = b.displayOrder ?? 999999;
        if (orderA !== orderB) {
          return orderA - orderB;
        }
      }
      
      // Otherwise use chronological order
      const dateA = new Date(a.date).getTime();
      const dateB = new Date(b.date).getTime();
      
      // First sort by date
      if (dateA !== dateB) {
        return dateA - dateB;
      }
      
      // Then sort by invoice if dates are the same
      return a.invoice.localeCompare(b.invoice);
    });
  }, [entriesRaw]);

  // Use manually sorted entries if available, otherwise use chronological
  const allEntries = isManualSort ? manuallySortedEntries : chronologicalEntries;
  
  // Separate regular sales from inside sales
  const entries = allEntries.filter(entry => !entry.isInsideSale);
  const insideSalesFromRegular = allEntries.filter(entry => entry.isInsideSale);

  // Handler for reordering entries
  const handleReorderEntries = async (reorderedEntries: any[]) => {
    console.log('[DND] Reorder triggered with', reorderedEntries.length, 'entries');
    setManuallySortedEntries(reorderedEntries);
    setIsManualSort(true);
    
    // Save order to backend
    try {
      const orderUpdates = reorderedEntries.map((entry, index) => ({
        id: entry.id,
        displayOrder: index,
      }));
      
      console.log('[DND] Sending order updates:', orderUpdates);
      
      const response = await fetch('/api/sales-entries/update-order', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ updates: orderUpdates }),
      });
      
      console.log('[DND] Response status:', response.status);
      
      if (!response.ok) {
        const errorData = await response.json();
        console.error('[DND] Error response:', errorData);
        throw new Error(`HTTP ${response.status}`);
      }
      
      // Refetch to ensure consistency
      queryClient.invalidateQueries({ queryKey: ['/api/sales-entries', selectedStaffId, periodStart, periodEnd] });
      console.log('[DND] Order saved successfully');
    } catch (error) {
      console.error('[DND] Failed to save entry order:', error);
      toast({ 
        title: "Failed to save order", 
        description: "The order will be reset on refresh.",
        variant: "destructive" 
      });
    }
  };

  // Reset manual sort when raw data changes (new entry added, deleted, or period changed)
  useEffect(() => {
    setIsManualSort(false);
    setManuallySortedEntries([]);
  }, [entriesRaw, selectedStaffId, selectedPeriodId]);

  const { data: refunds = [] } = useQuery<any[]>({
    queryKey: ['/api/refunds', selectedStaffId, periodStart, periodEnd],
    queryFn: () => fetch(`/api/refunds?${queryString}`).then(res => res.json()),
    enabled: !!selectedStaffId && !!periodStart && !!periodEnd,
  });

  const { data: insideSalesEntries = [] } = useQuery<any[]>({
    queryKey: ['/api/inside-sales-entries', selectedStaffId, periodStart, periodEnd],
    queryFn: () => fetch(`/api/inside-sales-entries?${queryString}`).then(res => res.json()),
    enabled: !!selectedStaffId && !!periodStart && !!periodEnd,
  });

  const { data: additionalPayEntries = [] } = useQuery<any[]>({
    queryKey: ['/api/additional-pay-entries', selectedStaffId, periodStart, periodEnd],
    queryFn: () => fetch(`/api/additional-pay-entries?${queryString}`).then(res => res.json()),
    enabled: !!selectedStaffId && !!periodStart && !!periodEnd,
  });

  const { data: hoursEntries = [] } = useQuery<any[]>({
    queryKey: ['/api/hours-entries', selectedStaffId, periodStart, periodEnd],
    queryFn: () => fetch(`/api/hours-entries?${queryString}`).then(res => res.json()),
    enabled: !!selectedStaffId && !!periodStart && !!periodEnd,
  });

  // Fetch payroll completion status for current staff and period
  const activePeriodId = selectedPeriodId || currentPeriodInDb?.id;
  const { data: payrollCompletionData } = useQuery<{ isComplete: boolean }>({
    queryKey: ['/api/payroll-completion', selectedStaffId, activePeriodId],
    queryFn: () => fetch(`/api/payroll-completion/${selectedStaffId}/${activePeriodId}`).then(res => res.json()),
    enabled: !!selectedStaffId && !!activePeriodId,
  });

  // Determine if user can edit based on completion status and admin rights
  const isPayrollComplete = payrollCompletionData?.isComplete || false;
  const canEdit = isAdmin || !isPayrollComplete;

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      toast({
        title: "Logout failed",
        description: "Please try again",
        variant: "destructive",
      });
    }
  };

  // Sales Entry handlers with API mutations
  const handleAddEntry = async (entry: any) => {
    if (!selectedStaffId) {
      toast({ title: "Error", description: "No staff member selected", variant: "destructive" });
      return;
    }
    try {
      const { id, ...entryData } = entry;
      const response = await fetch('/api/sales-entries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...entryData, staffId: selectedStaffId }),
      });
      
      if (!response.ok) {
        const error = await response.json();
        toast({ 
          title: "Failed to add entry", 
          description: error.error || error.details || "An error occurred", 
          variant: "destructive" 
        });
        return;
      }
      
      // Force refetch of all sales entries queries (regular, inside sales, and monthly summaries)
      await Promise.all([
        queryClient.refetchQueries({ queryKey: ['/api/sales-entries', selectedStaffId, periodStart, periodEnd] }),
        queryClient.refetchQueries({ queryKey: ['/api/inside-sales-entries', selectedStaffId, periodStart, periodEnd] }),
        queryClient.refetchQueries({ 
          predicate: (query) => {
            const key = query.queryKey;
            return key[0] === '/api/monthly-summaries' && key[1] === selectedStaffId;
          }
        })
      ]);
      toast({ 
        title: "Sale Added",
        description: `Invoice ${entry.invoice} for $${Number(entry.netTotal).toFixed(2)} recorded at ${entry.location}`,
      });
    } catch (error) {
      toast({ title: "Error adding entry", variant: "destructive" });
    }
  };

  const handleDeleteEntry = async (id: string) => {
    try {
      const response = await fetch(`/api/sales-entries/${id}`, { method: 'DELETE' });
      if (response.ok) {
        queryClient.invalidateQueries({ queryKey: ['/api/sales-entries', selectedStaffId, periodStart, periodEnd] });
        queryClient.invalidateQueries({ 
          predicate: (query) => {
            const key = query.queryKey;
            return key[0] === '/api/monthly-summaries' && key[1] === selectedStaffId;
          }
        });
        toast({ title: "Entry deleted successfully" });
      } else {
        toast({ title: "Failed to delete entry", variant: "destructive" });
      }
    } catch (error) {
      toast({ title: "Error deleting entry", variant: "destructive" });
    }
  };

  const handleEditEntry = (entry: any) => {
    if (!canEdit) {
      alert("Payroll is complete. Only admins can edit entries.");
      return;
    }
    setEditingEntry(entry);
    setShowEditSalesDialog(true);
  };

  const handleSaveEntry = async (updatedEntry: any) => {
    try {
      await fetch(`/api/sales-entries/${updatedEntry.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedEntry),
      });
      queryClient.invalidateQueries({ queryKey: ['/api/sales-entries', selectedStaffId, periodStart, periodEnd] });
      queryClient.invalidateQueries({ 
        predicate: (query) => {
          const key = query.queryKey;
          return key[0] === '/api/monthly-summaries' && key[1] === selectedStaffId;
        }
      });
    } catch (error) {
      toast({ title: "Error updating entry", variant: "destructive" });
    }
  };

  const handleToggleInsideSale = async (id: string, isInsideSale: boolean) => {
    if (!canEdit) {
      toast({
        title: "Cannot Edit",
        description: "Payroll is complete. Only admins can edit entries.",
        variant: "destructive"
      });
      return;
    }
    try {
      const response = await fetch(`/api/sales-entries/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isInsideSale }),
      });
      
      if (!response.ok) {
        throw new Error('Failed to update entry');
      }
      
      // Force refetch of all sales entries queries (regular, inside sales, and monthly summaries)
      await Promise.all([
        queryClient.refetchQueries({ queryKey: ['/api/sales-entries', selectedStaffId, periodStart, periodEnd] }),
        queryClient.refetchQueries({ queryKey: ['/api/inside-sales-entries', selectedStaffId, periodStart, periodEnd] }),
        queryClient.refetchQueries({ 
          predicate: (query) => {
            const key = query.queryKey;
            return key[0] === '/api/monthly-summaries' && key[1] === selectedStaffId;
          }
        })
      ]);
      
      toast({ 
        title: isInsideSale ? "Marked as Inside Sale" : "Unmarked as Inside Sale",
        description: "Entry updated successfully"
      });
    } catch (error) {
      console.error('Error toggling inside sale:', error);
      toast({ title: "Error toggling inside sale flag", variant: "destructive" });
    }
  };

  // Refund handlers
  const handleDeleteRefund = async (id: string) => {
    try {
      await fetch(`/api/refunds/${id}`, { method: 'DELETE' });
      queryClient.invalidateQueries({ queryKey: ['/api/refunds', selectedStaffId, periodStart, periodEnd] });
    } catch (error) {
      toast({ title: "Error deleting refund", variant: "destructive" });
    }
  };

  const handleEditRefund = (refund: any) => {
    if (!canEdit) {
      alert("Payroll is complete. Only admins can edit refunds.");
      return;
    }
    setEditingRefund(refund);
    setShowEditRefundDialog(true);
  };

  const handleSaveRefund = async (updatedRefund: any) => {
    try {
      await fetch(`/api/refunds/${updatedRefund.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedRefund),
      });
      queryClient.invalidateQueries({ queryKey: ['/api/refunds', selectedStaffId, periodStart, periodEnd] });
    } catch (error) {
      toast({ title: "Error updating refund", variant: "destructive" });
    }
  };

  // Inside Sales handlers
  const handleAddInsideSale = async (entry: any) => {
    if (!selectedStaffId) return;
    try {
      const { id, ...entryData } = entry;
      await fetch('/api/inside-sales-entries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...entryData, staffId: selectedStaffId }),
      });
      queryClient.invalidateQueries({ queryKey: ['/api/inside-sales-entries', selectedStaffId, periodStart, periodEnd] });
    } catch (error) {
      toast({ title: "Error adding inside sale", variant: "destructive" });
    }
  };

  const handleEditInsideSale = (entry: any) => {
    if (!canEdit) {
      alert("Payroll is complete. Only admins can edit entries.");
      return;
    }
    setEditingInsideSale(entry);
    setShowEditInsideSaleDialog(true);
  };

  const handleSaveInsideSale = async (updatedEntry: any) => {
    try {
      await fetch(`/api/inside-sales-entries/${updatedEntry.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedEntry),
      });
      queryClient.invalidateQueries({ queryKey: ['/api/inside-sales-entries', selectedStaffId, periodStart, periodEnd] });
    } catch (error) {
      toast({ title: "Error updating inside sale", variant: "destructive" });
    }
  };

  const handleDeleteInsideSale = async (id: string) => {
    try {
      await fetch(`/api/inside-sales-entries/${id}`, { method: 'DELETE' });
      queryClient.invalidateQueries({ queryKey: ['/api/inside-sales-entries', selectedStaffId, periodStart, periodEnd] });
    } catch (error) {
      toast({ title: "Error deleting inside sale", variant: "destructive" });
    }
  };

  // Additional Pay handlers
  const handleAddAdditionalPay = async (entry: any) => {
    if (!selectedStaffId) return;
    try {
      const { id, ...entryData } = entry;
      await fetch('/api/additional-pay-entries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...entryData, staffId: selectedStaffId }),
      });
      queryClient.invalidateQueries({ queryKey: ['/api/additional-pay-entries', selectedStaffId, periodStart, periodEnd] });
    } catch (error) {
      toast({ title: "Error adding additional pay", variant: "destructive" });
    }
  };

  const handleEditAdditionalPay = (entry: any) => {
    if (!canEdit) {
      alert("Payroll is complete. Only admins can edit entries.");
      return;
    }
    setEditingAdditionalPay(entry);
    setShowEditAdditionalPayDialog(true);
  };

  const handleSaveAdditionalPay = async (updatedEntry: any) => {
    try {
      await fetch(`/api/additional-pay-entries/${updatedEntry.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedEntry),
      });
      queryClient.invalidateQueries({ queryKey: ['/api/additional-pay-entries', selectedStaffId, periodStart, periodEnd] });
    } catch (error) {
      toast({ title: "Error updating additional pay", variant: "destructive" });
    }
  };

  const handleDeleteAdditionalPay = async (id: string) => {
    try {
      await fetch(`/api/additional-pay-entries/${id}`, { method: 'DELETE' });
      queryClient.invalidateQueries({ queryKey: ['/api/additional-pay-entries', selectedStaffId, periodStart, periodEnd] });
    } catch (error) {
      toast({ title: "Error deleting additional pay", variant: "destructive" });
    }
  };

  const handleEditHours = (entry: any) => {
    if (!canEdit) {
      alert("Payroll is complete. Only admins can edit entries.");
      return;
    }
    setEditingHours(entry);
    setShowEditHoursDialog(true);
  };

  const handleSaveHours = async (updatedEntry: any) => {
    try {
      await fetch(`/api/hours-entries/${updatedEntry.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedEntry),
      });
      queryClient.invalidateQueries({ queryKey: ['/api/hours-entries', selectedStaffId, periodStart, periodEnd] });
      toast({ title: "Hours updated successfully" });
    } catch (error) {
      toast({ title: "Error updating hours", variant: "destructive" });
    }
  };

  const handleDeleteHours = async (id: string) => {
    if (!canEdit) {
      alert("Payroll is complete. Only admins can delete entries.");
      return;
    }
    if (!confirm("Are you sure you want to delete this hours entry? This action cannot be undone.")) {
      return;
    }
    try {
      await fetch(`/api/hours-entries/${id}`, { method: 'DELETE' });
      queryClient.invalidateQueries({ queryKey: ['/api/hours-entries', selectedStaffId, periodStart, periodEnd] });
      toast({ title: "Hours deleted successfully" });
    } catch (error) {
      toast({ title: "Error deleting hours", variant: "destructive" });
    }
  };

  const handleTogglePayrollComplete = async (complete: boolean) => {
    if (!selectedStaffId || !activePeriodId) return;
    try {
      const response = await fetch(`/api/payroll-completion/${selectedStaffId}/${activePeriodId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isComplete: complete }),
      });
      
      if (response.ok) {
        queryClient.invalidateQueries({ queryKey: ['/api/payroll-completion', selectedStaffId, activePeriodId] });
        toast({ 
          title: complete ? "Payroll Marked Complete" : "Payroll Reopened",
          description: complete ? "This period is now locked for non-admin users" : "This period is now editable",
        });
      } else {
        toast({ title: "Failed to update payroll status", variant: "destructive" });
      }
    } catch (error) {
      toast({ title: "Error updating payroll status", variant: "destructive" });
    }
  };

  const handleBizzfloEntriesParsed = (parsedEntries: any) => {
    setBizzfloEntries([...bizzfloEntries, ...parsedEntries]);
  };

  const handleCopyToSales = async (bizzfloEntry: any) => {
    if (!selectedStaffId) return;
    try {
      const { id, customer, ...entryData } = bizzfloEntry;
      
      // Format date as YYYY-MM-DD to avoid timezone conversion
      let dateString: string;
      if (entryData.date instanceof Date) {
        const year = entryData.date.getFullYear();
        const month = String(entryData.date.getMonth() + 1).padStart(2, '0');
        const day = String(entryData.date.getDate()).padStart(2, '0');
        dateString = `${year}-${month}-${day}`;
      } else {
        dateString = entryData.date;
      }
      
      const salesData = {
        ...entryData,
        client: customer, // Map customer field to client field
        date: dateString,
        staffId: selectedStaffId,
        note: entryData.note || "Copied from Excel import"
      };

      const response = await fetch('/api/sales-entries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(salesData),
        credentials: 'include',
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to copy to sales');
      }

      queryClient.invalidateQueries({ queryKey: ['/api/sales-entries', selectedStaffId, periodStart, periodEnd] });
      queryClient.invalidateQueries({ 
        predicate: (query) => {
          const key = query.queryKey;
          return key[0] === '/api/monthly-summaries' && key[1] === selectedStaffId;
        }
      });
      toast({ 
        title: "Copied to Sales", 
        description: `Invoice ${entryData.invoice} added to sales log`,
      });
    } catch (error) {
      console.error('Error copying to sales:', error);
      toast({ 
        title: "Error copying to sales", 
        description: error instanceof Error ? error.message : "Please try again",
        variant: "destructive" 
      });
    }
  };

  const handleDeleteBizzfloEntry = (id: string) => {
    setBizzfloEntries(bizzfloEntries.filter(entry => entry.id !== id));
  };

  const handleToggleBizzfloInsideSale = (id: string, isInsideSale: boolean) => {
    setBizzfloEntries(bizzfloEntries.map(entry => 
      entry.id === id ? { ...entry, isInsideSale } : entry
    ));
  };
  
  const handleAddCustomPayType = (type: string) => {
    if (!customPayTypes.includes(type)) {
      setCustomPayTypes([...customPayTypes, type]);
    }
  };

  const handleExport = () => {
    if (!isAdmin) {
      toast({
        title: "Access Denied",
        description: "Only administrators can export payroll data",
        variant: "destructive",
      });
      return;
    }

    try {
      const period = getCurrentPayrollPeriod();
      
      // Create payroll summary data for all staff members
      const payrollData = (staffList || []).map(staff => {
        // In a real app, this would fetch data for each staff member
        // For now, using current data as example
        const staffEntries = staff.id === selectedStaffId ? entries : [];
        const staffInsideSales = staff.id === selectedStaffId ? insideSalesEntries : [];
        const staffAdditionalPay = staff.id === selectedStaffId ? additionalPayEntries : [];
        const staffRefunds = staff.id === selectedStaffId ? refunds : [];
        const staffHours = staff.id === selectedStaffId ? hoursData : { regular: 0, pto: 0, wfh: 0, event: 0, other: 0 };
        
        // Calculate totals for this staff member
        const totalSales = staffEntries.reduce((sum, entry) => sum + entry.netTotal, 0);
        const totalTips = staffEntries.reduce((sum, entry) => sum + (entry.tips || 0), 0);
        const totalHours = staffHours.regular + staffHours.pto + staffHours.wfh + staffHours.event + staffHours.other;
        const refundBalance = staffRefunds.reduce((sum, refund) => sum + Number(refund.amountPaidBack || 0), 0);
        const insideSalesCommission = staffInsideSales.reduce((sum, entry) => sum + entry.commission, 0);
        const additionalPay = staffAdditionalPay.reduce((sum, entry) => sum + entry.amount, 0);
        
        // Get staff settings for this specific staff member
        const staffSettings = {
          payType: staff.payType as "hourly" | "salary",
          payRate: Number(staff.payRate),
          baseCommission: Number(staff.baseCommission),
          tierCommission: Number(staff.tierCommission),
          threshold: Number(staff.threshold),
        };
        
        // Calculate base pay
        let basePay = 0;
        if (staffSettings.payType === "hourly") {
          basePay = totalHours * staffSettings.payRate;
        } else {
          basePay = staffSettings.payRate;
        }
        
        // Calculate sales commission
        const salesCommissionRate = totalSales >= staffSettings.threshold 
          ? staffSettings.tierCommission 
          : staffSettings.baseCommission;
        const salesCommission = totalSales * (salesCommissionRate / 100);
        
        // Calculate total pay
        const totalPay = basePay + salesCommission + insideSalesCommission + additionalPay + totalTips - refundBalance;
        
        return {
          'Staff Member': staff.name,
          'Pay Type': staffSettings.payType === 'hourly' ? 'Hourly' : 'Salary',
          'Rate': `$${staffSettings.payRate.toFixed(2)}${staffSettings.payType === 'hourly' ? '/hr' : ''}`,
          'Total Hours': totalHours.toFixed(2),
          'Regular Hours': staffHours.regular,
          'PTO Hours': staffHours.pto,
          'WFH Hours': staffHours.wfh,
          'Event Hours': staffHours.event,
          'Other Hours': staffHours.other,
          'Base Pay': `$${basePay.toFixed(2)}`,
          'Sales Total': `$${totalSales.toFixed(2)}`,
          'Sales Commission': `$${salesCommission.toFixed(2)}`,
          'Commission Rate': `${salesCommissionRate}%`,
          'Inside Sales Count': staffInsideSales.length,
          'Inside Sales Commission': `$${insideSalesCommission.toFixed(2)}`,
          'Additional Pay': `$${additionalPay.toFixed(2)}`,
          'Tips': `$${totalTips.toFixed(2)}`,
          'Refund Balance': `-$${refundBalance.toFixed(2)}`,
          'TOTAL PAY': `$${totalPay.toFixed(2)}`,
        };
      });
      
      // Create worksheet
      const ws = XLSX.utils.json_to_sheet(payrollData);
      
      // Set column widths
      ws['!cols'] = [
        { wch: 20 }, // Staff Member
        { wch: 12 }, // Pay Type
        { wch: 12 }, // Rate
        { wch: 12 }, // Total Hours
        { wch: 12 }, // Regular Hours
        { wch: 12 }, // PTO Hours
        { wch: 12 }, // WFH Hours
        { wch: 12 }, // Event Hours
        { wch: 12 }, // Other Hours
        { wch: 15 }, // Base Pay
        { wch: 15 }, // Sales Total
        { wch: 18 }, // Sales Commission
        { wch: 15 }, // Commission Rate
        { wch: 18 }, // Inside Sales Count
        { wch: 22 }, // Inside Sales Commission
        { wch: 15 }, // Additional Pay
        { wch: 12 }, // Tips
        { wch: 15 }, // Refund Balance
        { wch: 15 }, // TOTAL PAY
        { wch: 16 }, // Payroll Complete
      ];
      
      // Create workbook
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Payroll Summary");
      
      // Generate filename with current date and payroll period
      const filename = `Payroll_Summary_${format(period.start, 'MMddyyyy')}-${format(period.end, 'MMddyyyy')}.xlsx`;
      
      // Download file
      XLSX.writeFile(wb, filename);
      
      toast({
        title: "Export Successful",
        description: `Payroll data exported to ${filename}`,
      });
    } catch (error) {
      console.error("Export error:", error);
      toast({
        title: "Export Failed",
        description: "An error occurred while exporting the data",
        variant: "destructive",
      });
    }
  };

  const handleExportMyEntries = async () => {
    try {
      // Validate staff ID
      if (!selectedStaffId) {
        toast({
          title: "Export Failed",
          description: "No staff member selected",
          variant: "destructive",
        });
        return;
      }

      // Get the selected period or current period
      const period = selectedPeriodId && periods 
        ? periods.find(p => p.id === selectedPeriodId) 
        : currentPeriodInDb;
      
      if (!period) {
        toast({
          title: "Export Failed",
          description: "No payroll period selected",
          variant: "destructive",
        });
        return;
      }

      const startDate = format(new Date(period.startDate), 'yyyy-MM-dd');
      const endDate = format(new Date(period.endDate), 'yyyy-MM-dd');

      // Get the staff member details
      const staffResponse = await fetch(`/api/staff/${selectedStaffId}`);
      if (!staffResponse.ok) {
        throw new Error('Failed to fetch staff details');
      }
      const staffData = await staffResponse.json();
      const staffName = staffData.name || 'Unknown';

      // Fetch all entry types for the selected staff member and period
      const [salesRes, insideSalesRes, refundsRes, hoursRes, additionalPayRes] = await Promise.all([
        fetch(`/api/sales-entries?staffId=${selectedStaffId}&startDate=${startDate}&endDate=${endDate}`),
        fetch(`/api/inside-sales-entries?staffId=${selectedStaffId}&startDate=${startDate}&endDate=${endDate}`),
        fetch(`/api/refunds?staffId=${selectedStaffId}&startDate=${startDate}&endDate=${endDate}`),
        fetch(`/api/hours-entries?staffId=${selectedStaffId}&startDate=${startDate}&endDate=${endDate}`),
        fetch(`/api/additional-pay-entries?staffId=${selectedStaffId}&startDate=${startDate}&endDate=${endDate}`)
      ]);

      const salesEntries = await salesRes.json();
      const insideSalesEntries = await insideSalesRes.json();
      const refundsEntries = await refundsRes.json();
      const hoursEntries = await hoursRes.json();
      const additionalPayEntries = await additionalPayRes.json();

      // Create array to hold all data with section headers
      const exportData: any[] = [];

      // Sales Entries Section
      if (salesEntries.length > 0) {
        exportData.push({ 'SECTION': '=== SALES ENTRIES ===' });
        salesEntries.forEach((entry: any) => {
          exportData.push({
            'Date': format(new Date(entry.date), 'MM/dd/yyyy'),
            'Location': entry.location,
            'Invoice': entry.invoice,
            'Customer': entry.customer,
            'Sales Clerk': entry.salesClerk,
            'Item/Service': entry.itemService,
            'Total': `$${Number(entry.total).toFixed(2)}`,
            'Tax': `$${Number(entry.tax).toFixed(2)}`,
            'Net Total': `$${Number(entry.netTotal).toFixed(2)}`,
            'Tips': entry.tips ? `$${Number(entry.tips).toFixed(2)}` : '$0.00',
            'Note': entry.note || '',
          });
        });
        exportData.push({}); // Empty row
      }

      // Inside Sales Section
      if (insideSalesEntries.length > 0) {
        exportData.push({ 'SECTION': '=== INSIDE SALES ===' });
        insideSalesEntries.forEach((entry: any) => {
          exportData.push({
            'Date': format(new Date(entry.date), 'MM/dd/yyyy'),
            'Amount': `$${Number(entry.amount).toFixed(2)}`,
            'Commission': `$${Number(entry.commission).toFixed(2)}`,
            'Description': entry.description || '',
          });
        });
        exportData.push({}); // Empty row
      }

      // Refunds Section
      if (refundsEntries.length > 0) {
        exportData.push({ 'SECTION': '=== REFUNDS ===' });
        refundsEntries.forEach((entry: any) => {
          exportData.push({
            'Date': format(new Date(entry.refundDate), 'MM/dd/yyyy'),
            'Invoice': entry.invoice,
            'Customer': entry.customer,
            'Sales Clerk': entry.salesClerk,
            'Amount Owed': `$${Number(entry.amountOwed).toFixed(2)}`,
            'Amount Paid Back': `$${Number(entry.amountPaidBack).toFixed(2)}`,
            'Balance': `$${(Number(entry.amountOwed) - Number(entry.amountPaidBack)).toFixed(2)}`,
            'Note': entry.note || '',
          });
        });
        exportData.push({}); // Empty row
      }

      // Hours Entries Section
      if (hoursEntries.length > 0) {
        exportData.push({ 'SECTION': '=== HOURS ===' });
        hoursEntries.forEach((entry: any) => {
          exportData.push({
            'Date': format(new Date(entry.date), 'MM/dd/yyyy'),
            'Category': entry.category,
            'Hours': Number(entry.hours).toFixed(2),
            'Note': entry.note || '',
          });
        });
        exportData.push({}); // Empty row
      }

      // Additional Pay Section
      if (additionalPayEntries.length > 0) {
        exportData.push({ 'SECTION': '=== ADDITIONAL PAY ===' });
        additionalPayEntries.forEach((entry: any) => {
          exportData.push({
            'Date': format(new Date(entry.date), 'MM/dd/yyyy'),
            'Category': entry.category,
            'Amount': `$${Number(entry.amount).toFixed(2)}`,
            'Description': entry.description || '',
          });
        });
      }

      // Create worksheet
      const ws = XLSX.utils.json_to_sheet(exportData);

      // Auto-size columns
      const colWidths = [
        { wch: 12 }, // Date/Section
        { wch: 20 }, // Location/Amount/etc
        { wch: 15 }, // Invoice/Commission
        { wch: 20 }, // Customer/Description
        { wch: 20 }, // Sales Clerk/Category
        { wch: 30 }, // Item/Service
        { wch: 12 }, // Total/Hours
        { wch: 12 }, // Tax
        { wch: 12 }, // Net Total
        { wch: 12 }, // Tips
        { wch: 40 }, // Note
      ];
      ws['!cols'] = colWidths;

      // Create workbook
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "My Entries");

      // Generate filename
      const filename = `Entries_${staffName.replace(/\s+/g, '')}_${format(new Date(period.startDate), 'MMddyyyy')}-${format(new Date(period.endDate), 'MMddyyyy')}.xlsx`;

      // Download file
      XLSX.writeFile(wb, filename);

      toast({
        title: "Export Successful",
        description: `Your entries exported to ${filename}`,
      });
    } catch (error) {
      console.error("Export error:", error);
      toast({
        title: "Export Failed",
        description: "An error occurred while exporting your entries",
        variant: "destructive",
      });
    }
  };

  // Calculate totals for payroll summary
  // IMPORTANT: Only 'entries' (Sales section) affects pay calculations
  // 'bizzfloEntries' are for review only and do NOT affect pay until copied to Sales
  const totalSales = entries.reduce((sum, entry) => sum + Number(entry.netTotal || 0), 0);
  const totalTips = entries.reduce((sum, entry) => sum + Number(entry.tips || 0), 0);
  const refundBalance = refunds.reduce((sum, refund) => sum + Number(refund.amountPaidBack || 0), 0);
  const totalInsideSales = insideSalesEntries.reduce((sum, entry) => sum + Number(entry.amount || 0), 0);
  const totalAdditionalPay = additionalPayEntries.reduce((sum, entry) => sum + Number(entry.amount || 0), 0);
  
  // Calculate hours from real API data
  const hoursData = {
    regular: hoursEntries.reduce((sum, entry) => sum + Number(entry.regularHours || 0), 0),
    pto: hoursEntries.reduce((sum, entry) => sum + Number(entry.ptoHours || 0), 0),
    wfh: hoursEntries.reduce((sum, entry) => sum + Number(entry.wfhHours || 0), 0),
    event: hoursEntries.reduce((sum, entry) => sum + Number(entry.eventHours || 0), 0),
    other: hoursEntries.reduce((sum, entry) => sum + Number(entry.otherHours || 0), 0),
  };
  const totalHours = hoursData.regular + hoursData.pto + hoursData.wfh + hoursData.event + hoursData.other;
  
  // Get actual staff member settings from database (not mock data!)
  // Use historical settings if available (when viewing past periods), otherwise use current settings
  const selectedStaff = staffList?.find(s => s.id === selectedStaffId);
  const actualStaffSettings = historicalSettings || (selectedStaff ? {
    payType: selectedStaff.payType as "hourly" | "salary",
    payRate: Number(selectedStaff.payRate),
    baseCommission: Number(selectedStaff.baseCommission),
    tierCommission: Number(selectedStaff.tierCommission),
    threshold: Number(selectedStaff.threshold),
    insideSaleCommission: Number(selectedStaff.insideSaleCommission),
    isInsideSales: selectedStaff.isInsideSales,
  } : mockStaffSettings); // Fallback to mock only if no staff selected
  
  // Calculate commission
  const salesCommissionRate = totalSales >= actualStaffSettings.threshold 
    ? actualStaffSettings.tierCommission 
    : actualStaffSettings.baseCommission;
  const totalCommission = (totalSales + totalInsideSales) * (salesCommissionRate / 100);

  // Show staff selector screen for managers who haven't selected
  if (isManager && !selectedStaffId && accessibleStaff.length > 0) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="w-full max-w-md space-y-4">
          <div className="text-center space-y-2">
            <h1 className="text-2xl font-semibold">Select Staff Member</h1>
            <p className="text-muted-foreground">Choose which staff member's data you want to view</p>
          </div>
          <StaffSelector 
            staff={accessibleStaff}
            selectedStaffId={selectedStaffId || ""}
            onSelectStaff={setSelectedStaffId}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <Tabs defaultValue="tracker" className="w-full">
        <header className="border-b bg-card/50 backdrop-blur sticky top-0 z-10">
          <div className="container mx-auto px-6 py-4">
            <div className="flex gap-6">
              {/* Logo on the left */}
              <div className="flex-shrink-0">
                <img 
                  src={lifeSculptLogo} 
                  alt="LifeSculpt Logo" 
                  className="h-28 w-auto"
                  data-testid="img-lifesculpt-logo"
                />
              </div>
              
              {/* Title, tabs, and controls on the right */}
              <div className="flex-1 flex flex-col gap-3">
                {/* Top row: Title and user controls */}
                <div className="flex items-center justify-between gap-4 flex-wrap">
                  <h1 className="text-2xl font-semibold">Sales Tracker</h1>
                  <div className="flex items-center gap-3 flex-wrap">
                    <div className="flex items-center gap-2 text-sm">
                      <span className="text-muted-foreground">Logged in as:</span>
                      <Badge variant="outline" data-testid="badge-username">{user?.username}</Badge>
                      {isAdmin && <Badge variant="default" data-testid="badge-admin-role">Admin</Badge>}
                    </div>
                    {isAdmin && <AdminSettingsDialog />}
                    {user && <ChangePasswordDialog userId={user.id} />}
                    <ThemeToggle />
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleLogout}
                      data-testid="button-logout"
                    >
                      <LogOut className="w-4 h-4 mr-2" />
                      Logout
                    </Button>
                  </div>
                </div>
                
                {/* Bottom row: Tabs */}
                <div>
                  <TabsList data-testid="tablist-main-nav" className="h-11 text-base">
                    <TabsTrigger value="tracker" data-testid="tab-tracker" className="text-base px-6">Commission Tracker</TabsTrigger>
                    <TabsTrigger value="clients" data-testid="tab-clients" className="text-base px-6">Clients</TabsTrigger>
                    {isAdmin && <TabsTrigger value="campaigns" data-testid="tab-campaigns" className="text-base px-6">Campaigns</TabsTrigger>}
                    {isAdmin && <TabsTrigger value="dashboard" data-testid="tab-dashboard" className="text-base px-6">Dashboard</TabsTrigger>}
                  </TabsList>
                </div>
              </div>
            </div>
          </div>
        </header>

        <TabsContent value="tracker" className="mt-0">
          <main className="container mx-auto px-6 py-8">
            {/* Staff and Period Selectors */}
            <div className="flex items-center gap-4 mb-6 flex-wrap">
              {(isAdmin || isManager) && selectedStaffId && (
                <StaffSelector 
                  staff={isManager ? accessibleStaff : (staffList || [])}
                  selectedStaffId={selectedStaffId}
                  onSelectStaff={setSelectedStaffId}
                />
              )}
              <PayrollPeriodSelector 
                selectedPeriodId={selectedPeriodId}
                onPeriodChange={setSelectedPeriodId}
              />
            </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
          <QuickStatsCard
            title="Total Sales"
            value={`$${totalSales.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
            subtitle="This period"
            icon={DollarSign}
            className="panel-total-sales"
          />
          <QuickStatsCard
            title="Hours Logged"
            value={totalHours.toString()}
            subtitle="This period"
            icon={Clock}
            className="panel-hours-logged"
          />
        </div>

        {/* Payroll Summary, Commission Progress, and Notes */}
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-4 gap-6 mb-8">
          <PayrollSummary
            regularHours={hoursData.regular}
            ptoHours={hoursData.pto}
            wfhHours={hoursData.wfh}
            eventHours={hoursData.event}
            otherHours={hoursData.other}
            hoursEntries={hoursEntries}
            totalSales={totalSales}
            salesEntries={allEntries}
            insideSalesEntries={insideSalesEntries}
            additionalPayEntries={additionalPayEntries}
            refundBalance={refundBalance}
            refundEntries={refunds}
            tips={totalTips}
            settings={actualStaffSettings}
            monthStartingTotals={monthStartingTotals}
            className="panel-payroll-summary"
          />
          
          <CommissionDisplay
            staffId={selectedStaffId || ''}
            months={commissionMonths}
            threshold={actualStaffSettings.threshold}
            className="panel-commission-tracker"
          />
          
          <PayrollNotes
            staffId={selectedStaffId || ''}
            periodId={selectedPeriodId || ''}
            isAdmin={isAdmin}
            className="panel-payroll-notes"
          />
          
          <PayrollCompletionControl
            staffName={staffList?.find(s => s.id === selectedStaffId)?.name || ""}
            isComplete={isPayrollComplete}
            isAdmin={isAdmin}
            onToggleComplete={handleTogglePayrollComplete}
            className="panel-payroll-status"
          />
        </div>

        {/* Entry Forms */}
        <Tabs defaultValue="sales" className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <TabsList>
              <TabsTrigger value="sales">Sales</TabsTrigger>
              <TabsTrigger value="hours">Hours</TabsTrigger>
              <TabsTrigger value="refunds">Refunds</TabsTrigger>
              <TabsTrigger value="additional">Additional Pay</TabsTrigger>
              {isAdmin && <TabsTrigger value="bizzflo">Excel Copy and Paste</TabsTrigger>}
            </TabsList>
          </div>

          <TabsContent value="sales">
            <SalesEntryForm 
              onAddEntry={handleAddEntry} 
              disabled={!canEdit}
              periodStart={periodStart}
              periodEnd={periodEnd}
              defaultLocation={staffList?.find(s => s.id === selectedStaffId)?.defaultLocation ?? undefined}
              staffMemberName={staffList?.find(s => s.id === selectedStaffId)?.name}
            />
          </TabsContent>

          <TabsContent value="hours">
            <HoursEntryForm 
              disabled={!canEdit}
              defaultLocation={staffList?.find(s => s.id === selectedStaffId)?.defaultLocation ?? undefined}
              staffId={selectedStaffId || undefined}
              isAdmin={isAdmin}
              isManager={isManager}
              periodStart={periodStart}
              periodEnd={periodEnd}
            />
          </TabsContent>

          <TabsContent value="refunds">
            <RefundsForm 
              disabled={!canEdit}
              defaultLocation={staffList?.find(s => s.id === selectedStaffId)?.defaultLocation ?? undefined}
              staffId={selectedStaffId || undefined}
              periodStart={periodStart}
              periodEnd={periodEnd}
            />
          </TabsContent>

          <TabsContent value="additional">
            <AdditionalPayForm 
              onAddEntry={handleAddAdditionalPay}
              customPayTypes={customPayTypes}
              onAddCustomType={handleAddCustomPayType}
              disabled={!canEdit}
              defaultLocation={staffList?.find(s => s.id === selectedStaffId)?.defaultLocation ?? undefined}
              periodStart={periodStart}
              periodEnd={periodEnd}
            />
          </TabsContent>

          {isAdmin && (
            <TabsContent value="bizzflo">
              <BizzfloPasteForm 
                onEntriesParsed={handleBizzfloEntriesParsed}
                isAdmin={isAdmin}
              />
            </TabsContent>
          )}
        </Tabs>

        {/* Recent Entries */}
        <div className="space-y-8">
          <div className="space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2 table-headline-bar">
              <h2 className="text-xl font-semibold">Recent Sales Entries</h2>
              <div className="flex gap-2 flex-wrap">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div>
                      <Button 
                        variant="outline" 
                        onClick={handleExportMyEntries} 
                        data-testid="button-export-my-entries"
                        disabled={!selectedStaffId}
                      >
                        <Download className="h-4 w-4 mr-2" />
                        Export My Entries
                      </Button>
                    </div>
                  </TooltipTrigger>
                  {!selectedStaffId && (
                    <TooltipContent>
                      <p>You must be linked to a staff member to export entries</p>
                    </TooltipContent>
                  )}
                </Tooltip>
                {isAdmin && (
                  <Button variant="outline" onClick={handleExport} data-testid="button-export-global">
                    <Download className="h-4 w-4 mr-2" />
                    Export Global Payroll Summary
                  </Button>
                )}
              </div>
            </div>
            <div className="max-h-[500px] overflow-auto rounded-md border">
              <EntriesTable 
                entries={entries} 
                onDelete={handleDeleteEntry} 
                onEdit={handleEditEntry}
                commissionRate={salesCommissionRate}
                baseCommissionRate={actualStaffSettings.baseCommission}
                tierCommissionRate={actualStaffSettings.tierCommission}
                threshold={actualStaffSettings.threshold}
                onReorder={handleReorderEntries}
                insideSaleCommission={selectedStaff ? Number(selectedStaff.insideSaleCommission) : 30}
                onToggleInsideSale={handleToggleInsideSale}
                monthStartingTotals={monthStartingTotals}
              />
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between table-headline-bar">
              <h2 className="text-xl font-semibold">Recent Inside Sales</h2>
            </div>
            <div className="max-h-[500px] overflow-auto rounded-md border">
              <EntriesTable 
                entries={insideSalesFromRegular} 
                onDelete={handleDeleteEntry} 
                onEdit={handleEditEntry}
                commissionRate={salesCommissionRate}
                baseCommissionRate={actualStaffSettings.baseCommission}
                tierCommissionRate={actualStaffSettings.tierCommission}
                threshold={actualStaffSettings.threshold}
                insideSaleCommission={selectedStaff ? Number(selectedStaff.insideSaleCommission) : 30}
                onToggleInsideSale={handleToggleInsideSale}
                monthStartingTotals={monthStartingTotals}
              />
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between table-headline-bar">
              <h2 className="text-xl font-semibold">Recent Hours</h2>
            </div>
            <div className="max-h-[500px] overflow-auto rounded-md border">
              <HoursTable 
                entries={hoursEntries} 
                onEdit={handleEditHours}
                onDelete={handleDeleteHours}
              />
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between table-headline-bar">
              <h2 className="text-xl font-semibold">Recent Additional Pay</h2>
            </div>
            <div className="max-h-[500px] overflow-auto rounded-md border">
              <AdditionalPayTable 
                entries={additionalPayEntries} 
                onEdit={handleEditAdditionalPay}
                onDelete={handleDeleteAdditionalPay}
              />
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between table-headline-bar">
              <h2 className="text-xl font-semibold">Recent Refunds</h2>
            </div>
            <div className="max-h-[500px] overflow-auto rounded-md border">
              <RefundsTable refunds={refunds} onDelete={handleDeleteRefund} onEdit={handleEditRefund} />
            </div>
          </div>

          {/* Bizzflo Entries - Only show if there are entries */}
          {bizzfloEntries.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-4 flex-wrap">
                  <h2 className="text-xl font-semibold">Excel Entries (Review Only)</h2>
                  <Badge variant="outline" className="text-base" data-testid="badge-bizzflo-total">
                    Total: ${bizzfloEntries.reduce((sum, entry) => sum + entry.netTotal, 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </Badge>
                </div>
                <div className="flex items-center gap-4 text-sm text-muted-foreground flex-wrap">
                  <div className="flex items-center gap-2">
                    <Badge variant="default" className="bg-chart-2">Matched</Badge>
                    <span>= Invoice + amounts match</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="default" className="bg-orange-600">Mismatch</Badge>
                    <span>= Invoice found, amounts differ</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="default" className="bg-yellow-600">Missing</Badge>
                    <span>= Not in Sales section</span>
                  </div>
                  <span className="text-xs font-medium text-yellow-600 dark:text-yellow-500">
                    ⚠️ Does not affect pay until copied to Sales
                  </span>
                </div>
              </div>
              <div className="max-h-[500px] overflow-auto rounded-md border">
                <BizzfloEntriesTable
                  entries={bizzfloEntries}
                  salesEntries={entries}
                  onCopyToSales={handleCopyToSales}
                  onDelete={handleDeleteBizzfloEntry}
                  isAdmin={isAdmin}
                  onToggleInsideSale={handleToggleBizzfloInsideSale}
                />
              </div>
            </div>
          )}
        </div>
          </main>
        </TabsContent>

        <TabsContent value="clients" className="mt-0">
          <main className="container mx-auto px-6 py-8">
            <ClientsTab />
          </main>
        </TabsContent>

        <TabsContent value="campaigns" className="mt-0">
          <main className="container mx-auto">
            <Campaigns />
          </main>
        </TabsContent>

        {isAdmin && (
          <TabsContent value="dashboard">
            <main className="container mx-auto px-6 py-8">
              <DashboardAnalytics 
                selectedMonth={selectedMonth}
                onMonthChange={setSelectedMonth}
              />
            </main>
          </TabsContent>
        )}
      </Tabs>
      
      {/* Edit Dialogs */}
      <EditSalesDialog
        entry={editingEntry}
        open={showEditSalesDialog}
        onOpenChange={setShowEditSalesDialog}
        onSave={handleSaveEntry}
        staffId={selectedStaffId || undefined}
      />
      
      <EditRefundDialog
        refund={editingRefund}
        open={showEditRefundDialog}
        onOpenChange={setShowEditRefundDialog}
        onSave={handleSaveRefund}
        staffId={selectedStaffId || undefined}
      />
      
      <EditInsideSaleDialog
        entry={editingInsideSale}
        open={showEditInsideSaleDialog}
        onOpenChange={setShowEditInsideSaleDialog}
        onSave={handleSaveInsideSale}
        staffId={selectedStaffId || undefined}
      />
      
      <EditAdditionalPayDialog
        entry={editingAdditionalPay}
        open={showEditAdditionalPayDialog}
        onOpenChange={setShowEditAdditionalPayDialog}
        onSave={handleSaveAdditionalPay}
        staffId={selectedStaffId || undefined}
      />

      <EditHoursDialog
        entry={editingHours}
        open={showEditHoursDialog}
        onOpenChange={setShowEditHoursDialog}
        onSave={handleSaveHours}
        defaultLocation={staffList?.find(s => s.id === selectedStaffId)?.defaultLocation ?? undefined}
        staffPayType={actualStaffSettings.payType}
      />
    </div>
  );
}
