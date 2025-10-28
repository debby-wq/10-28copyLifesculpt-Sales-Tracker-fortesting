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
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { format, isWithinInterval } from "date-fns";
import { useQuery } from "@tanstack/react-query";
import type { PayrollPeriod } from "@shared/schema";
import { dateStringToLocal, dateToInputString } from "@/lib/dateUtils";

interface Refund {
  id: string;
  invoice: string;
  refundDate: Date;
  customer: string;
  salesClerk: string;
  note: string;
  refundAmount: number;
  commissionPercent: number;
  amountOwed: number;
  amountPaidBack: number;
}

interface EditRefundDialogProps {
  refund: Refund | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (refund: Refund) => void;
  staffId?: string;
}

export function EditRefundDialog({ refund, open, onOpenChange, onSave, staffId }: EditRefundDialogProps) {
  const { toast } = useToast();
  const [invoice, setInvoice] = useState("");
  const [refundDate, setRefundDate] = useState("");
  const [customer, setCustomer] = useState("");
  const [salesClerk, setSalesClerk] = useState("");
  const [note, setNote] = useState("");
  const [refundAmount, setRefundAmount] = useState("");
  const [commissionPercent, setCommissionPercent] = useState("");
  const [amountOwed, setAmountOwed] = useState("");
  const [amountPaidBack, setAmountPaidBack] = useState("");
  
  const [alertMessage, setAlertMessage] = useState("");
  const [showAlert, setShowAlert] = useState(false);

  // Fetch payroll periods to check which period the date falls into
  const { data: payrollPeriods = [], isLoading: periodsLoading } = useQuery<PayrollPeriod[]>({
    queryKey: ["/api/payroll-periods"],
  });

  useEffect(() => {
    if (refund) {
      setInvoice(refund.invoice);
      setRefundDate(format(refund.refundDate, 'yyyy-MM-dd'));
      setCustomer(refund.customer);
      setSalesClerk(refund.salesClerk);
      setNote(refund.note);
      setRefundAmount(refund.refundAmount.toString());
      setCommissionPercent(refund.commissionPercent.toString());
      setAmountOwed(refund.amountOwed.toString());
      setAmountPaidBack(refund.amountPaidBack.toString());
    }
  }, [refund]);

  // Auto-calculate amount owed from refund amount * commission %
  useEffect(() => {
    const refund = parseFloat(refundAmount) || 0;
    const commission = parseFloat(commissionPercent) || 0;
    
    if (refund !== 0 && commission !== 0) {
      // Amount owed = refund amount * commission % / 100
      const owed = (refund * commission) / 100;
      setAmountOwed(owed.toFixed(2));
    }
  }, [refundAmount, commissionPercent]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!refund) return;
    
    if (!staffId) {
      setAlertMessage("Unable to determine staff member. Please try again.");
      setShowAlert(true);
      return;
    }

    // Validate refund amount is negative
    const refund_ = parseFloat(refundAmount) || 0;
    if (refund_ >= 0) {
      setAlertMessage("Refund amount must be negative");
      setShowAlert(true);
      return;
    }
    
    const entryDate = dateStringToLocal(refundDate);
    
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
        } catch (error) {
          console.error("Failed to check payroll completion status:", error);
        }
      }
    }
    
    const updatedRefund: Refund = {
      ...refund,
      invoice,
      refundDate: entryDate,
      customer,
      salesClerk,
      note,
      refundAmount: refund_,
      commissionPercent: parseFloat(commissionPercent) || 0,
      amountOwed: parseFloat(amountOwed) || 0,
      amountPaidBack: parseFloat(amountPaidBack) || 0,
    };
    
    onSave(updatedRefund);
    onOpenChange(false);
    
    toast({
      title: "Refund Updated",
      description: `Refund ${invoice} updated successfully.`,
    });
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Refund</DialogTitle>
            <DialogDescription>
              Update the details of this refund
            </DialogDescription>
          </DialogHeader>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-refund-invoice">Invoice #</Label>
                <Input
                  id="edit-refund-invoice"
                  value={invoice}
                  onChange={(e) => setInvoice(e.target.value)}
                  placeholder="INV-####"
                  data-testid="input-edit-refund-invoice"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-refund-date">Refund Date</Label>
                <Input
                  id="edit-refund-date"
                  type="date"
                  value={refundDate}
                  onChange={(e) => setRefundDate(e.target.value)}
                  data-testid="input-edit-refund-date"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-refund-customer">Customer</Label>
                <Input
                  id="edit-refund-customer"
                  value={customer}
                  onChange={(e) => setCustomer(e.target.value)}
                  placeholder="Customer name"
                  data-testid="input-edit-refund-customer"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-refund-clerk">Sales Clerk</Label>
                <Input
                  id="edit-refund-clerk"
                  value={salesClerk}
                  onChange={(e) => setSalesClerk(e.target.value)}
                  placeholder="Clerk name"
                  data-testid="input-edit-refund-clerk"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-refund-amount">Refund Amount (negative)</Label>
                <Input
                  id="edit-refund-amount"
                  type="number"
                  step="0.01"
                  value={refundAmount}
                  onChange={(e) => setRefundAmount(e.target.value)}
                  placeholder="-100.00"
                  data-testid="input-edit-refund-amount"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-commission-percent">Commission %</Label>
                <Input
                  id="edit-commission-percent"
                  type="number"
                  step="0.01"
                  value={commissionPercent}
                  onChange={(e) => setCommissionPercent(e.target.value)}
                  placeholder="10.00"
                  data-testid="input-edit-commission-percent"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-amount-owed">Amount Owed (auto-calculated)</Label>
                <Input
                  id="edit-amount-owed"
                  type="number"
                  step="0.01"
                  value={amountOwed}
                  onChange={(e) => setAmountOwed(e.target.value)}
                  placeholder="0.00"
                  data-testid="input-edit-amount-owed"
                  readOnly
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-amount-paid">Amount Paid Back</Label>
                <Input
                  id="edit-amount-paid"
                  type="number"
                  step="0.01"
                  value={amountPaidBack}
                  onChange={(e) => setAmountPaidBack(e.target.value)}
                  placeholder="0.00"
                  data-testid="input-edit-amount-paid"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-refund-note">Note</Label>
              <Textarea
                id="edit-refund-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Reason for refund..."
                data-testid="input-edit-refund-note"
                rows={2}
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} data-testid="button-cancel-edit-refund">
                Cancel
              </Button>
              <Button type="submit" data-testid="button-save-edit-refund">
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
