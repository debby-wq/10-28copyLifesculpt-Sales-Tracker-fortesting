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

interface AdditionalPayEntry {
  id: string;
  date: Date;
  amount: number;
  category: string;
  description?: string;
}

interface EditAdditionalPayDialogProps {
  entry: AdditionalPayEntry | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (entry: AdditionalPayEntry) => void;
}

export function EditAdditionalPayDialog({ entry, open, onOpenChange, onSave }: EditAdditionalPayDialogProps) {
  const { toast } = useToast();
  const [date, setDate] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");

  useEffect(() => {
    if (entry) {
      setDate(format(entry.date, 'yyyy-MM-dd'));
      setAmount(entry.amount.toString());
      setCategory(entry.category);
      setDescription(entry.description || "");
    }
  }, [entry]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!entry) return;
    
    const updatedEntry: AdditionalPayEntry = {
      ...entry,
      date: new Date(date),
      amount: parseFloat(amount) || 0,
      category,
      description: description.trim() || undefined,
    };
    
    onSave(updatedEntry);
    onOpenChange(false);
    
    toast({
      title: "Additional Pay Updated",
      description: "Entry updated successfully.",
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Edit Additional Pay</DialogTitle>
          <DialogDescription>
            Update the details of this additional pay entry
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="edit-additional-date">Date</Label>
            <Input
              id="edit-additional-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              data-testid="input-edit-additional-date"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="edit-additional-category">Category</Label>
              <Input
                id="edit-additional-category"
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="e.g., Bonus, Training, etc."
                data-testid="input-edit-additional-category"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-additional-amount">Amount</Label>
              <Input
                id="edit-additional-amount"
                type="number"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                data-testid="input-edit-additional-amount"
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-additional-description">Description</Label>
            <Textarea
              id="edit-additional-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add any additional details..."
              data-testid="input-edit-additional-description"
              rows={3}
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} data-testid="button-cancel-edit-additional">
              Cancel
            </Button>
            <Button type="submit" data-testid="button-save-edit-additional">
              Save Changes
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
