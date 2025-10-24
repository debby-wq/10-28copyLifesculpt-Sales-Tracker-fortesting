import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Pencil, Trash2, Plus } from "lucide-react";
import { insertCampaignSchema, type Campaign, type Location, type Staff, type InsertCampaign } from "@shared/schema";
import { z } from "zod";

// Extend schema to handle form input types (string inputs for numbers)
const campaignFormSchema = insertCampaignSchema.extend({
  budget: z.string().default("0"),
  spent: z.string().default("0"),
  leads: z.coerce.number().int().min(0).default(0),
  appointmentGoal: z.coerce.number().int().min(0).default(0),
  appointmentsPerWeek: z.coerce.number().int().min(0).default(0),
  newConsultsBooked: z.coerce.number().int().min(0).default(0),
  closingRate: z.string().default("0"),
  appointmentsFromGoalBooked: z.coerce.number().int().min(0).default(0),
});

type CampaignFormValues = z.infer<typeof campaignFormSchema>;

export default function Campaigns() {
  const { toast } = useToast();
  const [selectedLocation, setSelectedLocation] = useState<string>("all");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState<Campaign | null>(null);

  const form = useForm<CampaignFormValues>({
    resolver: zodResolver(campaignFormSchema),
    defaultValues: {
      name: "",
      location: "",
      staffIds: [],
      budget: "0",
      spent: "0",
      leads: 0,
      appointmentGoal: 0,
      appointmentsPerWeek: 0,
      newConsultsBooked: 0,
      closingRate: "0",
      appointmentsFromGoalBooked: 0,
    },
  });

  // Fetch locations
  const { data: locations } = useQuery<Location[]>({
    queryKey: ['/api/locations'],
  });

  // Fetch all staff
  const { data: allStaff } = useQuery<Staff[]>({
    queryKey: ['/api/staff'],
  });

  // Fetch campaigns
  const { data: campaigns, isLoading } = useQuery<Campaign[]>({
    queryKey: ['/api/campaigns', selectedLocation],
    queryFn: () => fetch(`/api/campaigns${selectedLocation && selectedLocation !== 'all' ? `?location=${encodeURIComponent(selectedLocation)}` : ''}`).then(res => res.json()),
  });

  // Create campaign mutation
  const createMutation = useMutation({
    mutationFn: async (data: CampaignFormValues) => {
      const res = await apiRequest('POST', '/api/campaigns', data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/campaigns'] });
      toast({ title: "Campaign created successfully" });
      setIsAddDialogOpen(false);
      form.reset();
    },
    onError: (error: Error) => {
      toast({ title: "Error creating campaign", description: error.message, variant: "destructive" });
    },
  });

  // Update campaign mutation
  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: CampaignFormValues }) => {
      const res = await apiRequest('PATCH', `/api/campaigns/${id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/campaigns'] });
      toast({ title: "Campaign updated successfully" });
      setEditingCampaign(null);
      form.reset();
    },
    onError: (error: Error) => {
      toast({ title: "Error updating campaign", description: error.message, variant: "destructive" });
    },
  });

  // Delete campaign mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest('DELETE', `/api/campaigns/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/campaigns'] });
      toast({ title: "Campaign deleted successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Error deleting campaign", description: error.message, variant: "destructive" });
    },
  });

  const handleSubmit = (values: CampaignFormValues) => {
    if (editingCampaign) {
      updateMutation.mutate({ id: editingCampaign.id, data: values });
    } else {
      createMutation.mutate(values);
    }
  };

  const handleEdit = (campaign: Campaign) => {
    setEditingCampaign(campaign);
    form.reset({
      name: campaign.name,
      location: campaign.location,
      staffIds: (campaign.staffIds as string[]) || [],
      budget: campaign.budget,
      spent: campaign.spent,
      leads: campaign.leads,
      appointmentGoal: campaign.appointmentGoal,
      appointmentsPerWeek: campaign.appointmentsPerWeek,
      newConsultsBooked: campaign.newConsultsBooked,
      closingRate: campaign.closingRate,
      appointmentsFromGoalBooked: campaign.appointmentsFromGoalBooked,
    });
  };

  const handleDelete = (id: string) => {
    if (confirm("Are you sure you want to delete this campaign?")) {
      deleteMutation.mutate(id);
    }
  };

  const handleDialogClose = (open: boolean) => {
    if (!open) {
      setIsAddDialogOpen(false);
      setEditingCampaign(null);
      form.reset();
    }
  };

  const getStaffNames = (staffIds: string[]) => {
    if (!allStaff) return "";
    return staffIds
      .map(id => allStaff.find(s => s.id === id)?.name || "")
      .filter(Boolean)
      .join(", ");
  };

  const calculateCPL = (spent: string, leads: number) => {
    const spentNum = parseFloat(spent) || 0;
    if (leads === 0) return "$0.00";
    return `$${(spentNum / leads).toFixed(2)}`;
  };

  const calculateCostPerBookedAppt = (spent: string, appts: number) => {
    const spentNum = parseFloat(spent) || 0;
    if (appts === 0) return "$0.00";
    return `$${(spentNum / appts).toFixed(2)}`;
  };

  const calculateGoalPercentage = (booked: number, goal: number) => {
    if (goal === 0) return "0%";
    return `${((booked / goal) * 100).toFixed(1)}%`;
  };

  const sortedStaff = allStaff?.slice().sort((a, b) => a.name.localeCompare(b.name)) || [];
  const sortedLocations = locations?.slice().sort((a, b) => a.name.localeCompare(b.name)) || [];

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold" data-testid="text-campaigns-title">Campaigns</h1>
        <Button onClick={() => setIsAddDialogOpen(true)} data-testid="button-add-campaign">
          <Plus className="h-4 w-4" />
          Add Campaign
        </Button>
      </div>

      <div className="flex gap-4">
        <div className="w-64">
          <Label htmlFor="location-filter">Filter by Location</Label>
          <Select value={selectedLocation} onValueChange={setSelectedLocation}>
            <SelectTrigger id="location-filter" data-testid="select-location-filter">
              <SelectValue placeholder="All Locations" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all" data-testid="select-item-all-locations">All Locations</SelectItem>
              {sortedLocations.map((loc) => (
                <SelectItem key={loc.id} value={loc.name} data-testid={`select-item-location-${loc.name}`}>
                  {loc.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-8">Loading campaigns...</div>
      ) : (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Staff</TableHead>
                <TableHead className="text-right">Budget</TableHead>
                <TableHead className="text-right">Spent</TableHead>
                <TableHead className="text-right">Leads</TableHead>
                <TableHead className="text-right">CPL</TableHead>
                <TableHead className="text-right">Appt Goal</TableHead>
                <TableHead className="text-right">Appts/Week</TableHead>
                <TableHead className="text-right">New Consults</TableHead>
                <TableHead className="text-right">Closing %</TableHead>
                <TableHead className="text-right">Goal %</TableHead>
                <TableHead className="text-right">Cost/Booked</TableHead>
                <TableHead className="w-24">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {campaigns && campaigns.length > 0 ? (
                campaigns.map((campaign) => (
                  <TableRow key={campaign.id} data-testid={`row-campaign-${campaign.id}`}>
                    <TableCell className="font-medium">{campaign.name}</TableCell>
                    <TableCell>{campaign.location}</TableCell>
                    <TableCell className="max-w-[200px] truncate">
                      {getStaffNames((campaign.staffIds as string[]) || [])}
                    </TableCell>
                    <TableCell className="text-right">${parseFloat(campaign.budget).toFixed(2)}</TableCell>
                    <TableCell className="text-right">${parseFloat(campaign.spent).toFixed(2)}</TableCell>
                    <TableCell className="text-right">{campaign.leads}</TableCell>
                    <TableCell className="text-right">{calculateCPL(campaign.spent, campaign.leads)}</TableCell>
                    <TableCell className="text-right">{campaign.appointmentGoal}</TableCell>
                    <TableCell className="text-right">{campaign.appointmentsPerWeek}</TableCell>
                    <TableCell className="text-right">{campaign.newConsultsBooked}</TableCell>
                    <TableCell className="text-right">{parseFloat(campaign.closingRate).toFixed(1)}%</TableCell>
                    <TableCell className="text-right">
                      {calculateGoalPercentage(campaign.appointmentsFromGoalBooked, campaign.appointmentGoal)}
                    </TableCell>
                    <TableCell className="text-right">
                      {calculateCostPerBookedAppt(campaign.spent, campaign.appointmentsFromGoalBooked)}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleEdit(campaign)}
                          data-testid={`button-edit-${campaign.id}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(campaign.id)}
                          data-testid={`button-delete-${campaign.id}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={14} className="text-center text-muted-foreground">
                    No campaigns found
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog open={isAddDialogOpen || !!editingCampaign} onOpenChange={handleDialogClose}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto" data-testid="dialog-campaign-form">
          <DialogHeader>
            <DialogTitle>{editingCampaign ? "Edit Campaign" : "Add Campaign"}</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSubmit)} className="grid gap-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Campaign Name *</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        placeholder="Campaign name"
                        data-testid="input-campaign-name"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="location"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Location *</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-campaign-location">
                          <SelectValue placeholder="Select location" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {sortedLocations.map((loc) => (
                          <SelectItem key={loc.id} value={loc.name} data-testid={`select-item-${loc.name}`}>
                            {loc.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="staffIds"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Staff Members * (Select at least one)</FormLabel>
                    <div className="grid grid-cols-2 gap-2 mt-2 max-h-40 overflow-y-auto border rounded-md p-3">
                      {sortedStaff.map((staff) => (
                        <FormItem key={staff.id} className="flex flex-row items-center space-x-2 space-y-0">
                          <FormControl>
                            <Checkbox
                              checked={field.value?.includes(staff.id)}
                              onCheckedChange={(checked) => {
                                const updatedValue = checked
                                  ? [...(field.value || []), staff.id]
                                  : field.value?.filter((id) => id !== staff.id) || [];
                                field.onChange(updatedValue);
                              }}
                              data-testid={`checkbox-staff-${staff.id}`}
                            />
                          </FormControl>
                          <label className="text-sm cursor-pointer" onClick={(e) => {
                            e.preventDefault();
                            const checkbox = e.currentTarget.previousSibling as HTMLButtonElement;
                            checkbox?.click();
                          }}>
                            {staff.name}
                          </label>
                        </FormItem>
                      ))}
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="budget"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Budget ($)</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          type="number"
                          step="0.01"
                          placeholder="0.00"
                          data-testid="input-budget"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="spent"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Spent ($)</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          type="number"
                          step="0.01"
                          placeholder="0.00"
                          data-testid="input-spent"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="leads"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Leads</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          type="number"
                          placeholder="0"
                          onChange={(e) => field.onChange(e.target.value === "" ? 0 : parseInt(e.target.value))}
                          value={field.value}
                          data-testid="input-leads"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="appointmentGoal"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Appointment Goal</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          type="number"
                          placeholder="0"
                          onChange={(e) => field.onChange(e.target.value === "" ? 0 : parseInt(e.target.value))}
                          value={field.value}
                          data-testid="input-appointment-goal"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="appointmentsPerWeek"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Appointments per Week</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          type="number"
                          placeholder="0"
                          onChange={(e) => field.onChange(e.target.value === "" ? 0 : parseInt(e.target.value))}
                          value={field.value}
                          data-testid="input-appointments-per-week"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="newConsultsBooked"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>New Consults Booked</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          type="number"
                          placeholder="0"
                          onChange={(e) => field.onChange(e.target.value === "" ? 0 : parseInt(e.target.value))}
                          value={field.value}
                          data-testid="input-new-consults-booked"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="closingRate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Closing Rate (%)</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          type="number"
                          step="0.01"
                          placeholder="0.00"
                          data-testid="input-closing-rate"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="appointmentsFromGoalBooked"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Appointments from Goal Booked</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          type="number"
                          placeholder="0"
                          onChange={(e) => field.onChange(e.target.value === "" ? 0 : parseInt(e.target.value))}
                          value={field.value}
                          data-testid="input-appointments-from-goal-booked"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleDialogClose(false)}
                  data-testid="button-cancel"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={createMutation.isPending || updateMutation.isPending}
                  data-testid="button-save-campaign"
                >
                  {editingCampaign ? "Update" : "Create"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
