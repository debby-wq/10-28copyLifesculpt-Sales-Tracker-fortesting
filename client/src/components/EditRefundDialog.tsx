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
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

interface Refund {
  id: string;
  invoice: string;
  refundDate: Date;
  customer: string;
  salesClerk: string;
  note: string;
  amountOwed: number;
  amountPaidBack: number;
}

interface EditRefundDialogProps {
  refund: Refund | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (refund: Refund) => void;
}

export function EditRefundDialog({ refund, open, onOpenChange, onSave }: EditRefundDialogProps) {
  const { toast } = useToast();
  const [invoice, setInvoice] = useState("");
  const [refundDate, setRefundDate] = useState("");
  const [customer, setCustomer] = useState("");
  const [salesClerk, setSalesClerk] = useState("");
  const [note, setNote] = useState("");
  const [amountOwed, setAmountOwed] = useState("");
  const [amountPaidBack, setAmountPaidBack] = useState("");

  useEffect(() => {
    if (refund) {
      setInvoice(refund.invoice);
      setRefundDate(format(refund.refundDate, 'yyyy-MM-dd'));
      setCustomer(refund.customer);
      setSalesClerk(refund.salesClerk);
      setNote(refund.note);
      setAmountOwed(refund.amountOwed.toString());
      setAmountPaidBack(refund.amountPaidBack.toString());
    }
  }, [refund]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!refund) return;
    
    const updatedRefund: Refund = {
      ...refund,
      invoice,
      refundDate: new Date(refundDate),
      customer,
      salesClerk,
      note,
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
              <Label htmlFor="edit-amount-owed">Amount Owed</Label>
              <Input
                id="edit-amount-owed"
                type="number"
                step="0.01"
                value={amountOwed}
                onChange={(e) => setAmountOwed(e.target.value)}
                placeholder="0.00"
                data-testid="input-edit-amount-owed"
                required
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
  );
}
