import { useState, useEffect, useRef } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { useToast } from "@/hooks/use-toast";
import { CustomerAutocomplete } from "./CustomerAutocomplete";
import { format, isWithinInterval } from "date-fns";
import { useQuery } from "@tanstack/react-query";
import type { PayrollPeriod, Location } from "@shared/schema";
import { dateStringToLocal, dateToInputString } from "@/lib/dateUtils";

interface Entry {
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
  isInsideSale?: boolean;
}

interface EditSalesDialogProps {
  entry: Entry | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (entry: Entry) => void;
  staffId?: string;
}

export function EditSalesDialog({ entry, open, onOpenChange, onSave, staffId }: EditSalesDialogProps) {
  const { toast } = useToast();
  const [location, setLocation] = useState("");
  const [invoice, setInvoice] = useState("");
  const [date, setDate] = useState("");
  const [customer, setCustomer] = useState("");
  const [salesClerk, setSalesClerk] = useState("");
  const [itemService, setItemService] = useState("");
  const [total, setTotal] = useState("");
  const [tax, setTax] = useState("");
  const [tips, setTips] = useState("");
  const [note, setNote] = useState("");
  const [isInsideSale, setIsInsideSale] = useState(false);
  
  const [alertMessage, setAlertMessage] = useState("");
  const [showAlert, setShowAlert] = useState(false);

  // Track previous location to detect actual changes
  const previousLocationRef = useRef<string>("");

  // Fetch locations from admin settings
  const { data: locations = [] } = useQuery<Location[]>({
    queryKey: ["/api/locations"],
  });

  // Fetch payroll periods to check which period the date falls into
  const { data: payrollPeriods = [], isLoading: periodsLoading } = useQuery<PayrollPeriod[]>({
    queryKey: ["/api/payroll-periods"],
  });

  useEffect(() => {
    if (entry) {
      setLocation(entry.location);
      setInvoice(entry.invoice);
      setDate(dateToInputString(entry.date));
      setCustomer(entry.customer);
      setSalesClerk(entry.salesClerk);
      setItemService(entry.itemService);
      setTotal(entry.total.toString());
      setTax(entry.tax.toString());
      setTips(entry.tips?.toString() || "");
      setNote(entry.note || "");
      setIsInsideSale(entry.isInsideSale || false);
      previousLocationRef.current = entry.location;
    }
  }, [entry]);

  // Reset customer only when location actually changes to a different value
  useEffect(() => {
    if (previousLocationRef.current !== "" && previousLocationRef.current !== location) {
      setCustomer("");
    }
    previousLocationRef.current = location;
  }, [location]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!entry) return;
    
    // Validate required fields first (before staffId check)
    if (!location.trim()) {
      setAlertMessage("Please select a location");
      setShowAlert(true);
      return;
    }
    
    if (!invoice.trim()) {
      setAlertMessage("Enter Invoice# or identify source");
      setShowAlert(true);
      return;
    }
    
    if (!customer.trim()) {
      setAlertMessage("Customer name is required");
      setShowAlert(true);
      return;
    }
    
    if (!staffId) {
      setAlertMessage("Unable to determine staff member. Please try again.");
      setShowAlert(true);
      return;
    }
    
    const entryDate = dateStringToLocal(date);
    
    // Only validate if payroll periods have loaded
    if (!periodsLoading && payrollPeriods.length > 0) {
      // Find which payroll period this date falls into
      const periodForDate = payrollPeriods.find(period => 
        isWithinInterval(entryDate, {
          start: dateStringToLocal(period.startDate),
          end: dateStringToLocal(period.endDate),
        })
      );
      
      // If we found a period, check if it's complete
      if (periodForDate) {
        try {
          const completionResponse = await fetch(`/api/payroll-completion/${staffId}/${periodForDate.id}`);
          if (completionResponse.ok) {
            const completionData = await completionResponse.json();
            
            if (completionData?.isComplete) {
              setAlertMessage(`Cannot edit - payroll for period ${format(dateStringToLocal(periodForDate.startDate), 'MM/dd/yyyy')} - ${format(dateStringToLocal(periodForDate.endDate), 'MM/dd/yyyy')} is marked as complete`);
              setShowAlert(true);
              return;
            }
          }
          // If response not OK, fail open (allow edit)
        } catch (error) {
          // If we can't check completion status, allow the edit (fail open)
          console.error("Failed to check payroll completion status:", error);
        }
      }
      // If no period found, allow the edit (fail open - maybe new period not created yet)
    }
    // If periods still loading, allow the edit (fail open)
    
    const totalAmount = parseFloat(total) || 0;
    const taxAmount = parseFloat(tax) || 0;
    const tipsAmount = parseFloat(tips) || 0;
    const netTotal = totalAmount - taxAmount;
    
    const updatedEntry: Entry = {
      ...entry,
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
      note,
      isInsideSale,
    };
    
    onSave(updatedEntry);
    onOpenChange(false);
    
    toast({
      title: "Sale Updated",
      description: `Invoice ${invoice} updated successfully.`,
    });
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Sale Entry</DialogTitle>
            <DialogDescription>
              Update the details of this sale entry
            </DialogDescription>
          </DialogHeader>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-location">Location</Label>
                <Select value={location} onValueChange={setLocation}>
                  <SelectTrigger id="edit-location" data-testid="select-edit-location">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {locations.map((loc) => (
                      <SelectItem key={loc.id} value={loc.name}>{loc.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-invoice">Invoice #</Label>
                <Input
                  id="edit-invoice"
                  value={invoice}
                  onChange={(e) => setInvoice(e.target.value)}
                  placeholder="INV-####"
                  data-testid="input-edit-invoice"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-date">Date</Label>
                <Input
                  id="edit-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  data-testid="input-edit-date"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-customer">Customer</Label>
                <CustomerAutocomplete
                  value={customer}
                  onChange={setCustomer}
                  location={location}
                  testId="input-edit-customer"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-sales-clerk">Sales Clerk</Label>
                <Input
                  id="edit-sales-clerk"
                  value={salesClerk}
                  onChange={(e) => setSalesClerk(e.target.value)}
                  placeholder="Clerk name"
                  data-testid="input-edit-sales-clerk"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-item-service">Item/Service (optional)</Label>
                <Input
                  id="edit-item-service"
                  value={itemService}
                  onChange={(e) => setItemService(e.target.value)}
                  placeholder="Description"
                  data-testid="input-edit-item-service"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-total">Total</Label>
                <Input
                  id="edit-total"
                  type="number"
                  step="0.01"
                  value={total}
                  onChange={(e) => setTotal(e.target.value)}
                  placeholder="0.00"
                  data-testid="input-edit-total"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-tax">Tax</Label>
                <Input
                  id="edit-tax"
                  type="number"
                  step="0.01"
                  value={tax}
                  onChange={(e) => setTax(e.target.value)}
                  placeholder="0.00"
                  data-testid="input-edit-tax"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-tips">Tips</Label>
              <Input
                id="edit-tips"
                type="number"
                step="0.01"
                value={tips}
                onChange={(e) => setTips(e.target.value)}
                placeholder="0.00"
                data-testid="input-edit-tips"
              />
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="edit-inside-sale"
                checked={isInsideSale}
                onCheckedChange={(checked) => setIsInsideSale(checked === true)}
                data-testid="checkbox-edit-inside-sale"
              />
              <Label htmlFor="edit-inside-sale" className="cursor-pointer">
                This is an inside sale (fixed commission)
              </Label>
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-note">Note</Label>
              <Textarea
                id="edit-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Add any additional notes..."
                data-testid="input-edit-note"
                rows={2}
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} data-testid="button-cancel-edit">
                Cancel
              </Button>
              <Button type="submit" data-testid="button-save-edit">
                Save Changes
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={showAlert} onOpenChange={setShowAlert}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Invalid Entry</AlertDialogTitle>
            <AlertDialogDescription>{alertMessage}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction data-testid="button-alert-ok">OK</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
