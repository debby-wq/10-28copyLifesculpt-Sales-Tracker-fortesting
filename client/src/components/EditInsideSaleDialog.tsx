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
  amount: number;
  commission: number;
  description?: string;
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
  const [amount, setAmount] = useState("");
  const [commission, setCommission] = useState("");
  const [description, setDescription] = useState("");

  useEffect(() => {
    if (entry) {
      setDate(format(entry.date, 'yyyy-MM-dd'));
      setAmount(entry.amount.toString());
      setCommission(entry.commission.toString());
      setDescription(entry.description || "");
    }
  }, [entry]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!entry) return;
    
    const updatedEntry: InsideSaleEntry = {
      ...entry,
      date: new Date(date),
      amount: parseFloat(amount) || 0,
      commission: parseFloat(commission) || 30,
      description: description.trim() || undefined,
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

          <div className="space-y-2">
            <Label htmlFor="edit-amount">Amount</Label>
            <Input
              id="edit-amount"
              type="number"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              data-testid="input-edit-amount"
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
              placeholder="30.00"
              data-testid="input-edit-commission"
              required
            />
            <p className="text-xs text-muted-foreground">Usually $30, but can be customized per entry</p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-description">Description</Label>
            <Textarea
              id="edit-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the inside sale..."
              data-testid="input-edit-description"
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
