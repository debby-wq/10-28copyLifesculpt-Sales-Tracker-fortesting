import { useState, useMemo } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Settings, Pencil, Trash2, KeyRound, Copy, Check, Eye, EyeOff, Archive, ArchiveRestore, History } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { PasswordConfirmDialog } from "@/components/PasswordConfirmDialog";
import { format, parseISO } from "date-fns";
import { getTodayInputString } from "@/lib/dateUtils";

export function AdminSettingsDialog() {
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const queryClient = useQueryClient();

  // Delete confirmation dialog state
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ type: string; id: string; name: string } | null>(null);

  // Edit dialog state
  const [editStaffId, setEditStaffId] = useState<string | null>(null);
  const [editUserId, setEditUserId] = useState<string | null>(null);
  const [editLocationId, setEditLocationId] = useState<string | null>(null);

  // New user form state
  const [newUsername, setNewUsername] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newStaffId, setNewStaffId] = useState("");
  const [newIsAdmin, setNewIsAdmin] = useState(false);
  const [newIsManager, setNewIsManager] = useState(false);
  const [newStaffAssignments, setNewStaffAssignments] = useState<string[]>([]);

  // New staff form state
  const [newStaffName, setNewStaffName] = useState("");
  const [newStaffDefaultLocation, setNewStaffDefaultLocation] = useState("");
  const [newStaffPayType, setNewStaffPayType] = useState("");
  const [newStaffPayRate, setNewStaffPayRate] = useState("");
  const [newStaffBaseCommission, setNewStaffBaseCommission] = useState("5");
  const [newStaffTierCommission, setNewStaffTierCommission] = useState("10");
  const [newStaffThreshold, setNewStaffThreshold] = useState("30000");
  const [newStaffInsideCommission, setNewStaffInsideCommission] = useState("30");
  const [newStaffIsInsideSales, setNewStaffIsInsideSales] = useState(false);

  // Edit staff form state
  const [editStaffName, setEditStaffName] = useState("");
  const [editStaffDefaultLocation, setEditStaffDefaultLocation] = useState("");
  const [editStaffPayType, setEditStaffPayType] = useState("");
  const [editStaffPayRate, setEditStaffPayRate] = useState("");
  const [editStaffBaseCommission, setEditStaffBaseCommission] = useState("");
  const [editStaffTierCommission, setEditStaffTierCommission] = useState("");
  const [editStaffThreshold, setEditStaffThreshold] = useState("");
  const [editStaffInsideCommission, setEditStaffInsideCommission] = useState("");
  const [editStaffIsInsideSales, setEditStaffIsInsideSales] = useState(false);
  const [editStaffEffectiveDate, setEditStaffEffectiveDate] = useState("");

  // Settings history dialog state
  const [settingsHistoryDialogOpen, setSettingsHistoryDialogOpen] = useState(false);
  const [selectedStaffForHistory, setSelectedStaffForHistory] = useState<string | null>(null);

  // Edit user form state
  const [editUsername, setEditUsername] = useState("");
  const [editUserStaffId, setEditUserStaffId] = useState("");
  const [editUserIsAdmin, setEditUserIsAdmin] = useState(false);
  const [editUserIsManager, setEditUserIsManager] = useState(false);
  const [editUserStaffAssignments, setEditUserStaffAssignments] = useState<string[]>([]);

  // New location form state
  const [newLocationName, setNewLocationName] = useState("");

  // Edit location form state
  const [editLocationName, setEditLocationName] = useState("");

  // Reset password dialog state
  const [resetPasswordDialogOpen, setResetPasswordDialogOpen] = useState(false);
  const [resetPasswordData, setResetPasswordData] = useState<{ username: string; password: string } | null>(null);
  const [passwordCopied, setPasswordCopied] = useState(false);

  // Password visibility state
  const [showNewPassword, setShowNewPassword] = useState(false);

  // Payroll period form state
  const [newPeriodStartDate, setNewPeriodStartDate] = useState("");
  const [newPeriodEndDate, setNewPeriodEndDate] = useState("");
  const [newPeriodPayDate, setNewPeriodPayDate] = useState("");
  const [showArchivedPeriods, setShowArchivedPeriods] = useState(false);

  // Password confirmation state for archiving
  const [passwordConfirmOpen, setPasswordConfirmOpen] = useState(false);
  const [pendingArchiveAction, setPendingArchiveAction] = useState<{ id: string; isArchived: boolean } | null>(null);

  // Fetch data
  const { data: staffList } = useQuery<any[]>({
    queryKey: ["/api/staff"],
  });

  const { data: usersList } = useQuery<any[]>({
    queryKey: ["/api/users"],
  });

  const { data: locationsList } = useQuery<any[]>({
    queryKey: ["/api/locations"],
  });

  const { data: payrollPeriodsList } = useQuery<any[]>({
    queryKey: ["/api/payroll-periods", showArchivedPeriods],
    queryFn: async () => {
      const response = await fetch(`/api/payroll-periods?includeArchived=${showArchivedPeriods}`, {
        credentials: 'include'
      });
      if (!response.ok) throw new Error('Failed to fetch payroll periods');
      return response.json();
    },
  });

  // Fetch staff settings history for selected staff member
  const { data: staffSettingsHistory } = useQuery<any[]>({
    queryKey: ["/api/staff", selectedStaffForHistory, "settings-history"],
    enabled: !!selectedStaffForHistory,
    queryFn: async () => {
      const response = await fetch(`/api/staff/${selectedStaffForHistory}/settings-history`, {
        credentials: 'include'
      });
      if (!response.ok) throw new Error('Failed to fetch settings history');
      return response.json();
    },
  });

  // Sort staff, users, and locations alphabetically
  const sortedStaffList = useMemo(() => {
    if (!staffList) return [];
    return [...staffList].sort((a, b) => a.name.localeCompare(b.name));
  }, [staffList]);

  const sortedUsersList = useMemo(() => {
    if (!usersList) return [];
    return [...usersList].sort((a, b) => a.username.localeCompare(b.username));
  }, [usersList]);

  const sortedLocationsList = useMemo(() => {
    if (!locationsList) return [];
    return [...locationsList].sort((a, b) => a.name.localeCompare(b.name));
  }, [locationsList]);

  // Create staff mutation
  const createStaffMutation = useMutation({
    mutationFn: async (staffData: any) => {
      const res = await apiRequest("POST", "/api/staff", staffData);
      return await res.json();
    },
    onSuccess: () => {
      setNewStaffName("");
      setNewStaffDefaultLocation("");
      setNewStaffPayType("");
      setNewStaffPayRate("");
      setNewStaffBaseCommission("5");
      setNewStaffTierCommission("10");
      setNewStaffThreshold("30000");
      setNewStaffInsideCommission("30");
      setNewStaffIsInsideSales(false);
      queryClient.invalidateQueries({ queryKey: ["/api/staff"] });
      toast({ title: "Staff Member Created", description: "New staff member has been created successfully." });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Failed to create staff member", variant: "destructive" });
    },
  });

  // Update staff mutation
  const updateStaffMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const res = await apiRequest("PATCH", `/api/staff/${id}`, data);
      return await res.json();
    },
    onSuccess: (data, variables) => {
      setEditStaffId(null);
      queryClient.invalidateQueries({ queryKey: ["/api/staff"] });
      // Invalidate settings history for the updated staff member
      queryClient.invalidateQueries({ queryKey: ["/api/staff", variables.id, "settings-history"] });
      toast({ title: "Staff Updated", description: "Staff member has been updated successfully." });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Failed to update staff member", variant: "destructive" });
    },
  });

  // Delete staff mutation
  const deleteStaffMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("DELETE", `/api/staff/${id}`);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/staff"] });
      toast({ title: "Staff Deleted", description: "Staff member has been deleted successfully." });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Failed to delete staff member", variant: "destructive" });
    },
  });

  // Create user mutation
  const createUserMutation = useMutation({
    mutationFn: async (userData: any) => {
      const res = await apiRequest("POST", "/api/users", userData);
      return await res.json();
    },
    onSuccess: () => {
      setNewUsername("");
      setNewPassword("");
      setNewStaffId("");
      setNewIsAdmin(false);
      setNewIsManager(false);
      setNewStaffAssignments([]);
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      toast({ title: "User Created", description: "New user has been created successfully." });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Failed to create user", variant: "destructive" });
    },
  });

  // Update user mutation
  const updateUserMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const res = await apiRequest("PATCH", `/api/users/${id}`, data);
      return await res.json();
    },
    onSuccess: () => {
      setEditUserId(null);
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      toast({ title: "User Updated", description: "User has been updated successfully." });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Failed to update user", variant: "destructive" });
    },
  });

  // Delete user mutation
  const deleteUserMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("DELETE", `/api/users/${id}`);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      toast({ title: "User Deleted", description: "User has been deleted successfully." });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Failed to delete user", variant: "destructive" });
    },
  });

  // Reset password mutation
  const resetPasswordMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("POST", `/api/users/${id}/reset-password`);
      return await res.json();
    },
    onSuccess: (data) => {
      setResetPasswordData({ username: data.username, password: data.newPassword });
      setResetPasswordDialogOpen(true);
      setPasswordCopied(false);
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Failed to reset password", variant: "destructive" });
    },
  });

  // Create location mutation
  const createLocationMutation = useMutation({
    mutationFn: async (locationData: any) => {
      const res = await apiRequest("POST", "/api/locations", locationData);
      return await res.json();
    },
    onSuccess: () => {
      setNewLocationName("");
      queryClient.invalidateQueries({ queryKey: ["/api/locations"] });
      toast({ title: "Location Created", description: "New location has been created successfully." });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Failed to create location", variant: "destructive" });
    },
  });

  // Update location mutation
  const updateLocationMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const res = await apiRequest("PATCH", `/api/locations/${id}`, data);
      return await res.json();
    },
    onSuccess: () => {
      setEditLocationId(null);
      queryClient.invalidateQueries({ queryKey: ["/api/locations"] });
      toast({ title: "Location Updated", description: "Location has been updated successfully." });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Failed to update location", variant: "destructive" });
    },
  });

  // Delete location mutation
  const deleteLocationMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("DELETE", `/api/locations/${id}`);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/locations"] });
      toast({ title: "Location Deleted", description: "Location has been deleted successfully." });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Failed to delete location", variant: "destructive" });
    },
  });

  // Create payroll period mutation
  const createPayrollPeriodMutation = useMutation({
    mutationFn: async (periodData: any) => {
      const res = await apiRequest("POST", "/api/payroll-periods", periodData);
      return await res.json();
    },
    onSuccess: () => {
      setNewPeriodStartDate("");
      setNewPeriodEndDate("");
      setNewPeriodPayDate("");
      queryClient.invalidateQueries({ queryKey: ["/api/payroll-periods"] });
      toast({ title: "Payroll Period Created", description: "New payroll period has been created successfully." });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Failed to create payroll period", variant: "destructive" });
    },
  });

  // Archive payroll period mutation
  const archivePayrollPeriodMutation = useMutation({
    mutationFn: async ({ id, password }: { id: string; password: string }) => {
      const res = await apiRequest("PATCH", `/api/payroll-periods/${id}/archive`, { password });
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/payroll-periods"] });
      toast({ title: "Payroll Period Archived", description: "Payroll period has been archived successfully." });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Failed to archive payroll period", variant: "destructive" });
    },
  });

  // Unarchive payroll period mutation
  const unarchivePayrollPeriodMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("PATCH", `/api/payroll-periods/${id}/unarchive`);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/payroll-periods"] });
      toast({ title: "Payroll Period Restored", description: "Payroll period has been restored successfully." });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Failed to restore payroll period", variant: "destructive" });
    },
  });

  // Delete payroll period mutation
  const deletePayrollPeriodMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("DELETE", `/api/payroll-periods/${id}`);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/payroll-periods"] });
      toast({ title: "Payroll Period Deleted", description: "Payroll period has been deleted successfully." });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Failed to delete payroll period", variant: "destructive" });
    },
  });

  const handleCreateStaff = (e: React.FormEvent) => {
    e.preventDefault();
    // Pay rate is optional for inside sales staff (can be 0)
    if (!newStaffName || !newStaffPayType || (!newStaffPayRate && !newStaffIsInsideSales)) {
      toast({ title: "Validation Error", description: "Name and pay type are required. Pay rate is required unless Inside Sales Staff is checked.", variant: "destructive" });
      return;
    }
    createStaffMutation.mutate({
      name: newStaffName,
      defaultLocation: newStaffDefaultLocation,
      payType: newStaffPayType,
      payRate: newStaffPayRate || "0", // Default to 0 for inside sales staff
      baseCommission: newStaffBaseCommission,
      tierCommission: newStaffTierCommission,
      threshold: newStaffThreshold,
      insideSaleCommission: newStaffInsideCommission,
      isInsideSales: newStaffIsInsideSales,
    });
  };

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUsername || !newPassword) {
      toast({ title: "Validation Error", description: "Username and password are required", variant: "destructive" });
      return;
    }
    
    // Determine role
    let role = 'staff';
    if (newIsAdmin) {
      role = 'admin';
    } else if (newIsManager) {
      role = 'manager';
    }
    
    createUserMutation.mutate({
      username: newUsername,
      password: newPassword,
      staffId: newStaffId && newStaffId !== "none" ? newStaffId : undefined,
      isAdmin: newIsAdmin,
      role: role,
      staffAssignments: newIsManager ? newStaffAssignments : undefined,
    });
  };

  const handleCreateLocation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLocationName) {
      toast({ title: "Validation Error", description: "Location name is required", variant: "destructive" });
      return;
    }
    createLocationMutation.mutate({
      name: newLocationName,
      displayOrder: (locationsList?.length || 0) + 1,
    });
  };

  const handleCreatePayrollPeriod = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPeriodStartDate || !newPeriodEndDate || !newPeriodPayDate) {
      toast({ title: "Validation Error", description: "All dates are required", variant: "destructive" });
      return;
    }
    createPayrollPeriodMutation.mutate({
      startDate: newPeriodStartDate,
      endDate: newPeriodEndDate,
      payDate: newPeriodPayDate,
    });
  };

  const handleEditStaff = (staff: any) => {
    setEditStaffId(staff.id);
    setEditStaffName(staff.name);
    setEditStaffDefaultLocation(staff.defaultLocation || "");
    setEditStaffPayType(staff.payType);
    setEditStaffPayRate(staff.payRate);
    setEditStaffBaseCommission(staff.baseCommission);
    setEditStaffTierCommission(staff.tierCommission);
    setEditStaffThreshold(staff.threshold);
    setEditStaffInsideCommission(staff.insideSaleCommission);
    setEditStaffIsInsideSales(staff.isInsideSales || false);
    // Default to today's date for payment settings changes
    setEditStaffEffectiveDate(getTodayInputString());
  };

  const handleSaveStaff = (id: string) => {
    // Pay rate is optional for inside sales staff (can be 0)
    if (!editStaffName || !editStaffPayType || (!editStaffPayRate && !editStaffIsInsideSales)) {
      toast({ title: "Validation Error", description: "Name and pay type are required. Pay rate is required unless Inside Sales Staff is checked.", variant: "destructive" });
      return;
    }
    if (!editStaffEffectiveDate) {
      toast({ title: "Validation Error", description: "Effective date is required for payment settings changes", variant: "destructive" });
      return;
    }
    updateStaffMutation.mutate({
      id,
      data: {
        name: editStaffName,
        defaultLocation: editStaffDefaultLocation,
        payType: editStaffPayType,
        payRate: editStaffPayRate || "0", // Default to 0 for inside sales staff
        baseCommission: editStaffBaseCommission,
        tierCommission: editStaffTierCommission,
        threshold: editStaffThreshold,
        insideSaleCommission: editStaffInsideCommission,
        isInsideSales: editStaffIsInsideSales,
        effectiveDate: editStaffEffectiveDate,
      },
    });
  };

  const handleEditUser = async (user: any) => {
    setEditUserId(user.id);
    setEditUsername(user.username);
    setEditUserStaffId(user.staffId || "none");
    setEditUserIsAdmin(user.isAdmin);
    setEditUserIsManager(user.role === 'manager');
    
    // Fetch staff assignments if manager
    if (user.role === 'manager') {
      try {
        const response = await fetch(`/api/users/${user.id}/staff-access`, {
          credentials: 'include'
        });
        if (response.ok) {
          const staffAccess = await response.json();
          setEditUserStaffAssignments(staffAccess.map((s: any) => s.id));
        }
      } catch (error) {
        console.error('Failed to fetch staff assignments:', error);
      }
    } else {
      setEditUserStaffAssignments([]);
    }
  };

  const handleSaveUser = (id: string) => {
    // Determine role
    let role = 'staff';
    if (editUserIsAdmin) {
      role = 'admin';
    } else if (editUserIsManager) {
      role = 'manager';
    }
    
    updateUserMutation.mutate({
      id,
      data: {
        username: editUsername,
        staffId: editUserStaffId && editUserStaffId !== "none" ? editUserStaffId : null,
        isAdmin: editUserIsAdmin,
        role: role,
        staffAssignments: editUserIsManager ? editUserStaffAssignments : undefined,
      },
    });
  };

  const handleEditLocation = (location: any) => {
    setEditLocationId(location.id);
    setEditLocationName(location.name);
  };

  const handleSaveLocation = (id: string) => {
    updateLocationMutation.mutate({
      id,
      data: {
        name: editLocationName,
      },
    });
  };

  const handleResetPassword = (userId: string) => {
    resetPasswordMutation.mutate(userId);
  };

  const handleCopyPassword = async () => {
    if (!resetPasswordData) return;
    try {
      await navigator.clipboard.writeText(resetPasswordData.password);
      setPasswordCopied(true);
      toast({ title: "Copied!", description: "Password copied to clipboard" });
      setTimeout(() => setPasswordCopied(false), 2000);
    } catch (error) {
      toast({ title: "Error", description: "Failed to copy password", variant: "destructive" });
    }
  };

  const handleDelete = (type: string, id: string, name: string) => {
    setDeleteTarget({ type, id, name });
    setDeleteDialogOpen(true);
  };

  const handleArchivePeriod = (id: string) => {
    setPendingArchiveAction({ id, isArchived: false });
    setPasswordConfirmOpen(true);
  };

  const handleUnarchivePeriod = (id: string) => {
    unarchivePayrollPeriodMutation.mutate(id);
  };

  const handlePasswordConfirm = (password: string) => {
    if (pendingArchiveAction) {
      archivePayrollPeriodMutation.mutate({ 
        id: pendingArchiveAction.id, 
        password 
      });
      setPendingArchiveAction(null);
    }
    setPasswordConfirmOpen(false);
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    
    if (deleteTarget.type === "staff") {
      deleteStaffMutation.mutate(deleteTarget.id);
    } else if (deleteTarget.type === "user") {
      deleteUserMutation.mutate(deleteTarget.id);
    } else if (deleteTarget.type === "location") {
      deleteLocationMutation.mutate(deleteTarget.id);
    } else if (deleteTarget.type === "payroll period") {
      deletePayrollPeriodMutation.mutate(deleteTarget.id);
    }
    
    setDeleteDialogOpen(false);
    setDeleteTarget(null);
  };

  return (
    <>
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogTrigger asChild>
          <Button variant="outline" data-testid="button-admin-settings">
            <Settings className="h-4 w-4 mr-2" />
            Admin Settings
          </Button>
        </DialogTrigger>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Admin Settings</DialogTitle>
            <DialogDescription>
              Manage staff configurations, users, locations, and payroll periods.
            </DialogDescription>
          </DialogHeader>

          <Tabs defaultValue="staff" className="w-full">
            <TabsList className="grid w-full grid-cols-5">
              <TabsTrigger value="staff">Staff Settings</TabsTrigger>
              <TabsTrigger value="users">Users</TabsTrigger>
              <TabsTrigger value="locations">Locations</TabsTrigger>
              <TabsTrigger value="periods">Payroll Periods</TabsTrigger>
              <TabsTrigger value="system">System</TabsTrigger>
            </TabsList>

            <TabsContent value="staff" className="space-y-4">
              <form onSubmit={handleCreateStaff} className="space-y-4 p-4 border rounded-lg bg-muted/30">
                <h3 className="font-medium">Create New Staff Member</h3>
                
                <div className="space-y-2">
                  <Label htmlFor="new-staff-name">Name</Label>
                  <Input
                    id="new-staff-name"
                    value={newStaffName}
                    onChange={(e) => setNewStaffName(e.target.value)}
                    placeholder="Enter staff member name"
                    data-testid="input-new-staff-name"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="new-staff-default-location">Default Location</Label>
                  <Select value={newStaffDefaultLocation} onValueChange={setNewStaffDefaultLocation}>
                    <SelectTrigger id="new-staff-default-location" data-testid="select-new-staff-default-location">
                      <SelectValue placeholder="Select default location" />
                    </SelectTrigger>
                    <SelectContent>
                      {sortedLocationsList?.map((loc: any) => (
                        <SelectItem key={loc.id} value={loc.name}>
                          {loc.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="new-staff-pay-type">Pay Type</Label>
                    <Select value={newStaffPayType} onValueChange={setNewStaffPayType}>
                      <SelectTrigger id="new-staff-pay-type" data-testid="select-new-staff-pay-type">
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="hourly">Hourly</SelectItem>
                        <SelectItem value="salary">Biweekly Salary</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="new-staff-pay-rate">
                      {newStaffPayType === "hourly" ? "Hourly Rate" : newStaffPayType === "salary" ? "Biweekly Salary" : "Rate/Salary"}
                      {newStaffIsInsideSales && <span className="text-xs text-muted-foreground ml-1">(optional for inside sales)</span>}
                    </Label>
                    <Input
                      id="new-staff-pay-rate"
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      value={newStaffPayRate}
                      onChange={(e) => setNewStaffPayRate(e.target.value)}
                      data-testid="input-new-staff-pay-rate"
                      required={!newStaffIsInsideSales}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="new-staff-base-commission">Base Commission %</Label>
                    <Input
                      id="new-staff-base-commission"
                      type="number"
                      step="0.01"
                      placeholder="5"
                      value={newStaffBaseCommission}
                      onChange={(e) => setNewStaffBaseCommission(e.target.value)}
                      data-testid="input-new-staff-base-commission"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="new-staff-tier-commission">Tier Commission %</Label>
                    <Input
                      id="new-staff-tier-commission"
                      type="number"
                      step="0.01"
                      placeholder="10"
                      value={newStaffTierCommission}
                      onChange={(e) => setNewStaffTierCommission(e.target.value)}
                      data-testid="input-new-staff-tier-commission"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="new-staff-threshold">Sales Threshold ($)</Label>
                    <Input
                      id="new-staff-threshold"
                      type="number"
                      step="0.01"
                      placeholder="30000"
                      value={newStaffThreshold}
                      onChange={(e) => setNewStaffThreshold(e.target.value)}
                      data-testid="input-new-staff-threshold"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="new-staff-inside-commission">Inside Sale Commission ($)</Label>
                    <Input
                      id="new-staff-inside-commission"
                      type="number"
                      step="0.01"
                      placeholder="30"
                      value={newStaffInsideCommission}
                      onChange={(e) => setNewStaffInsideCommission(e.target.value)}
                      data-testid="input-new-staff-inside-commission"
                      required
                    />
                  </div>
                </div>

                <div className="flex items-center space-x-2 p-3 border rounded-md bg-muted/30">
                  <Checkbox
                    id="new-staff-is-inside-sales"
                    checked={newStaffIsInsideSales}
                    onCheckedChange={(checked) => setNewStaffIsInsideSales(checked as boolean)}
                    data-testid="checkbox-new-staff-inside-sales"
                  />
                  <Label htmlFor="new-staff-is-inside-sales" className="cursor-pointer">
                    Inside Sales Staff (uses only inside sales commission, no base/tier)
                  </Label>
                </div>

                <Button 
                  type="submit" 
                  className="w-full" 
                  data-testid="button-create-staff"
                  disabled={createStaffMutation.isPending}
                >
                  {createStaffMutation.isPending ? "Creating..." : "Create Staff Member"}
                </Button>
              </form>

              <div className="space-y-2">
                <h3 className="font-medium">Existing Staff Members</h3>
                {sortedStaffList && sortedStaffList.length > 0 ? (
                  <div className="space-y-2">
                    {sortedStaffList.map((staff) => (
                      <div
                        key={staff.id}
                        className="p-3 border rounded-lg bg-card"
                        data-testid={`staff-item-${staff.id}`}
                      >
                        {editStaffId === staff.id ? (
                          <div className="space-y-3">
                            <div className="space-y-2">
                              <Label>Name</Label>
                              <Input value={editStaffName} onChange={(e) => setEditStaffName(e.target.value)} data-testid={`input-edit-staff-name-${staff.id}`} />
                            </div>
                            <div className="space-y-2">
                              <Label>Default Location</Label>
                              <Select value={editStaffDefaultLocation} onValueChange={setEditStaffDefaultLocation}>
                                <SelectTrigger data-testid={`select-edit-staff-default-location-${staff.id}`}>
                                  <SelectValue placeholder="Select default location" />
                                </SelectTrigger>
                                <SelectContent>
                                  {sortedLocationsList?.map((loc: any) => (
                                    <SelectItem key={loc.id} value={loc.name}>
                                      {loc.name}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              <div className="space-y-2">
                                <Label>Pay Type</Label>
                                <Select value={editStaffPayType} onValueChange={setEditStaffPayType}>
                                  <SelectTrigger data-testid={`select-edit-staff-pay-type-${staff.id}`}>
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="hourly">Hourly</SelectItem>
                                    <SelectItem value="salary">Biweekly Salary</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                              <div className="space-y-2">
                                <Label>
                                  Pay Rate
                                  {editStaffIsInsideSales && <span className="text-xs text-muted-foreground ml-1">(optional for inside sales)</span>}
                                </Label>
                                <Input type="number" step="0.01" value={editStaffPayRate} onChange={(e) => setEditStaffPayRate(e.target.value)} data-testid={`input-edit-staff-pay-rate-${staff.id}`} />
                              </div>
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              <div className="space-y-2">
                                <Label>Base Commission %</Label>
                                <Input type="number" step="0.01" value={editStaffBaseCommission} onChange={(e) => setEditStaffBaseCommission(e.target.value)} data-testid={`input-edit-staff-base-commission-${staff.id}`} />
                              </div>
                              <div className="space-y-2">
                                <Label>Tier Commission %</Label>
                                <Input type="number" step="0.01" value={editStaffTierCommission} onChange={(e) => setEditStaffTierCommission(e.target.value)} data-testid={`input-edit-staff-tier-commission-${staff.id}`} />
                              </div>
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              <div className="space-y-2">
                                <Label>Threshold ($)</Label>
                                <Input type="number" step="0.01" value={editStaffThreshold} onChange={(e) => setEditStaffThreshold(e.target.value)} data-testid={`input-edit-staff-threshold-${staff.id}`} />
                              </div>
                              <div className="space-y-2">
                                <Label>Inside Sale Commission ($)</Label>
                                <Input type="number" step="0.01" value={editStaffInsideCommission} onChange={(e) => setEditStaffInsideCommission(e.target.value)} data-testid={`input-edit-staff-inside-commission-${staff.id}`} />
                              </div>
                            </div>
                            <div className="flex items-center space-x-2 p-3 border rounded-md bg-muted/30">
                              <Checkbox
                                id={`edit-staff-is-inside-sales-${staff.id}`}
                                checked={editStaffIsInsideSales}
                                onCheckedChange={(checked) => setEditStaffIsInsideSales(checked as boolean)}
                                data-testid={`checkbox-edit-staff-inside-sales-${staff.id}`}
                              />
                              <Label htmlFor={`edit-staff-is-inside-sales-${staff.id}`} className="cursor-pointer">
                                Inside Sales Staff (uses only inside sales commission, no base/tier)
                              </Label>
                            </div>
                            <div className="space-y-2 p-3 border rounded-md bg-primary/5">
                              <Label htmlFor={`edit-staff-effective-date-${staff.id}`}>
                                Effective Date <span className="text-destructive">*</span>
                              </Label>
                              <Input
                                id={`edit-staff-effective-date-${staff.id}`}
                                type="date"
                                value={editStaffEffectiveDate}
                                onChange={(e) => setEditStaffEffectiveDate(e.target.value)}
                                data-testid={`input-edit-staff-effective-date-${staff.id}`}
                                required
                              />
                              <p className="text-xs text-muted-foreground">
                                Payment settings changes (pay type, rate, commissions, thresholds) will take effect from this date forward. Historical payroll data will remain unchanged.
                              </p>
                            </div>
                            <div className="flex gap-2">
                              <Button size="sm" onClick={() => handleSaveStaff(staff.id)} data-testid={`button-save-staff-${staff.id}`}>Save</Button>
                              <Button size="sm" variant="outline" onClick={() => setEditStaffId(null)} data-testid={`button-cancel-staff-${staff.id}`}>Cancel</Button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex justify-between items-start">
                            <div>
                              <p className="font-medium" data-testid={`text-staff-name-${staff.id}`}>
                                {staff.name}
                                {staff.isInsideSales && (
                                  <span className="ml-2 text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full">Inside Sales</span>
                                )}
                              </p>
                              <p className="text-sm text-muted-foreground">
                                {staff.defaultLocation || "No default location"} • {staff.payType === "hourly" ? `$${staff.payRate}/hr` : `$${staff.payRate}/biweekly`}
                              </p>
                              <p className="text-xs text-muted-foreground mt-1">
                                {staff.isInsideSales 
                                  ? `Commission: Inside Sales only ($${staff.insideSaleCommission}/sale)`
                                  : `Commission: ${staff.baseCommission}% base, ${staff.tierCommission}% tier (threshold: ${Number(staff.threshold).toLocaleString()})`
                                }
                              </p>
                            </div>
                            <div className="flex gap-1">
                              <Button 
                                size="icon" 
                                variant="ghost" 
                                onClick={() => {
                                  setSelectedStaffForHistory(staff.id);
                                  setSettingsHistoryDialogOpen(true);
                                }} 
                                data-testid={`button-view-history-${staff.id}`}
                                title="View Settings History"
                              >
                                <History className="h-4 w-4" />
                              </Button>
                              <Button size="icon" variant="ghost" onClick={() => handleEditStaff(staff)} data-testid={`button-edit-staff-${staff.id}`}>
                                <Pencil className="h-4 w-4" />
                              </Button>
                              <Button size="icon" variant="ghost" onClick={() => handleDelete("staff", staff.id, staff.name)} data-testid={`button-delete-staff-${staff.id}`}>
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">No staff members yet. Create one above.</p>
                )}
              </div>
            </TabsContent>

            <TabsContent value="users" className="space-y-4">
              <form onSubmit={handleCreateUser} className="space-y-4 p-4 border rounded-lg bg-muted/30">
                <h3 className="font-medium">Create New User</h3>
                
                <div className="space-y-2">
                  <Label htmlFor="new-username">Username</Label>
                  <Input
                    id="new-username"
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value)}
                    placeholder="Enter username"
                    data-testid="input-new-username"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="new-password">Password</Label>
                  <div className="relative">
                    <Input
                      id="new-password"
                      type={showNewPassword ? "text" : "password"}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Enter password (min 6 characters)"
                      data-testid="input-new-password"
                      className="pr-10"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                      data-testid="button-toggle-new-password"
                      aria-label={showNewPassword ? "Hide password" : "Show password"}
                    >
                      {showNewPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="new-user-staff">Link to Staff Member (Optional)</Label>
                  <Select value={newStaffId} onValueChange={setNewStaffId}>
                    <SelectTrigger id="new-user-staff" data-testid="select-new-user-staff">
                      <SelectValue placeholder="Select staff member (optional)" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      {sortedStaffList?.map((staff: any) => (
                        <SelectItem key={staff.id} value={staff.id}>
                          {staff.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="new-user-admin"
                    checked={newIsAdmin}
                    onCheckedChange={(checked) => {
                      setNewIsAdmin(checked as boolean);
                      if (checked) {
                        setNewIsManager(false);
                        setNewStaffAssignments([]);
                      }
                    }}
                    data-testid="checkbox-new-user-admin"
                  />
                  <Label htmlFor="new-user-admin" className="text-sm font-medium">
                    Admin User
                  </Label>
                </div>

                {!newIsAdmin && (
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="new-user-manager"
                      checked={newIsManager}
                      onCheckedChange={(checked) => {
                        setNewIsManager(checked as boolean);
                        if (!checked) {
                          setNewStaffAssignments([]);
                        }
                      }}
                      data-testid="checkbox-manager"
                    />
                    <Label htmlFor="new-user-manager" className="text-sm font-medium">
                      Manager
                    </Label>
                  </div>
                )}

                {newIsManager && !newIsAdmin && (
                  <div className="space-y-2">
                    <Label>Assign Staff Members</Label>
                    <div className="border rounded-lg p-3 space-y-2 max-h-48 overflow-y-auto">
                      {sortedStaffList && sortedStaffList.length > 0 ? (
                        sortedStaffList.map((staff: any) => (
                          <div key={staff.id} className="flex items-center space-x-2">
                            <Checkbox
                              id={`manager-staff-${staff.id}`}
                              checked={newStaffAssignments.includes(staff.id)}
                              onCheckedChange={(checked) => {
                                if (checked) {
                                  setNewStaffAssignments([...newStaffAssignments, staff.id]);
                                } else {
                                  setNewStaffAssignments(newStaffAssignments.filter(id => id !== staff.id));
                                }
                              }}
                              data-testid={`checkbox-manager-staff-${staff.id}`}
                            />
                            <Label htmlFor={`manager-staff-${staff.id}`} className="text-sm cursor-pointer">
                              {staff.name}
                            </Label>
                          </div>
                        ))
                      ) : (
                        <p className="text-sm text-muted-foreground">No staff members available</p>
                      )}
                    </div>
                  </div>
                )}

                <Button 
                  type="submit" 
                  className="w-full" 
                  data-testid="button-create-user"
                  disabled={createUserMutation.isPending}
                >
                  {createUserMutation.isPending ? "Creating..." : "Create User"}
                </Button>
              </form>

              <div className="space-y-2">
                <h3 className="font-medium">Existing Users</h3>
                {sortedUsersList && sortedUsersList.length > 0 ? (
                  <div className="space-y-2">
                    {sortedUsersList.map((user: any) => (
                      <div 
                        key={user.id} 
                        className="p-3 border rounded-lg bg-card"
                        data-testid={`user-item-${user.id}`}
                      >
                        {editUserId === user.id ? (
                          <div className="space-y-3">
                            <div className="space-y-2">
                              <Label>Username</Label>
                              <Input value={editUsername} onChange={(e) => setEditUsername(e.target.value)} data-testid={`input-edit-username-${user.id}`} />
                            </div>
                            <div className="space-y-2">
                              <Label>Link to Staff Member</Label>
                              <Select value={editUserStaffId} onValueChange={setEditUserStaffId}>
                                <SelectTrigger data-testid={`select-edit-user-staff-${user.id}`}>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="none">None</SelectItem>
                                  {sortedStaffList?.map((staff: any) => (
                                    <SelectItem key={staff.id} value={staff.id}>
                                      {staff.name}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                            <div className="flex items-center space-x-2">
                              <Checkbox
                                id={`edit-user-admin-${user.id}`}
                                checked={editUserIsAdmin}
                                onCheckedChange={(checked) => setEditUserIsAdmin(checked as boolean)}
                                data-testid={`checkbox-edit-user-admin-${user.id}`}
                              />
                              <Label htmlFor={`edit-user-admin-${user.id}`} className="text-sm font-medium">
                                Admin User
                              </Label>
                            </div>
                            <div className="flex gap-2">
                              <Button size="sm" onClick={() => handleSaveUser(user.id)} data-testid={`button-save-user-${user.id}`}>Save</Button>
                              <Button size="sm" variant="outline" onClick={() => setEditUserId(null)} data-testid={`button-cancel-user-${user.id}`}>Cancel</Button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex justify-between items-start">
                            <div>
                              <p className="font-medium" data-testid={`text-user-name-${user.id}`}>
                                {user.username}
                                {user.isAdmin && (
                                  <span className="ml-2 text-xs bg-primary/10 text-primary px-2 py-1 rounded" data-testid={`badge-admin-${user.id}`}>
                                    Admin
                                  </span>
                                )}
                              </p>
                              {user.staffId && (
                                <p className="text-sm text-muted-foreground">
                                  Linked to: {sortedStaffList?.find((s: any) => s.id === user.staffId)?.name || user.staffId}
                                </p>
                              )}
                            </div>
                            <div className="flex gap-1">
                              <Button size="icon" variant="ghost" onClick={() => handleEditUser(user)} data-testid={`button-edit-user-${user.id}`}>
                                <Pencil className="h-4 w-4" />
                              </Button>
                              <Button 
                                size="icon" 
                                variant="ghost" 
                                onClick={() => handleResetPassword(user.id)} 
                                data-testid={`button-reset-password-${user.id}`}
                                disabled={resetPasswordMutation.isPending}
                              >
                                <KeyRound className="h-4 w-4" />
                              </Button>
                              <Button size="icon" variant="ghost" onClick={() => handleDelete("user", user.id, user.username)} data-testid={`button-delete-user-${user.id}`}>
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">No users yet. Create one above.</p>
                )}
              </div>
            </TabsContent>

            <TabsContent value="locations" className="space-y-4">
              <form onSubmit={handleCreateLocation} className="space-y-2 p-4 border rounded-lg bg-muted/30">
                <h3 className="font-medium">Add New Location</h3>
                <Label htmlFor="new-location">Location Name</Label>
                <div className="flex gap-2">
                  <Input
                    id="new-location"
                    placeholder="Location name"
                    value={newLocationName}
                    onChange={(e) => setNewLocationName(e.target.value)}
                    data-testid="input-new-location"
                  />
                  <Button type="submit" data-testid="button-add-location" disabled={createLocationMutation.isPending}>
                    {createLocationMutation.isPending ? "Adding..." : "Add"}
                  </Button>
                </div>
              </form>

              <div className="space-y-2">
                <h3 className="font-medium">Existing Locations</h3>
                {sortedLocationsList && sortedLocationsList.length > 0 ? (
                  <div className="space-y-2">
                    {sortedLocationsList.map((location: any) => (
                      <div
                        key={location.id}
                        className="p-3 border rounded-lg bg-card"
                        data-testid={`location-item-${location.id}`}
                      >
                        {editLocationId === location.id ? (
                          <div className="space-y-3">
                            <div className="space-y-2">
                              <Label>Location Name</Label>
                              <Input value={editLocationName} onChange={(e) => setEditLocationName(e.target.value)} data-testid={`input-edit-location-${location.id}`} />
                            </div>
                            <div className="flex gap-2">
                              <Button size="sm" onClick={() => handleSaveLocation(location.id)} data-testid={`button-save-location-${location.id}`}>Save</Button>
                              <Button size="sm" variant="outline" onClick={() => setEditLocationId(null)} data-testid={`button-cancel-location-${location.id}`}>Cancel</Button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex justify-between items-center">
                            <p className="font-medium" data-testid={`text-location-name-${location.id}`}>{location.name}</p>
                            <div className="flex gap-1">
                              <Button size="icon" variant="ghost" onClick={() => handleEditLocation(location)} data-testid={`button-edit-location-${location.id}`}>
                                <Pencil className="h-4 w-4" />
                              </Button>
                              <Button size="icon" variant="ghost" onClick={() => handleDelete("location", location.id, location.name)} data-testid={`button-delete-location-${location.id}`}>
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">No locations yet. Create one above.</p>
                )}
              </div>
            </TabsContent>

            <TabsContent value="periods" className="space-y-4">
              <form onSubmit={handleCreatePayrollPeriod} className="space-y-4 p-4 border rounded-lg bg-muted/30">
                <h3 className="font-medium">Create New Payroll Period</h3>
                
                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="period-start-date">Start Date (Saturday)</Label>
                    <Input
                      id="period-start-date"
                      type="date"
                      value={newPeriodStartDate}
                      onChange={(e) => setNewPeriodStartDate(e.target.value)}
                      data-testid="input-period-start-date"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="period-end-date">End Date (Friday, +13 days)</Label>
                    <Input
                      id="period-end-date"
                      type="date"
                      value={newPeriodEndDate}
                      onChange={(e) => setNewPeriodEndDate(e.target.value)}
                      data-testid="input-period-end-date"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="period-pay-date">Pay Date (Friday, +7 days)</Label>
                    <Input
                      id="period-pay-date"
                      type="date"
                      value={newPeriodPayDate}
                      onChange={(e) => setNewPeriodPayDate(e.target.value)}
                      data-testid="input-period-pay-date"
                      required
                    />
                  </div>
                </div>

                <Button 
                  type="submit" 
                  className="w-full" 
                  data-testid="button-create-period"
                  disabled={createPayrollPeriodMutation.isPending}
                >
                  {createPayrollPeriodMutation.isPending ? "Creating..." : "Create Payroll Period"}
                </Button>
              </form>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="font-medium">Existing Payroll Periods</h3>
                  <div className="flex items-center gap-2">
                    <Label htmlFor="show-archived" className="text-sm cursor-pointer">
                      Show Archived
                    </Label>
                    <Switch
                      id="show-archived"
                      checked={showArchivedPeriods}
                      onCheckedChange={setShowArchivedPeriods}
                      data-testid="switch-show-archived"
                    />
                  </div>
                </div>
                {payrollPeriodsList && payrollPeriodsList.length > 0 ? (
                  <div className="space-y-2">
                    {payrollPeriodsList.map((period: any) => {
                      // Parse dates as UTC to avoid timezone shifting
                      const periodLabel = `${format(parseISO(period.startDate), 'MM/dd/yyyy')} - ${format(parseISO(period.endDate), 'MM/dd/yyyy')}`;
                      const payDateFormatted = format(parseISO(period.payDate), 'MM/dd/yyyy');
                      const isArchived = period.isArchived;
                      
                      return (
                        <div
                          key={period.id}
                          className={`p-3 border rounded-lg ${isArchived ? 'bg-muted/50 opacity-75' : 'bg-card'}`}
                          data-testid={`period-item-${period.id}`}
                        >
                          <div className="flex justify-between items-start">
                            <div>
                              <div className="flex items-center gap-2">
                                <p className="font-medium" data-testid={`text-period-range-${period.id}`}>
                                  {periodLabel}
                                </p>
                                {isArchived && (
                                  <span className="text-xs px-2 py-1 rounded-full bg-muted text-muted-foreground">
                                    Archived
                                  </span>
                                )}
                              </div>
                              <p className="text-sm text-muted-foreground">
                                Pay Date: {payDateFormatted}
                              </p>
                            </div>
                            <div className="flex gap-1">
                              {isArchived ? (
                                <Button 
                                  size="icon" 
                                  variant="ghost" 
                                  onClick={() => handleUnarchivePeriod(period.id)} 
                                  data-testid={`button-unarchive-period-${period.id}`}
                                  title="Restore period"
                                >
                                  <ArchiveRestore className="h-4 w-4" />
                                </Button>
                              ) : (
                                <Button 
                                  size="icon" 
                                  variant="ghost" 
                                  onClick={() => handleArchivePeriod(period.id)} 
                                  data-testid={`button-archive-period-${period.id}`}
                                  title="Archive period"
                                >
                                  <Archive className="h-4 w-4" />
                                </Button>
                              )}
                              <Button 
                                size="icon" 
                                variant="ghost" 
                                onClick={() => handleDelete("payroll period", period.id, periodLabel)} 
                                data-testid={`button-delete-period-${period.id}`}
                                title="Delete period"
                              >
                                <Trash2 className="h-4 w-4 text-destructive" />
                              </Button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    {showArchivedPeriods ? "No payroll periods (including archived)." : "No active payroll periods. Create one above or enable 'Show Archived' to see archived periods."}
                  </p>
                )}
              </div>
            </TabsContent>

            <TabsContent value="system" className="space-y-4">
              <div className="space-y-4 p-4 border rounded-lg bg-muted/30">
                <div className="space-y-3">
                  <h3 className="font-medium">Commission Recalculation</h3>
                  <p className="text-sm text-muted-foreground">
                    Recalculate all monthly commission summaries using the current commission calculation logic. 
                    This will update all stored monthly summaries for all staff members based on their sales data.
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Use this after fixing commission calculation bugs to update historical data.
                  </p>
                  <Button
                    onClick={async () => {
                      try {
                        const response = await apiRequest('POST', '/api/monthly-summaries/recalculate');
                        const data = await response.json();
                        queryClient.invalidateQueries({ queryKey: ['/api/monthly-summaries'] });
                        toast({
                          title: "Recalculation Complete",
                          description: data?.message || "All monthly summaries have been recalculated successfully",
                        });
                      } catch (error: any) {
                        toast({
                          variant: "destructive",
                          title: "Recalculation Failed",
                          description: error?.message || "Failed to recalculate monthly summaries. Please try again.",
                        });
                      }
                    }}
                    data-testid="button-recalculate-commissions"
                  >
                    Recalculate All Monthly Summaries
                  </Button>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete {deleteTarget?.type} "{deleteTarget?.name}". This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} data-testid="button-confirm-delete">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={resetPasswordDialogOpen} onOpenChange={setResetPasswordDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Password Reset Successful</AlertDialogTitle>
            <AlertDialogDescription>
              A new temporary password has been generated for user "{resetPasswordData?.username}". 
              Copy this password and share it with the user. They can change it after logging in.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="my-4 p-4 bg-muted rounded-lg">
            <Label className="text-sm text-muted-foreground">Temporary Password</Label>
            <div className="flex items-center gap-2 mt-2">
              <code className="flex-1 text-lg font-mono bg-background px-3 py-2 rounded border" data-testid="text-reset-password">
                {resetPasswordData?.password}
              </code>
              <Button 
                size="icon" 
                variant="outline" 
                onClick={handleCopyPassword}
                data-testid="button-copy-password"
              >
                {passwordCopied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              </Button>
            </div>
          </div>
          <AlertDialogFooter>
            <AlertDialogAction onClick={() => setResetPasswordDialogOpen(false)} data-testid="button-close-reset-password">
              Close
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <PasswordConfirmDialog
        open={passwordConfirmOpen}
        onOpenChange={setPasswordConfirmOpen}
        onConfirm={handlePasswordConfirm}
        title="Archive Payroll Period"
        description="This will archive the payroll period, hiding it from normal views while preserving all data. Enter your password to confirm."
      />

      <Dialog open={settingsHistoryDialogOpen} onOpenChange={setSettingsHistoryDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Payment Settings History</DialogTitle>
            <DialogDescription>
              View all historical changes to payment settings for {sortedStaffList?.find(s => s.id === selectedStaffForHistory)?.name}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            {staffSettingsHistory && staffSettingsHistory.length > 0 ? (
              staffSettingsHistory.map((record: any, index: number) => (
                <div key={record.id} className="p-4 border rounded-lg bg-card space-y-2">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-medium text-sm">
                        Effective Date: {format(parseISO(record.effectiveDate), 'MMM dd, yyyy')}
                        {index === 0 && <span className="ml-2 text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full">Current</span>}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Changed by {record.createdBy} on {format(parseISO(record.createdAt), 'MMM dd, yyyy h:mm a')}
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <span className="text-muted-foreground">Pay Type:</span>{' '}
                      <span className="font-medium">{record.payType === 'hourly' ? 'Hourly' : 'Biweekly Salary'}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Pay Rate:</span>{' '}
                      <span className="font-medium">${Number(record.payRate).toFixed(2)}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Base Commission:</span>{' '}
                      <span className="font-medium">{Number(record.baseCommission).toFixed(2)}%</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Tier Commission:</span>{' '}
                      <span className="font-medium">{Number(record.tierCommission).toFixed(2)}%</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Threshold:</span>{' '}
                      <span className="font-medium">${Number(record.threshold).toLocaleString()}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Inside Sale Commission:</span>{' '}
                      <span className="font-medium">${Number(record.insideSaleCommission).toFixed(2)}</span>
                    </div>
                    <div className="col-span-2">
                      <span className="text-muted-foreground">Inside Sales Staff:</span>{' '}
                      <span className="font-medium">{record.isInsideSales ? 'Yes' : 'No'}</span>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-muted-foreground text-center py-8">
                No settings history available for this staff member.
              </p>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
