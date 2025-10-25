import { useState, useMemo } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { Client, Location, SalesEntry } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { Plus, Mail, Phone, MapPin, Trash2, Pencil, FileText, Search, Syringe, ShoppingBag, Zap, Droplet } from "lucide-react";
import { WeightLossShotsForm } from "./WeightLossShotsForm";
import { WeightLossShotsTable } from "./WeightLossShotsTable";
import { format } from "date-fns";

export function ClientsTab() {
  const { toast } = useToast();
  const { user } = useAuth();
  const isAdmin = user?.isAdmin || false;
  const isManager = user?.role === 'manager';
  const [selectedLocation, setSelectedLocation] = useState<string>("");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [contactsSearch, setContactsSearch] = useState("");
  const [invoicesSearch, setInvoicesSearch] = useState("");
  const [selectedClientName, setSelectedClientName] = useState<string | null>(null);
  const [isSalesDialogOpen, setIsSalesDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    location: "",
    notes: "",
  });

  // Fetch locations
  const { data: locations } = useQuery<Location[]>({
    queryKey: ['/api/locations'],
  });

  // Fetch clients
  const { data: clients, isLoading } = useQuery<Client[]>({
    queryKey: ['/api/clients', selectedLocation],
    queryFn: () => fetch(`/api/clients${selectedLocation ? `?location=${encodeURIComponent(selectedLocation)}` : ''}`).then(res => res.json()),
  });

  // Fetch all sales entries (invoices)
  const { data: invoices, isLoading: isLoadingInvoices } = useQuery<SalesEntry[]>({
    queryKey: ['/api/sales-entries'],
    queryFn: () => fetch('/api/sales-entries').then(res => res.json()),
  });

  // Create client mutation
  const createMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      const res = await apiRequest('POST', '/api/clients', data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/clients'] });
      toast({ title: "Client added successfully" });
      setIsAddDialogOpen(false);
      resetForm();
    },
    onError: (error: Error) => {
      toast({ title: "Error adding client", description: error.message, variant: "destructive" });
    },
  });

  // Update client mutation
  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<typeof formData> }) => {
      const res = await apiRequest('PATCH', `/api/clients/${id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/clients'] });
      toast({ title: "Client updated successfully" });
      setEditingClient(null);
      resetForm();
    },
    onError: (error: Error) => {
      toast({ title: "Error updating client", description: error.message, variant: "destructive" });
    },
  });

  // Delete client mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest('DELETE', `/api/clients/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/clients'] });
      toast({ title: "Client deleted successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Error deleting client", description: error.message, variant: "destructive" });
    },
  });

  const resetForm = () => {
    setFormData({
      name: "",
      email: "",
      phone: "",
      location: "",
      notes: "",
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.location) {
      toast({ title: "Name and location are required", variant: "destructive" });
      return;
    }

    if (editingClient) {
      updateMutation.mutate({ id: editingClient.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const handleEdit = (client: Client) => {
    setEditingClient(client);
    setFormData({
      name: client.name,
      email: client.email || "",
      phone: client.phone || "",
      location: client.location,
      notes: client.notes || "",
    });
  };

  const handleDelete = (id: string) => {
    if (confirm("Are you sure you want to delete this client?")) {
      deleteMutation.mutate(id);
    }
  };

  // Filter clients based on search query
  const filteredClients = clients?.filter((client) => {
    if (!contactsSearch) return true;
    const searchLower = contactsSearch.toLowerCase();
    return (
      client.name.toLowerCase().includes(searchLower) ||
      client.email?.toLowerCase().includes(searchLower) ||
      client.phone?.toLowerCase().includes(searchLower) ||
      client.location.toLowerCase().includes(searchLower) ||
      client.notes?.toLowerCase().includes(searchLower)
    );
  });

  // Filter invoices based on search query
  const filteredInvoices = invoices?.filter((invoice) => {
    if (!invoicesSearch) return true;
    const searchLower = invoicesSearch.toLowerCase();
    return (
      invoice.invoice.toLowerCase().includes(searchLower) ||
      invoice.client.toLowerCase().includes(searchLower) ||
      invoice.location.toLowerCase().includes(searchLower) ||
      invoice.salesClerk.toLowerCase().includes(searchLower) ||
      invoice.itemService?.toLowerCase().includes(searchLower) ||
      invoice.total.toString().includes(searchLower) ||
      invoice.tax.toString().includes(searchLower) ||
      invoice.netTotal.toString().includes(searchLower)
    );
  });

  // Handle client name click to show sales
  const handleClientClick = (clientName: string) => {
    setSelectedClientName(clientName);
    setIsSalesDialogOpen(true);
  };

  // Filter sales for selected client
  const clientSales = invoices?.filter(
    (invoice) => invoice.client.toLowerCase() === selectedClientName?.toLowerCase()
  ) || [];

  // Memoized map of client names to their total sales (performance optimization)
  // This prevents recalculating totals on every render
  const clientTotalsMap = useMemo(() => {
    if (!invoices) return new Map<string, number>();
    
    const totals = new Map<string, number>();
    invoices.forEach((invoice) => {
      const clientKey = invoice.client.toLowerCase();
      const currentTotal = totals.get(clientKey) || 0;
      totals.set(clientKey, currentTotal + parseFloat(invoice.total));
    });
    
    return totals;
  }, [invoices]);

  // Get emoji based on client value (uses memoized totals map)
  const getClientValueEmoji = (clientName: string): string => {
    const totalSales = clientTotalsMap.get(clientName.toLowerCase()) || 0;
    if (totalSales > 3000) return "💎"; // High value client
    if (totalSales < 100) return "📌"; // Low value client
    return "";
  };

  return (
    <Tabs defaultValue="contacts" className="space-y-6">
      <TabsList data-testid="tabs-clients-subtabs">
        <TabsTrigger value="contacts" data-testid="tab-contacts">
          <Mail className="w-4 h-4 mr-2" />
          Contacts
        </TabsTrigger>
        <TabsTrigger value="invoices" data-testid="tab-invoices">
          <FileText className="w-4 h-4 mr-2" />
          Invoices
        </TabsTrigger>
        {(isAdmin || isManager) && (
          <>
            <TabsTrigger value="weight-loss-shots" data-testid="tab-weight-loss-shots">
              <Syringe className="w-4 h-4 mr-2" />
              Weight Loss Shots Tracker
            </TabsTrigger>
            <TabsTrigger value="add-ons" data-testid="tab-add-ons">
              <ShoppingBag className="w-4 h-4 mr-2" />
              Add On's
            </TabsTrigger>
            <TabsTrigger value="inmode" data-testid="tab-inmode">
              <Zap className="w-4 h-4 mr-2" />
              Inmode
            </TabsTrigger>
            <TabsTrigger value="lipo-melt" data-testid="tab-lipo-melt">
              <Droplet className="w-4 h-4 mr-2" />
              Lipo Melt
            </TabsTrigger>
          </>
        )}
      </TabsList>

      {/* Contacts Tab */}
      <TabsContent value="contacts" className="space-y-6">
        {/* Header with location filter and add button */}
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-4">
            <Select value={selectedLocation || "all"} onValueChange={(value) => setSelectedLocation(value === "all" ? "" : value)}>
              <SelectTrigger className="w-64" data-testid="select-location-filter">
                <SelectValue placeholder="All Locations" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Locations</SelectItem>
                {locations?.map((loc) => (
                  <SelectItem key={loc.id} value={loc.name}>
                    {loc.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Dialog open={isAddDialogOpen || editingClient !== null} onOpenChange={(open) => {
            if (!open) {
              setIsAddDialogOpen(false);
              setEditingClient(null);
              resetForm();
            }
          }}>
            <DialogTrigger asChild>
              <Button onClick={() => setIsAddDialogOpen(true)} data-testid="button-add-client">
                <Plus className="w-4 h-4 mr-2" />
                Add Client
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{editingClient ? "Edit Client" : "Add New Client"}</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Name *</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Client name"
                    data-testid="input-client-name"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="client@example.com"
                    data-testid="input-client-email"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phone">Phone</Label>
                  <Input
                    id="phone"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="(555) 123-4567"
                    data-testid="input-client-phone"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="location">Location *</Label>
                  <Select 
                    value={formData.location} 
                    onValueChange={(value) => setFormData({ ...formData, location: value })}
                  >
                    <SelectTrigger data-testid="select-client-location">
                      <SelectValue placeholder="Select location" />
                    </SelectTrigger>
                    <SelectContent>
                      {locations?.map((loc) => (
                        <SelectItem key={loc.id} value={loc.name}>
                          {loc.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="notes">Notes</Label>
                  <Textarea
                    id="notes"
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    placeholder="Additional notes..."
                    data-testid="input-client-notes"
                    rows={3}
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => {
                      setIsAddDialogOpen(false);
                      setEditingClient(null);
                      resetForm();
                    }}
                    data-testid="button-cancel-client"
                  >
                    Cancel
                  </Button>
                  <Button 
                    type="submit" 
                    disabled={createMutation.isPending || updateMutation.isPending}
                    data-testid="button-save-client"
                  >
                    {editingClient ? "Update" : "Add"} Client
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search contacts by name, email, phone, location, or notes..."
            value={contactsSearch}
            onChange={(e) => setContactsSearch(e.target.value)}
            className="pl-10"
            data-testid="input-search-contacts"
          />
        </div>

        {/* Clients List */}
        <Card>
          <CardHeader>
            <CardTitle>
              {selectedLocation ? `${selectedLocation} Clients` : "All Clients"}
              {filteredClients && <span className="text-muted-foreground ml-2">({filteredClients.length})</span>}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <p className="text-center text-muted-foreground py-8">Loading clients...</p>
            ) : !filteredClients || filteredClients.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">
                {contactsSearch ? "No clients match your search." : "No clients found. Click \"Add Client\" to get started."}
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>Location</TableHead>
                    <TableHead>Notes</TableHead>
                    <TableHead>Added</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredClients.map((client) => (
                    <TableRow key={client.id} data-testid={`row-client-${client.id}`}>
                      <TableCell className="font-medium">
                        <button
                          onClick={() => handleClientClick(client.name)}
                          className="text-primary hover:underline cursor-pointer flex items-center gap-1"
                          data-testid={`button-client-name-${client.id}`}
                        >
                          {getClientValueEmoji(client.name) && (
                            <span className="text-base" data-testid={`emoji-${client.id}`}>
                              {getClientValueEmoji(client.name)}
                            </span>
                          )}
                          {client.name}
                        </button>
                      </TableCell>
                      <TableCell className="text-sm">
                        {client.email ? (
                          <a 
                            href={`mailto:${client.email}`} 
                            className="text-primary hover:underline flex items-center gap-1"
                            data-testid={`link-email-${client.id}`}
                          >
                            <Mail className="w-3 h-3" />
                            {client.email}
                          </a>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell className="text-sm">
                        {client.phone ? (
                          <a 
                            href={`tel:${client.phone}`} 
                            className="text-primary hover:underline flex items-center gap-1"
                            data-testid={`link-phone-${client.id}`}
                          >
                            <Phone className="w-3 h-3" />
                            {client.phone}
                          </a>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1 text-sm">
                          <MapPin className="w-3 h-3 text-muted-foreground" />
                          <span>{client.location}</span>
                        </div>
                      </TableCell>
                      <TableCell className="max-w-xs truncate text-sm text-muted-foreground">
                        {client.notes || "-"}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {format(new Date(client.createdAt), "MMM d, yyyy")}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleEdit(client)}
                            data-testid={`button-edit-client-${client.id}`}
                          >
                            <Pencil className="w-4 h-4" />
                          </Button>
                          {user?.isAdmin && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDelete(client.id)}
                              data-testid={`button-delete-client-${client.id}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </TabsContent>

      {/* Invoices Tab */}
      <TabsContent value="invoices" className="space-y-6">
        {/* Search Input */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search invoices by invoice #, client, location, sales clerk, item/service, or amount..."
            value={invoicesSearch}
            onChange={(e) => setInvoicesSearch(e.target.value)}
            className="pl-10"
            data-testid="input-search-invoices"
          />
        </div>

        <Card>
          <CardHeader>
            <CardTitle>
              All Invoices
              {filteredInvoices && <span className="text-muted-foreground ml-2">({filteredInvoices.length})</span>}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoadingInvoices ? (
              <p className="text-center text-muted-foreground py-8">Loading invoices...</p>
            ) : !filteredInvoices || filteredInvoices.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">
                {invoicesSearch ? "No invoices match your search." : "No invoices found."}
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Invoice #</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Client</TableHead>
                    <TableHead>Location</TableHead>
                    <TableHead>Sales Clerk</TableHead>
                    <TableHead>Item/Service</TableHead>
                    <TableHead className="text-right">Net Total</TableHead>
                    <TableHead className="text-right">Tax</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredInvoices.map((invoice) => (
                    <TableRow key={invoice.id} data-testid={`row-invoice-${invoice.id}`}>
                      <TableCell className="font-medium">{invoice.invoice}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {format(new Date(invoice.date), "MMM d, yyyy")}
                      </TableCell>
                      <TableCell>
                        <button
                          onClick={() => handleClientClick(invoice.client)}
                          className="text-primary hover:underline cursor-pointer flex items-center gap-1"
                          data-testid={`button-client-name-invoice-${invoice.id}`}
                        >
                          {getClientValueEmoji(invoice.client) && (
                            <span className="text-base" data-testid={`emoji-invoice-${invoice.id}`}>
                              {getClientValueEmoji(invoice.client)}
                            </span>
                          )}
                          {invoice.client}
                        </button>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1 text-sm">
                          <MapPin className="w-3 h-3 text-muted-foreground" />
                          <span>{invoice.location}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm">{invoice.salesClerk}</TableCell>
                      <TableCell className="text-sm text-muted-foreground max-w-xs truncate">
                        {invoice.itemService || "-"}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        ${parseFloat(invoice.netTotal).toFixed(2)}
                      </TableCell>
                      <TableCell className="text-right text-sm text-muted-foreground">
                        ${parseFloat(invoice.tax).toFixed(2)}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        ${parseFloat(invoice.total).toFixed(2)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </TabsContent>

      {/* Weight Loss Shots Tracker Tab */}
      <TabsContent value="weight-loss-shots" className="space-y-6">
        <WeightLossShotsForm />
        <WeightLossShotsTable location={selectedLocation || undefined} />
      </TabsContent>

      {/* Add On's Tab */}
      <TabsContent value="add-ons" className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Add On's</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-center text-muted-foreground py-8">
              Add-on services tracking functionality coming soon.
            </p>
          </CardContent>
        </Card>
      </TabsContent>

      {/* Inmode Tab */}
      <TabsContent value="inmode" className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Inmode</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-center text-muted-foreground py-8">
              Inmode tracking functionality coming soon.
            </p>
          </CardContent>
        </Card>
      </TabsContent>

      {/* Lipo Melt Tab */}
      <TabsContent value="lipo-melt" className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Lipo Melt</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-center text-muted-foreground py-8">
              Lipo Melt tracking functionality coming soon.
            </p>
          </CardContent>
        </Card>
      </TabsContent>

      {/* Client Sales Dialog */}
      <Dialog open={isSalesDialogOpen} onOpenChange={(open) => {
        setIsSalesDialogOpen(open);
        if (!open) {
          setSelectedClientName(null);
        }
      }}>
        <DialogContent className="max-w-5xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Sales for {selectedClientName}
              {clientSales.length > 0 && (
                <span className="text-muted-foreground ml-2">({clientSales.length} {clientSales.length === 1 ? 'sale' : 'sales'})</span>
              )}
            </DialogTitle>
            <DialogDescription>
              View all sales and invoices associated with this client
            </DialogDescription>
          </DialogHeader>
          <div className="mt-4">
            {clientSales.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">
                No sales found for this client.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Invoice #</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Location</TableHead>
                    <TableHead>Sales Clerk</TableHead>
                    <TableHead>Item/Service</TableHead>
                    <TableHead className="text-right">Net Total</TableHead>
                    <TableHead className="text-right">Tax</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {clientSales.map((sale) => (
                    <TableRow key={sale.id} data-testid={`row-client-sale-${sale.id}`}>
                      <TableCell className="font-medium">{sale.invoice}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {format(new Date(sale.date), "MMM d, yyyy")}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1 text-sm">
                          <MapPin className="w-3 h-3 text-muted-foreground" />
                          <span>{sale.location}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm">{sale.salesClerk}</TableCell>
                      <TableCell className="text-sm text-muted-foreground max-w-xs truncate">
                        {sale.itemService || "-"}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        ${parseFloat(sale.netTotal).toFixed(2)}
                      </TableCell>
                      <TableCell className="text-right text-sm text-muted-foreground">
                        ${parseFloat(sale.tax).toFixed(2)}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        ${parseFloat(sale.total).toFixed(2)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </Tabs>
  );
}
