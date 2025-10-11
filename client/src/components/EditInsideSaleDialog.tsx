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

interface InsideSaleEntry {
  id: string;
  date: Date;
  saleAmount: number;
  commission: number;
  notes?: string;
}

interface EditInsideSaleDialogProps {
  entry: InsideSaleEntry | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (entry: InsideSaleEntry) => void;
}

export function EditInsideSaleDialog({ entry, open, onOpenChange, onSave }: EditInsideSaleDialogProps) {
  const { toast } = useToast();
  const [date, setDate] = useState("");
  const [saleAmount, setSaleAmount] = useState("");
  const [commission, setCommission] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (entry) {
      setDate(format(entry.date, 'yyyy-MM-dd'));
      setSaleAmount(entry.saleAmount.toString());
      setCommission(entry.commission.toString());
      setNotes(entry.notes || "");
    }
  }, [entry]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!entry) return;
    
    const updatedEntry: InsideSaleEntry = {
      ...entry,
      date: new Date(date),
      saleAmount: parseFloat(saleAmount) || 0,
      commission: parseFloat(commission) || 0,
      notes,
    };
    
    onSave(updatedEntry);
    onOpenChange(false);
    
    toast({
      title: "Inside Sale Updated",
      description: "Entry updated successfully.",
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Edit Inside Sale</DialogTitle>
          <DialogDescription>
            Update the details of this inside sale entry
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="edit-inside-date">Date</Label>
            <Input
              id="edit-inside-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              data-testid="input-edit-inside-date"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="edit-sale-amount">Sale Amount</Label>
              <Input
                id="edit-sale-amount"
                type="number"
                step="0.01"
                value={saleAmount}
                onChange={(e) => setSaleAmount(e.target.value)}
                placeholder="0.00"
                data-testid="input-edit-sale-amount"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-commission">Commission</Label>
              <Input
                id="edit-commission"
                type="number"
                step="0.01"
                value={commission}
                onChange={(e) => setCommission(e.target.value)}
                placeholder="0.00"
                data-testid="input-edit-commission"
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-inside-notes">Notes</Label>
            <Textarea
              id="edit-inside-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add any additional notes..."
              data-testid="input-edit-inside-notes"
              rows={3}
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} data-testid="button-cancel-edit-inside">
              Cancel
            </Button>
            <Button type="submit" data-testid="button-save-edit-inside">
              Save Changes
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
