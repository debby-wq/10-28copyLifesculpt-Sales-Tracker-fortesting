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
import { LOCATIONS } from "@shared/constants";

interface RefundsFormProps {
  disabled?: boolean;
  defaultLocation?: string;
}

export function RefundsForm({ disabled = false, defaultLocation }: RefundsFormProps) {
  const { toast } = useToast();
  const [location, setLocation] = useState(defaultLocation || "");
  const [invoice, setInvoice] = useState("");
  const [customer, setCustomer] = useState("");
  const [salesClerk, setSalesClerk] = useState("");
  const [note, setNote] = useState("");
  const [amountOwed, setAmountOwed] = useState("");
  const [amountPaidBack, setAmountPaidBack] = useState("");

  // Update location when defaultLocation changes
  useEffect(() => {
    setLocation(defaultLocation ?? "");
  }, [defaultLocation]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const owed = parseFloat(amountOwed) || 0;
    const paidBack = parseFloat(amountPaidBack) || 0;
    
    console.log("Refund entry:", { 
      location,
      invoice, 
      customer, 
      salesClerk,
      note, 
      amountOwed: owed, 
      amountPaidBack: paidBack 
    });
    
    toast({
      title: "Refund Added",
      description: `Refund for ${invoice} recorded at ${location}. Owed: $${owed.toFixed(2)}, Paid back: $${paidBack.toFixed(2)}`,
    });
    
    setLocation(defaultLocation || "");
    setInvoice("");
    setCustomer("");
    setSalesClerk("");
    setNote("");
    setAmountOwed("");
    setAmountPaidBack("");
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
                  {LOCATIONS.map((loc) => (
                    <SelectItem key={loc} value={loc}>
                      {loc}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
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
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="refund-customer">Customer</Label>
              <Input
                id="refund-customer"
                placeholder="Customer name"
                value={customer}
                onChange={(e) => setCustomer(e.target.value)}
                data-testid="input-refund-customer"
                disabled={disabled}
                required
              />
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
                required
              />
            </div>
          </div>

          <Button type="submit" className="w-full" data-testid="button-add-refund" disabled={disabled}>
            <Plus className="h-4 w-4 mr-2" />
            Add Refund
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
