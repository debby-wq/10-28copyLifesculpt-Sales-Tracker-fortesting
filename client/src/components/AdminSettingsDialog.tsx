import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Settings } from "lucide-react";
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
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

export function AdminSettingsDialog() {
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const queryClient = useQueryClient();

  // New user form state
  const [newUsername, setNewUsername] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newStaffId, setNewStaffId] = useState("");
  const [newIsAdmin, setNewIsAdmin] = useState(false);

  // New staff form state
  const [newStaffName, setNewStaffName] = useState("");
  const [newStaffPayType, setNewStaffPayType] = useState("");
  const [newStaffPayRate, setNewStaffPayRate] = useState("");
  const [newStaffBaseCommission, setNewStaffBaseCommission] = useState("5");
  const [newStaffTierCommission, setNewStaffTierCommission] = useState("10");
  const [newStaffThreshold, setNewStaffThreshold] = useState("30000");
  const [newStaffInsideCommission, setNewStaffInsideCommission] = useState("30");

  // Fetch staff list for user creation
  const { data: staffList } = useQuery<any[]>({
    queryKey: ["/api/staff"],
  });

  const { data: usersList } = useQuery<any[]>({
    queryKey: ["/api/users"],
  });

  // Create staff mutation
  const createStaffMutation = useMutation({
    mutationFn: async (staffData: {
      name: string;
      payType: string;
      payRate: string;
      baseCommission: string;
      tierCommission: string;
      threshold: string;
      insideSaleCommission: string;
    }) => {
      const res = await apiRequest("POST", "/api/staff", staffData);
      const data = await res.json();
      return data;
    },
    onSuccess: (data) => {
      console.log("Staff creation success:", data);
      
      // Reset form first
      setNewStaffName("");
      setNewStaffPayType("");
      setNewStaffPayRate("");
      setNewStaffBaseCommission("5");
      setNewStaffTierCommission("10");
      setNewStaffThreshold("30000");
      setNewStaffInsideCommission("30");
      
      // Then invalidate to refresh the list
      queryClient.invalidateQueries({ queryKey: ["/api/staff"] });
      
      // Show toast after a small delay to ensure it renders
      setTimeout(() => {
        toast({
          title: "Staff Member Created",
          description: "New staff member has been created successfully.",
        });
      }, 100);
    },
    onError: (error: any) => {
      console.error("Staff creation error:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to create staff member",
        variant: "destructive",
      });
    },
  });

  // Create user mutation
  const createUserMutation = useMutation({
    mutationFn: async (userData: { username: string; password: string; staffId?: string; isAdmin: boolean }) => {
      const res = await apiRequest("POST", "/api/users", userData);
      return await res.json();
    },
    onSuccess: () => {
      toast({
        title: "User Created",
        description: "New user has been created successfully.",
      });
      // Invalidate users list to refresh
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      // Reset form
      setNewUsername("");
      setNewPassword("");
      setNewStaffId("");
      setNewIsAdmin(false);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create user",
        variant: "destructive",
      });
    },
  });

  const handleCreateStaff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStaffName || !newStaffPayType || !newStaffPayRate) {
      toast({
        title: "Validation Error",
        description: "Name, pay type, and pay rate are required",
        variant: "destructive",
      });
      return;
    }
    createStaffMutation.mutate({
      name: newStaffName,
      payType: newStaffPayType,
      payRate: newStaffPayRate,
      baseCommission: newStaffBaseCommission,
      tierCommission: newStaffTierCommission,
      threshold: newStaffThreshold,
      insideSaleCommission: newStaffInsideCommission,
    });
  };

  const handleSaveStaffSettings = (e: React.FormEvent) => {
    e.preventDefault();
    console.log("Staff settings saved");
    toast({
      title: "Settings Saved",
      description: "Staff settings updated successfully.",
    });
  };

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUsername || !newPassword) {
      toast({
        title: "Validation Error",
        description: "Username and password are required",
        variant: "destructive",
      });
      return;
    }
    createUserMutation.mutate({
      username: newUsername,
      password: newPassword,
      staffId: newStaffId && newStaffId !== "none" ? newStaffId : undefined,
      isAdmin: newIsAdmin,
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" data-testid="button-admin-settings">
          <Settings className="h-4 w-4 mr-2" />
          Admin Settings
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Admin Settings</DialogTitle>
          <DialogDescription>
            Manage staff configurations, pay rates, and commission structures.
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="staff" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="staff">Staff Settings</TabsTrigger>
              <TabsTrigger value="users">Users</TabsTrigger>
              <TabsTrigger value="locations">Locations</TabsTrigger>
            </TabsList>
            
            <TabsContent value="staff" className="space-y-4">
              <form onSubmit={handleCreateStaff} className="space-y-4">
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
                    </Label>
                    <Input
                      id="new-staff-pay-rate"
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      value={newStaffPayRate}
                      onChange={(e) => setNewStaffPayRate(e.target.value)}
                      data-testid="input-new-staff-pay-rate"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-4 p-4 border rounded-lg bg-muted/30">
                  <h3 className="font-medium text-sm">Commission Settings</h3>
                  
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
                      <p className="text-xs text-muted-foreground">
                        Initial commission rate
                      </p>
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
                      <p className="text-xs text-muted-foreground">
                        Rate after threshold
                      </p>
                    </div>
                  </div>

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
                    <p className="text-xs text-muted-foreground">
                      Monthly sales needed to unlock tier commission rate
                    </p>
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
                    <p className="text-xs text-muted-foreground">
                      Default commission per inside sale entry
                    </p>
                  </div>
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

              <div className="mt-6 space-y-2">
                <h3 className="font-medium">Existing Staff Members</h3>
                {staffList && staffList.length > 0 ? (
                  <div className="space-y-2">
                    {staffList.map((staff) => (
                      <div
                        key={staff.id}
                        className="p-3 border rounded-lg bg-muted/30"
                        data-testid={`staff-item-${staff.id}`}
                      >
                        <div className="flex justify-between items-start">
                          <div>
                            <p className="font-medium" data-testid={`text-staff-name-${staff.id}`}>{staff.name}</p>
                            <p className="text-sm text-muted-foreground">
                              {staff.payType === "hourly" ? `$${staff.payRate}/hr` : `$${staff.payRate}/biweekly`}
                            </p>
                            <p className="text-xs text-muted-foreground mt-1">
                              Commission: {staff.baseCommission}% base, {staff.tierCommission}% tier (threshold: ${Number(staff.threshold).toLocaleString()})
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">No staff members yet. Create one above.</p>
                )}
              </div>
            </TabsContent>

            <TabsContent value="users" className="space-y-4">
              <form onSubmit={handleCreateUser} className="space-y-4">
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
                  <Input
                    id="new-password"
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter password (min 6 characters)"
                    data-testid="input-new-password"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="new-user-staff">Link to Staff Member (Optional)</Label>
                  <Select value={newStaffId} onValueChange={setNewStaffId}>
                    <SelectTrigger id="new-user-staff" data-testid="select-new-user-staff">
                      <SelectValue placeholder="Select staff member (optional)" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      {staffList?.map((staff: any) => (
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
                    onCheckedChange={(checked) => setNewIsAdmin(checked as boolean)}
                    data-testid="checkbox-new-user-admin"
                  />
                  <Label
                    htmlFor="new-user-admin"
                    className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                  >
                    Admin User
                  </Label>
                </div>

                <Button 
                  type="submit" 
                  className="w-full" 
                  data-testid="button-create-user"
                  disabled={createUserMutation.isPending}
                >
                  {createUserMutation.isPending ? "Creating..." : "Create User"}
                </Button>
              </form>

              {/* Existing Users List */}
              <div className="mt-6 space-y-2">
                <h3 className="font-medium">Existing Users</h3>
                {usersList && usersList.length > 0 ? (
                  <div className="space-y-2">
                    {usersList.map((user: any) => (
                      <div 
                        key={user.id} 
                        className="p-3 border rounded-md"
                        data-testid={`user-item-${user.id}`}
                      >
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
                                Linked to: {staffList?.find((s: any) => s.id === user.staffId)?.name || user.staffId}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">No users yet. Create one above.</p>
                )}
              </div>
            </TabsContent>

            <TabsContent value="locations" className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="new-location">Add Location</Label>
                <div className="flex gap-2">
                  <Input
                    id="new-location"
                    placeholder="Location name"
                    data-testid="input-new-location"
                  />
                  <Button type="button" data-testid="button-add-location">Add</Button>
                </div>
              </div>
              <div className="text-sm text-muted-foreground">
                Current locations: Downtown, Uptown, Westside
              </div>
            </TabsContent>
          </Tabs>
      </DialogContent>
    </Dialog>
  );
}
