import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { RotateCcw, Plus, Check, ChevronsUpDown } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQuery } from "@tanstack/react-query";
import type { Location, Staff, Client } from "@shared/schema";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { format } from "date-fns";
import { getTodayInputString } from "@/lib/dateUtils";
import { cn } from "@/lib/utils";

interface RefundsFormProps {
  disabled?: boolean;
  defaultLocation?: string;
  staffId?: string;
  periodStart?: string | Date;
  periodEnd?: string | Date;
}

export function RefundsForm({ disabled = false, defaultLocation, staffId, periodStart, periodEnd }: RefundsFormProps) {
  const { toast } = useToast();
  
  // Fetch locations from admin settings
  const { data: locations = [] } = useQuery<Location[]>({
    queryKey: ["/api/locations"],
  });
  
  // Fetch staff list to get the selected staff's name
  const { data: staffList = [] } = useQuery<Staff[]>({
    queryKey: ["/api/staff"],
  });

  // Fetch clients for autocomplete
  const { data: clients = [] } = useQuery<Client[]>({
    queryKey: ["/api/clients"],
  });
  
  const [location, setLocation] = useState(defaultLocation || "");
  const [invoice, setInvoice] = useState("");
  const [refundDate, setRefundDate] = useState("");
  const [client, setClient] = useState("");
  const [openClientCombobox, setOpenClientCombobox] = useState(false);
  const [salesClerk, setSalesClerk] = useState("");
  const [note, setNote] = useState("");
  const [refundAmount, setRefundAmount] = useState("");
  const [commissionPercent, setCommissionPercent] = useState("");
  const [amountOwed, setAmountOwed] = useState("");
  const [amountPaidBack, setAmountPaidBack] = useState("0");

  // Auto-fill sales clerk with selected staff name
  useEffect(() => {
    if (staffId && staffList.length > 0) {
      const selectedStaff = staffList.find(s => s.id === staffId);
      if (selectedStaff) {
        setSalesClerk(selectedStaff.name);
      }
    }
  }, [staffId, staffList]);

  // Update location when defaultLocation changes
  useEffect(() => {
    setLocation(defaultLocation ?? "");
  }, [defaultLocation]);

  // Set default date to today or period start
  useEffect(() => {
    if (periodStart && !refundDate) {
      const dateToUse = typeof periodStart === 'string' ? new Date(periodStart) : periodStart;
      setRefundDate(format(dateToUse, 'yyyy-MM-dd'));
    } else if (!refundDate) {
      setRefundDate(format(new Date(), 'yyyy-MM-dd'));
    }
  }, [periodStart, refundDate]);

  // Auto-calculate amount owed from refund amount * commission %
  useEffect(() => {
    const refund = parseFloat(refundAmount) || 0;
    const commission = parseFloat(commissionPercent) || 0;
    
    if (refund !== 0 && commission !== 0) {
      // Amount owed = refund amount * commission % / 100
      // Since refund is negative, amount owed will be negative
      const owed = (refund * commission) / 100;
      setAmountOwed(owed.toFixed(2));
    } else {
      setAmountOwed("");
    }
  }, [refundAmount, commissionPercent]);


  const createRefundMutation = useMutation({
    mutationFn: async (data: any) => {
      return await apiRequest("POST", "/api/refunds", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/refunds'] });
      toast({
        title: "Refund Added",
        description: `Refund for ${invoice} recorded successfully`,
      });
      
      // Reset form
      setLocation(defaultLocation || "");
      setInvoice("");
      if (periodStart) {
        const dateToUse = typeof periodStart === 'string' ? new Date(periodStart) : periodStart;
        setRefundDate(format(dateToUse, 'yyyy-MM-dd'));
      } else {
        setRefundDate(format(new Date(), 'yyyy-MM-dd'));
      }
      setClient("");
      if (staffId && staffList.length > 0) {
        const selectedStaff = staffList.find(s => s.id === staffId);
        if (selectedStaff) {
          setSalesClerk(selectedStaff.name);
        }
      } else {
        setSalesClerk("");
      }
      setNote("");
      setRefundAmount("");
      setCommissionPercent("");
      setAmountOwed("");
      setAmountPaidBack("0");
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to add refund",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!staffId) {
      toast({
        title: "Error",
        description: "No staff member selected",
        variant: "destructive",
      });
      return;
    }

    // Validate refund amount is negative
    const refund = parseFloat(refundAmount) || 0;
    if (refund >= 0) {
      toast({
        title: "Invalid Refund Amount",
        description: "Refund amount must be negative",
        variant: "destructive",
      });
      return;
    }

    // Validate date is within payroll period
    if (periodStart && periodEnd) {
      const periodStartStr = typeof periodStart === 'string' ? periodStart : format(periodStart, 'yyyy-MM-dd');
      const periodEndStr = typeof periodEnd === 'string' ? periodEnd : format(periodEnd, 'yyyy-MM-dd');
      
      if (refundDate < periodStartStr || refundDate > periodEndStr) {
        toast({
          title: "Date Outside Payroll Period",
          description: `Please select a date between ${periodStartStr} and ${periodEndStr}`,
          variant: "destructive",
        });
        return;
      }
    }

    const owed = parseFloat(amountOwed) || 0;
    const paidBack = parseFloat(amountPaidBack) || 0;
    const commission = parseFloat(commissionPercent) || 0;
    
    createRefundMutation.mutate({
      staffId,
      location,
      invoice,
      refundDate,
      client,
      salesClerk,
      note: note || null,
      refundAmount: refund,
      commissionPercent: commission,
      amountOwed: owed,
      amountPaidBack: paidBack,
      datePaid: paidBack > 0 ? getTodayInputString() : null,
    });
  };


  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <RotateCcw className="h-5 w-5" />
          Log Refund
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {disabled && (
            <div className="text-sm text-muted-foreground bg-muted/50 p-3 rounded-md">
              Viewing historical payroll period - form is read-only
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="refund-location">Location</Label>
              <Select value={location} onValueChange={setLocation} disabled={disabled} required>
                <SelectTrigger id="refund-location" data-testid="select-refund-location">
                  <SelectValue placeholder="Select location" />
                </SelectTrigger>
                <SelectContent>
                  {locations.map((loc) => (
                    <SelectItem key={loc.id} value={loc.name}>
                      {loc.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="refund-date">Refund Date</Label>
              <Input
                id="refund-date"
                type="date"
                value={refundDate}
                onChange={(e) => setRefundDate(e.target.value)}
                data-testid="input-refund-date"
                disabled={disabled}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="refund-invoice">Invoice #</Label>
              <Input
                id="refund-invoice"
                placeholder="INV-001"
                value={invoice}
                onChange={(e) => setInvoice(e.target.value)}
                data-testid="input-refund-invoice"
                disabled={disabled}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="refund-client">Client</Label>
              <Popover open={openClientCombobox} onOpenChange={setOpenClientCombobox}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={openClientCombobox}
                    className="w-full justify-between font-normal"
                    data-testid="button-select-client"
                    disabled={disabled}
                  >
                    {client || "Select client..."}
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-full p-0" align="start">
                  <Command>
                    <CommandInput placeholder="Search clients..." />
                    <CommandList>
                      <CommandEmpty>No client found.</CommandEmpty>
                      <CommandGroup>
                        {clients.map((c) => (
                          <CommandItem
                            key={c.id}
                            value={c.name}
                            onSelect={(currentValue) => {
                              setClient(currentValue === client ? "" : currentValue);
                              setOpenClientCombobox(false);
                            }}
                            data-testid={`option-client-${c.id}`}
                          >
                            <Check
                              className={cn(
                                "mr-2 h-4 w-4",
                                client === c.name ? "opacity-100" : "opacity-0"
                              )}
                            />
                            {c.name}
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="refund-sales-clerk">Sales Clerk</Label>
            <Input
              id="refund-sales-clerk"
              placeholder="Sales clerk name"
              value={salesClerk}
              onChange={(e) => setSalesClerk(e.target.value)}
              data-testid="input-refund-sales-clerk"
              disabled={disabled}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="refund-note">Note</Label>
            <Textarea
              id="refund-note"
              placeholder="Reason for refund or additional notes..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              data-testid="input-refund-note"
              className="resize-none"
              rows={2}
              disabled={disabled}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="refund-amount">Refund Amount (negative)</Label>
              <Input
                id="refund-amount"
                type="number"
                step="0.01"
                placeholder="-100.00"
                value={refundAmount}
                onChange={(e) => setRefundAmount(e.target.value)}
                data-testid="input-refund-amount"
                disabled={disabled}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="commission-percent">Commission %</Label>
              <Input
                id="commission-percent"
                type="number"
                step="0.01"
                placeholder="10.00"
                value={commissionPercent}
                onChange={(e) => setCommissionPercent(e.target.value)}
                data-testid="input-commission-percent"
                disabled={disabled}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="amount-owed">Amount Owed (auto-calculated)</Label>
              <Input
                id="amount-owed"
                type="number"
                step="0.01"
                placeholder="0.00"
                value={amountOwed}
                onChange={(e) => setAmountOwed(e.target.value)}
                data-testid="input-amount-owed"
                disabled={disabled}
                readOnly
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="amount-paid-back">Amount Paid Back</Label>
              <Input
                id="amount-paid-back"
                type="number"
                step="0.01"
                placeholder="0.00"
                value={amountPaidBack}
                onChange={(e) => setAmountPaidBack(e.target.value)}
                data-testid="input-amount-paid-back"
                disabled={disabled}
              />
            </div>
          </div>

          <Button 
            type="submit" 
            className="w-full" 
            data-testid="button-add-refund" 
            disabled={disabled || createRefundMutation.isPending}
          >
            <Plus className="h-4 w-4 mr-2" />
            {createRefundMutation.isPending ? "Adding..." : "Add Refund"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
