import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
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
import { ClientAutocomplete } from "./ClientAutocomplete";
import { format, isWithinInterval } from "date-fns";
import { useQuery } from "@tanstack/react-query";
import type { Location } from "@shared/schema";
import { getTodayInputString, dateStringToLocal } from "@/lib/dateUtils";

interface SalesEntryFormProps {
  onAddEntry: (entry: {
    id: string;
    location: string;
    invoice: string;
    date: Date | string;
    client: string;
    salesClerk: string;
    itemService: string;
    total: number;
    tax: number;
    netTotal: number;
    tips?: number;
    note?: string;
    isInsideSale?: boolean;
  }) => void;
  disabled?: boolean;
  periodStart?: string;
  periodEnd?: string;
  defaultLocation?: string;
  staffMemberName?: string;
}

export function SalesEntryForm({ onAddEntry, disabled = false, periodStart, periodEnd, defaultLocation, staffMemberName }: SalesEntryFormProps) {
  const { toast } = useToast();
  
  // Fetch locations from admin settings
  const { data: locations = [] } = useQuery<Location[]>({
    queryKey: ["/api/locations"],
  });
  
  const [location, setLocation] = useState(defaultLocation || "");
  const [invoice, setInvoice] = useState("");
  const [date, setDate] = useState(getTodayInputString());
  const [client, setClient] = useState("");
  const [salesClerk, setSalesClerk] = useState(staffMemberName || "");
  const [itemService, setItemService] = useState("");
  const [total, setTotal] = useState("");
  const [tax, setTax] = useState("");
  const [tips, setTips] = useState("");
  const [note, setNote] = useState("");
  const [isInsideSale, setIsInsideSale] = useState(false);
  
  const [alertMessage, setAlertMessage] = useState("");
  const [showAlert, setShowAlert] = useState(false);

  // Track previous location to detect actual changes
  const previousLocationRef = useRef(location);

  // Auto-fill sales clerk when staff member name changes
  useEffect(() => {
    setSalesClerk(staffMemberName || "");
  }, [staffMemberName]);

  // Update location when defaultLocation changes (e.g., when switching staff members)
  useEffect(() => {
    setLocation(defaultLocation ?? "");
  }, [defaultLocation]);

  // Reset client only when location actually changes to a different value
  useEffect(() => {
    if (previousLocationRef.current !== "" && previousLocationRef.current !== location) {
      setClient("");
    }
    previousLocationRef.current = location;
  }, [location]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate location field
    if (!location.trim()) {
      setAlertMessage("Please select a location");
      setShowAlert(true);
      return;
    }
    
    // Validate invoice field
    if (!invoice.trim()) {
      setAlertMessage("Enter Invoice# or identify source");
      setShowAlert(true);
      return;
    }
    
    // Validate client field
    if (!client.trim()) {
      setAlertMessage("Client name is required");
      setShowAlert(true);
      return;
    }
    
    // Validate date is within selected payroll period (if period is provided)
    if (periodStart && periodEnd) {
      const entryDate = dateStringToLocal(date);
      const isValidDate = isWithinInterval(entryDate, {
        start: dateStringToLocal(periodStart),
        end: dateStringToLocal(periodEnd),
      });
      
      if (!isValidDate) {
        setAlertMessage(`Date must be between ${format(dateStringToLocal(periodStart), 'MM/dd/yyyy')} and ${format(dateStringToLocal(periodEnd), 'MM/dd/yyyy')}`);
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
      date: date, // Send as YYYY-MM-DD string to avoid timezone issues
      client,
      salesClerk,
      itemService,
      total: totalAmount,
      tax: taxAmount,
      netTotal,
      tips: tipsAmount > 0 ? tipsAmount : undefined,
      note: note || undefined,
      isInsideSale,
    };
    
    onAddEntry(newEntry);
    
    // Reset form but keep location and sales clerk
    setInvoice("");
    setDate(getTodayInputString());
    setClient("");
    setItemService("");
    setTotal("");
    setTax("");
    setTips("");
    setNote("");
    setIsInsideSale(false);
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
                    {locations.map((loc) => (
                      <SelectItem key={loc.id} value={loc.name}>
                        {loc.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="invoice">Invoice #</Label>
                <Input
                  id="invoice"
                  placeholder="Invoice# or source"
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
                <Label htmlFor="client">Client</Label>
                <ClientAutocomplete
                  value={client}
                  onChange={setClient}
                  location={location}
                  disabled={disabled}
                  testId="input-client"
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
              <Label htmlFor="item-service">Item/Service (optional)</Label>
              <Input
                id="item-service"
                placeholder="Product or service description"
                value={itemService}
                onChange={(e) => setItemService(e.target.value)}
                data-testid="input-item-service"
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

            <div className="flex items-center space-x-2">
              <Checkbox
                id="inside-sale"
                checked={isInsideSale}
                onCheckedChange={(checked) => setIsInsideSale(checked === true)}
                data-testid="checkbox-inside-sale"
                disabled={disabled}
              />
              <Label htmlFor="inside-sale" className="text-sm font-normal cursor-pointer">
                Mark as Inside Sale (fixed commission)
              </Label>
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
