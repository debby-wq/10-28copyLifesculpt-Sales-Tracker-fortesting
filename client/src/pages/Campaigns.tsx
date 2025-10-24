import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Form, FormControl, FormField, FormItem, FormMessage } from "@/components/ui/form";
import { Pencil, Trash2, Plus, Save, X, Users } from "lucide-react";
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
  staffIds: z.array(z.string()).min(1, "At least one staff member is required"),
});

type CampaignFormValues = z.infer<typeof campaignFormSchema>;

// Staff selector popover component
function StaffSelectorPopover({
  value,
  onChange,
  allStaff,
  error,
}: {
  value: string[];
  onChange: (value: string[]) => void;
  allStaff: Staff[];
  error?: string;
}) {
  const sortedStaff = allStaff.slice().sort((a, b) => a.name.localeCompare(b.name));
  const selectedNames = value
    .map(id => allStaff.find(s => s.id === id)?.name)
    .filter(Boolean)
    .join(", ");

  return (
    <div className="space-y-1">
      <Popover>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            className="w-full justify-start text-left font-normal"
            data-testid="button-staff-selector"
          >
            <Users className="mr-2 h-4 w-4" />
            {value.length > 0 ? (
              <span className="truncate">{selectedNames}</span>
            ) : (
              <span className="text-muted-foreground">Select staff...</span>
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-80" align="start">
          <div className="space-y-2">
            <h4 className="font-medium text-sm">Select Staff Members</h4>
            <div className="max-h-64 overflow-y-auto space-y-2">
              {sortedStaff.map((staff) => (
                <div key={staff.id} className="flex items-center space-x-2">
                  <Checkbox
                    id={`staff-${staff.id}`}
                    checked={value.includes(staff.id)}
                    onCheckedChange={(checked) => {
                      if (checked) {
                        onChange([...value, staff.id]);
                      } else {
                        onChange(value.filter(id => id !== staff.id));
                      }
                    }}
                    data-testid={`checkbox-staff-${staff.id}`}
                  />
                  <label
                    htmlFor={`staff-${staff.id}`}
                    className="text-sm cursor-pointer"
                  >
                    {staff.name}
                  </label>
                </div>
              ))}
            </div>
          </div>
        </PopoverContent>
      </Popover>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}

// Editable row component
function EditableCampaignRow({
  campaign,
  locations,
  allStaff,
  onSave,
  onCancel,
  isNew = false,
}: {
  campaign?: Campaign;
  locations: Location[];
  allStaff: Staff[];
  onSave: (data: CampaignFormValues) => void;
  onCancel: () => void;
  isNew?: boolean;
}) {
  const form = useForm<CampaignFormValues>({
    resolver: zodResolver(campaignFormSchema),
    defaultValues: campaign ? {
      name: campaign.name,
      location: campaign.location,
      staffIds: (campaign.staffIds as string[]) || [],
      budget: campaign.budget.toString(),
      spent: campaign.spent.toString(),
      leads: campaign.leads,
      appointmentGoal: campaign.appointmentGoal,
      appointmentsPerWeek: campaign.appointmentsPerWeek,
      newConsultsBooked: campaign.newConsultsBooked,
      closingRate: campaign.closingRate.toString(),
      appointmentsFromGoalBooked: campaign.appointmentsFromGoalBooked,
    } : {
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

  const sortedLocations = locations.slice().sort((a, b) => a.name.localeCompare(b.name));

  // Watch values for calculated fields
  const watchSpent = form.watch("spent");
  const watchLeads = form.watch("leads");
  const watchAppointmentGoal = form.watch("appointmentGoal");
  const watchAppointmentsFromGoal = form.watch("appointmentsFromGoalBooked");

  const calculateCPL = () => {
    const spent = Number(watchSpent) || 0;
    const leads = Number(watchLeads) || 0;
    if (leads === 0) return "$0.00";
    return `$${(spent / leads).toFixed(2)}`;
  };

  const calculateGoalPercentage = () => {
    const goal = Number(watchAppointmentGoal) || 0;
    const fromGoal = Number(watchAppointmentsFromGoal) || 0;
    if (goal === 0) return "0%";
    return `${((fromGoal / goal) * 100).toFixed(1)}%`;
  };

  const calculateCostPerBookedAppt = () => {
    const spent = Number(watchSpent) || 0;
    const fromGoal = Number(watchAppointmentsFromGoal) || 0;
    if (fromGoal === 0) return "$0.00";
    return `$${(spent / fromGoal).toFixed(2)}`;
  };

  return (
    <Form {...form}>
      <TableRow data-testid={isNew ? "row-new-campaign" : `row-edit-${campaign?.id}`}>
        <TableCell>
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Input {...field} placeholder="Campaign name" data-testid="input-name" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </TableCell>
          <TableCell>
            <FormField
              control={form.control}
              name="location"
              render={({ field }) => (
                <FormItem>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger data-testid="select-location">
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
          </TableCell>
          <TableCell>
            <FormField
              control={form.control}
              name="staffIds"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <StaffSelectorPopover
                      value={field.value}
                      onChange={field.onChange}
                      allStaff={allStaff}
                      error={form.formState.errors.staffIds?.message}
                    />
                  </FormControl>
                </FormItem>
              )}
            />
          </TableCell>
          <TableCell>
            <FormField
              control={form.control}
              name="budget"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Input {...field} type="number" step="0.01" placeholder="0.00" data-testid="input-budget" className="text-right" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </TableCell>
          <TableCell>
            <FormField
              control={form.control}
              name="spent"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Input {...field} type="number" step="0.01" placeholder="0.00" data-testid="input-spent" className="text-right" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </TableCell>
          <TableCell>
            <FormField
              control={form.control}
              name="leads"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Input {...field} type="number" placeholder="0" data-testid="input-leads" className="text-right" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </TableCell>
          <TableCell className="text-right text-muted-foreground">{calculateCPL()}</TableCell>
          <TableCell>
            <FormField
              control={form.control}
              name="appointmentGoal"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Input {...field} type="number" placeholder="0" data-testid="input-appointment-goal" className="text-right" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </TableCell>
          <TableCell>
            <FormField
              control={form.control}
              name="appointmentsPerWeek"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Input {...field} type="number" placeholder="0" data-testid="input-appointments-per-week" className="text-right" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </TableCell>
          <TableCell>
            <FormField
              control={form.control}
              name="newConsultsBooked"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Input {...field} type="number" placeholder="0" data-testid="input-new-consults" className="text-right" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </TableCell>
          <TableCell>
            <FormField
              control={form.control}
              name="closingRate"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Input {...field} type="number" step="0.1" placeholder="0.0" data-testid="input-closing-rate" className="text-right" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </TableCell>
          <TableCell className="text-right text-muted-foreground">{calculateGoalPercentage()}</TableCell>
          <TableCell>
            <FormField
              control={form.control}
              name="appointmentsFromGoalBooked"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Input {...field} type="number" placeholder="0" data-testid="input-appointments-from-goal" className="text-right" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </TableCell>
          <TableCell className="text-right text-muted-foreground">{calculateCostPerBookedAppt()}</TableCell>
          <TableCell>
            <div className="flex gap-2">
              <Button
                size="icon"
                variant="default"
                onClick={form.handleSubmit(onSave)}
                data-testid={isNew ? "button-save-new" : `button-save-${campaign?.id}`}
              >
                <Save className="h-4 w-4" />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                onClick={onCancel}
                data-testid={isNew ? "button-cancel-new" : `button-cancel-${campaign?.id}`}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </TableCell>
      </TableRow>
    </Form>
  );
}

// Display row component
function CampaignRow({
  campaign,
  allStaff,
  onEdit,
  onDelete,
}: {
  campaign: Campaign;
  allStaff: Staff[];
  onEdit: () => void;
  onDelete: () => void;
}) {
  const getStaffNames = (staffIds: string[]) => {
    return staffIds
      .map(id => allStaff.find(s => s.id === id)?.name || "")
      .filter(Boolean)
      .join(", ");
  };

  const calculateCPL = () => {
    const spent = parseFloat(campaign.spent) || 0;
    if (campaign.leads === 0) return "$0.00";
    return `$${(spent / campaign.leads).toFixed(2)}`;
  };

  const calculateGoalPercentage = () => {
    if (campaign.appointmentGoal === 0) return "0%";
    return `${((campaign.appointmentsFromGoalBooked / campaign.appointmentGoal) * 100).toFixed(1)}%`;
  };

  const calculateCostPerBookedAppt = () => {
    const spent = parseFloat(campaign.spent) || 0;
    if (campaign.appointmentsFromGoalBooked === 0) return "$0.00";
    return `$${(spent / campaign.appointmentsFromGoalBooked).toFixed(2)}`;
  };

  return (
    <TableRow data-testid={`row-campaign-${campaign.id}`}>
      <TableCell className="font-medium" data-testid={`text-name-${campaign.id}`}>{campaign.name}</TableCell>
      <TableCell data-testid={`text-location-${campaign.id}`}>{campaign.location}</TableCell>
      <TableCell className="max-w-[200px] truncate" data-testid={`text-staff-${campaign.id}`}>
        {getStaffNames((campaign.staffIds as string[]) || [])}
      </TableCell>
      <TableCell className="text-right" data-testid={`text-budget-${campaign.id}`}>
        ${parseFloat(campaign.budget).toFixed(2)}
      </TableCell>
      <TableCell className="text-right" data-testid={`text-spent-${campaign.id}`}>
        ${parseFloat(campaign.spent).toFixed(2)}
      </TableCell>
      <TableCell className="text-right" data-testid={`text-leads-${campaign.id}`}>
        {campaign.leads}
      </TableCell>
      <TableCell className="text-right text-muted-foreground" data-testid={`text-cpl-${campaign.id}`}>
        {calculateCPL()}
      </TableCell>
      <TableCell className="text-right" data-testid={`text-goal-${campaign.id}`}>
        {campaign.appointmentGoal}
      </TableCell>
      <TableCell className="text-right" data-testid={`text-appts-week-${campaign.id}`}>
        {campaign.appointmentsPerWeek}
      </TableCell>
      <TableCell className="text-right" data-testid={`text-consults-${campaign.id}`}>
        {campaign.newConsultsBooked}
      </TableCell>
      <TableCell className="text-right" data-testid={`text-closing-rate-${campaign.id}`}>
        {parseFloat(campaign.closingRate).toFixed(1)}%
      </TableCell>
      <TableCell className="text-right text-muted-foreground" data-testid={`text-goal-pct-${campaign.id}`}>
        {calculateGoalPercentage()}
      </TableCell>
      <TableCell className="text-right" data-testid={`text-from-goal-${campaign.id}`}>
        {campaign.appointmentsFromGoalBooked}
      </TableCell>
      <TableCell className="text-right text-muted-foreground" data-testid={`text-cost-booked-${campaign.id}`}>
        {calculateCostPerBookedAppt()}
      </TableCell>
      <TableCell>
        <div className="flex gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={onEdit}
            data-testid={`button-edit-${campaign.id}`}
          >
            <Pencil className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={onDelete}
            data-testid={`button-delete-${campaign.id}`}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </TableCell>
    </TableRow>
  );
}

export default function Campaigns() {
  const { toast } = useToast();
  const [selectedLocation, setSelectedLocation] = useState<string>("all");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isAddingNew, setIsAddingNew] = useState(false);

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
      setIsAddingNew(false);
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
      setEditingId(null);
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

  const handleSaveNew = (data: CampaignFormValues) => {
    createMutation.mutate(data);
  };

  const handleSaveEdit = (id: string, data: CampaignFormValues) => {
    updateMutation.mutate({ id, data });
  };

  const handleDelete = (id: string) => {
    if (confirm("Are you sure you want to delete this campaign?")) {
      deleteMutation.mutate(id);
    }
  };

  const sortedLocations = locations?.slice().sort((a, b) => a.name.localeCompare(b.name)) || [];

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold" data-testid="text-campaigns-title">Campaigns</h1>
        <Button
          onClick={() => setIsAddingNew(true)}
          disabled={isAddingNew}
          data-testid="button-add-campaign"
        >
          <Plus className="h-4 w-4 mr-2" />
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
                <TableHead className="text-right">From Goal</TableHead>
                <TableHead className="text-right">Cost/Booked</TableHead>
                <TableHead className="w-24">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isAddingNew && locations && allStaff && (
                <EditableCampaignRow
                  locations={locations}
                  allStaff={allStaff}
                  onSave={handleSaveNew}
                  onCancel={() => setIsAddingNew(false)}
                  isNew={true}
                />
              )}
              {campaigns && campaigns.length > 0 ? (
                campaigns.map((campaign) =>
                  editingId === campaign.id && locations && allStaff ? (
                    <EditableCampaignRow
                      key={campaign.id}
                      campaign={campaign}
                      locations={locations}
                      allStaff={allStaff}
                      onSave={(data) => handleSaveEdit(campaign.id, data)}
                      onCancel={() => setEditingId(null)}
                    />
                  ) : (
                    <CampaignRow
                      key={campaign.id}
                      campaign={campaign}
                      allStaff={allStaff || []}
                      onEdit={() => setEditingId(campaign.id)}
                      onDelete={() => handleDelete(campaign.id)}
                    />
                  )
                )
              ) : (
                !isAddingNew && (
                  <TableRow>
                    <TableCell colSpan={15} className="text-center py-8 text-muted-foreground">
                      No campaigns found. Click "Add Campaign" to create one.
                    </TableCell>
                  </TableRow>
                )
              )}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
