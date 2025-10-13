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
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { DollarSign, Plus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { getCurrentPayrollPeriod } from "./PayrollPeriodDisplay";
import { format, isWithinInterval } from "date-fns";
import { LOCATIONS } from "@shared/constants";

interface SalesEntryFormProps {
  onAddEntry: (entry: {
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
  }) => void;
  disabled?: boolean;
  periodStart?: string;
  periodEnd?: string;
  defaultLocation?: string;
}

export function SalesEntryForm({ onAddEntry, disabled = false, periodStart, periodEnd, defaultLocation }: SalesEntryFormProps) {
  const { toast } = useToast();
  // Mock staff member - in real app this would come from auth
  const staffMemberName = "John Smith";
  
  const [location, setLocation] = useState(defaultLocation || "");
  const [invoice, setInvoice] = useState("");
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [customer, setCustomer] = useState("");
  const [salesClerk, setSalesClerk] = useState(staffMemberName);
  const [itemService, setItemService] = useState("");
  const [total, setTotal] = useState("");
  const [tax, setTax] = useState("");
  const [tips, setTips] = useState("");
  const [note, setNote] = useState("");
  
  const [alertMessage, setAlertMessage] = useState("");
  const [showAlert, setShowAlert] = useState(false);

  // Auto-fill sales clerk with staff member name on mount
  useEffect(() => {
    setSalesClerk(staffMemberName);
  }, []);

  // Update location when defaultLocation changes (e.g., when switching staff members)
  useEffect(() => {
    setLocation(defaultLocation ?? "");
  }, [defaultLocation]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate invoice field
    if (!invoice.trim()) {
      setAlertMessage("Enter Bizzflo Invoice# or identify source");
      setShowAlert(true);
      return;
    }
    
    const entryDate = new Date(date);
    
    // Validate date is within selected payroll period (if period is provided)
    if (periodStart && periodEnd) {
      const isValidDate = isWithinInterval(entryDate, {
        start: new Date(periodStart),
        end: new Date(periodEnd),
      });
      
      if (!isValidDate) {
        setAlertMessage(`Date must be between ${format(new Date(periodStart), 'MM/dd/yyyy')} and ${format(new Date(periodEnd), 'MM/dd/yyyy')}`);
        setShowAlert(true);
        return;
      }
    }
    
    const totalAmount = parseFloat(total) || 0;
    const taxAmount = parseFloat(tax) || 0;
    const tipsAmount = parseFloat(tips) || 0;
    const netTotal = totalAmount - taxAmount;
    
    const newEntry = {
      id: `sale-${Date.now()}`,
      location,
      invoice,
      date: entryDate,
      customer,
      salesClerk,
      itemService,
      total: totalAmount,
      tax: taxAmount,
      netTotal,
      tips: tipsAmount > 0 ? tipsAmount : undefined,
      note: note || undefined,
    };
    
    onAddEntry(newEntry);
    
    // Reset form but keep location and sales clerk
    setInvoice("");
    setDate(format(new Date(), 'yyyy-MM-dd'));
    setCustomer("");
    setItemService("");
    setTotal("");
    setTax("");
    setTips("");
    setNote("");
  };

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <DollarSign className="h-5 w-5" />
            Log Sale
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
                <Label htmlFor="location">Location</Label>
                <Select value={location} onValueChange={setLocation} disabled={disabled}>
                  <SelectTrigger id="location" data-testid="select-location">
                    <SelectValue />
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
                <Label htmlFor="invoice">Invoice #</Label>
                <Input
                  id="invoice"
                  placeholder="Bizzflo Invoice# or source"
                  value={invoice}
                  onChange={(e) => setInvoice(e.target.value)}
                  data-testid="input-invoice"
                  disabled={disabled}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="date">Date</Label>
                <Input
                  id="date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  data-testid="input-date"
                  required
                  disabled={disabled}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="customer">Customer</Label>
                <Input
                  id="customer"
                  placeholder="Customer name"
                  value={customer}
                  onChange={(e) => setCustomer(e.target.value)}
                  data-testid="input-customer"
                  required
                  disabled={disabled}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="sales-clerk">Sales Clerk</Label>
              <Input
                id="sales-clerk"
                placeholder="Staff member name"
                value={salesClerk}
                onChange={(e) => setSalesClerk(e.target.value)}
                data-testid="input-sales-clerk"
                required
                disabled={disabled}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="item-service">Item/Service</Label>
              <Input
                id="item-service"
                placeholder="Product or service description"
                value={itemService}
                onChange={(e) => setItemService(e.target.value)}
                data-testid="input-item-service"
                required
                disabled={disabled}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="total">Total</Label>
                <Input
                  id="total"
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={total}
                  onChange={(e) => setTotal(e.target.value)}
                  data-testid="input-total"
                  required
                  disabled={disabled}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="tax">Tax (optional)</Label>
                <Input
                  id="tax"
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={tax}
                  onChange={(e) => setTax(e.target.value)}
                  data-testid="input-tax"
                  disabled={disabled}
                />
              </div>
            </div>

            {total && tax && (
              <div className="text-sm text-muted-foreground">
                Net Total: <span className="font-mono font-medium text-foreground">
                  ${(parseFloat(total) - parseFloat(tax)).toFixed(2)}
                </span>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="tips">Tips</Label>
              <Input
                id="tips"
                type="number"
                step="0.01"
                placeholder="0.00"
                value={tips}
                onChange={(e) => setTips(e.target.value)}
                data-testid="input-tips"
                disabled={disabled}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="sale-note">Note</Label>
              <Textarea
                id="sale-note"
                placeholder="Additional notes or comments..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
                data-testid="input-sale-note"
                className="resize-none"
                rows={2}
                disabled={disabled}
              />
            </div>

            <Button type="submit" className="w-full" data-testid="button-add-sale" disabled={disabled}>
              <Plus className="h-4 w-4 mr-2" />
              Add Sale
            </Button>
          </form>
        </CardContent>
      </Card>

      <AlertDialog open={showAlert} onOpenChange={setShowAlert}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Validation Error</AlertDialogTitle>
            <AlertDialogDescription>
              {alertMessage}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction data-testid="button-alert-ok">OK</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
