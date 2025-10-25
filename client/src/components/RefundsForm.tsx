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
import { RotateCcw, Plus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQuery } from "@tanstack/react-query";
import type { Location } from "@shared/schema";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { format } from "date-fns";
import { getTodayInputString } from "@/lib/dateUtils";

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
  
  const [location, setLocation] = useState(defaultLocation || "");
  const [invoice, setInvoice] = useState("");
  const [refundDate, setRefundDate] = useState("");
  const [client, setClient] = useState("");
  const [salesClerk, setSalesClerk] = useState("");
  const [note, setNote] = useState("");
  const [amountOwed, setAmountOwed] = useState("");
  const [amountPaidBack, setAmountPaidBack] = useState("0");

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
      setSalesClerk("");
      setNote("");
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
    
    createRefundMutation.mutate({
      staffId,
      location,
      invoice,
      refundDate, // Keep as "YYYY-MM-DD" string
      client,
      salesClerk,
      note: note || null,
      amountOwed: owed,
      amountPaidBack: paidBack,
      datePaid: paidBack > 0 ? getTodayInputString() : null, // "YYYY-MM-DD" format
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
              <Input
                id="refund-client"
                placeholder="Client name"
                value={client}
                onChange={(e) => setClient(e.target.value)}
                data-testid="input-refund-client"
                disabled={disabled}
                required
              />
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
              <Label htmlFor="amount-owed">Amount Owed</Label>
              <Input
                id="amount-owed"
                type="number"
                step="0.01"
                placeholder="0.00"
                value={amountOwed}
                onChange={(e) => setAmountOwed(e.target.value)}
                data-testid="input-amount-owed"
                disabled={disabled}
                required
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
