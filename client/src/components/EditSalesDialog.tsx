import { useState, useEffect } from "react";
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
import { getCurrentPayrollPeriod } from "./PayrollPeriodDisplay";
import { format, isWithinInterval } from "date-fns";

const LOCATIONS = [
  "Naperville, IL",
  "OakBrook, IL",
  "Mokena, IL",
  "Arlington Heights, IL",
  "Springville, UT",
];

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
}

interface EditSalesDialogProps {
  entry: Entry | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (entry: Entry) => void;
}

export function EditSalesDialog({ entry, open, onOpenChange, onSave }: EditSalesDialogProps) {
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
  
  const [alertMessage, setAlertMessage] = useState("");
  const [showAlert, setShowAlert] = useState(false);

  useEffect(() => {
    if (entry) {
      setLocation(entry.location);
      setInvoice(entry.invoice);
      setDate(format(entry.date, 'yyyy-MM-dd'));
      setCustomer(entry.customer);
      setSalesClerk(entry.salesClerk);
      setItemService(entry.itemService);
      setTotal(entry.total.toString());
      setTax(entry.tax.toString());
      setTips(entry.tips?.toString() || "");
      setNote(entry.note || "");
    }
  }, [entry]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!entry) return;
    
    if (!invoice.trim()) {
      setAlertMessage("Enter Bizzflo Invoice# or identify source");
      setShowAlert(true);
      return;
    }
    
    const period = getCurrentPayrollPeriod();
    const entryDate = new Date(date);
    const isValidDate = isWithinInterval(entryDate, {
      start: period.start,
      end: period.end,
    });
    
    if (!isValidDate) {
      setAlertMessage("Date cannot be outside of current payroll period");
      setShowAlert(true);
      return;
    }
    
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
                    {LOCATIONS.map((loc) => (
                      <SelectItem key={loc} value={loc}>{loc}</SelectItem>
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
                <Input
                  id="edit-customer"
                  value={customer}
                  onChange={(e) => setCustomer(e.target.value)}
                  placeholder="Customer name"
                  data-testid="input-edit-customer"
                  required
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
                <Label htmlFor="edit-item-service">Item/Service</Label>
                <Input
                  id="edit-item-service"
                  value={itemService}
                  onChange={(e) => setItemService(e.target.value)}
                  placeholder="Description"
                  data-testid="input-edit-item-service"
                  required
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
