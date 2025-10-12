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

  // Fetch staff list for user creation
  const { data: staffList } = useQuery<any[]>({
    queryKey: ["/api/staff"],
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
              <form onSubmit={handleSaveStaffSettings} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="staff-member">Staff Member</Label>
                  <Select>
                    <SelectTrigger id="staff-member" data-testid="select-staff-settings">
                      <SelectValue placeholder="Select staff member" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="staff1">John Smith</SelectItem>
                      <SelectItem value="staff2">Sarah Johnson</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="default-location">Default Location</Label>
                  <Select>
                    <SelectTrigger id="default-location" data-testid="select-default-location">
                      <SelectValue placeholder="Select default location" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="naperville">Naperville, IL</SelectItem>
                      <SelectItem value="oakbrook">OakBrook, IL</SelectItem>
                      <SelectItem value="mokena">Mokena, IL</SelectItem>
                      <SelectItem value="arlington">Arlington Heights, IL</SelectItem>
                      <SelectItem value="springville">Springville, UT</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="pay-type">Pay Type</Label>
                    <Select>
                      <SelectTrigger id="pay-type" data-testid="select-pay-type-setting">
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="hourly">Hourly</SelectItem>
                        <SelectItem value="salary">Biweekly Salary</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="pay-rate">Rate/Salary</Label>
                    <Input
                      id="pay-rate"
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      data-testid="input-pay-rate"
                    />
                  </div>
                </div>

                <div className="space-y-4 p-4 border rounded-lg bg-muted/30">
                  <h3 className="font-medium text-sm">Commission Settings</h3>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="base-commission">Base Commission %</Label>
                      <Input
                        id="base-commission"
                        type="number"
                        placeholder="5"
                        data-testid="input-base-commission"
                      />
                      <p className="text-xs text-muted-foreground">
                        Initial commission rate
                      </p>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="tier-commission">Tier Commission %</Label>
                      <Input
                        id="tier-commission"
                        type="number"
                        placeholder="10"
                        data-testid="input-tier-commission"
                      />
                      <p className="text-xs text-muted-foreground">
                        Rate after threshold
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="threshold">Sales Threshold ($)</Label>
                    <Select defaultValue="30000">
                      <SelectTrigger id="threshold" data-testid="select-threshold">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="20000">$20,000</SelectItem>
                        <SelectItem value="30000">$30,000</SelectItem>
                        <SelectItem value="40000">$40,000</SelectItem>
                        <SelectItem value="50000">$50,000</SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">
                      Monthly sales needed to unlock tier commission rate
                    </p>
                  </div>
                </div>

                <Button type="submit" className="w-full" data-testid="button-save-settings">
                  Save Settings
                </Button>
              </form>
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
