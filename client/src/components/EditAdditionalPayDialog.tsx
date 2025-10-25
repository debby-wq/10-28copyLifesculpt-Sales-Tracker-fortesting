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

interface AdditionalPayEntry {
  id: string;
  date: Date | string;
  amount: number;
  category: string;
  description?: string;
}

interface EditAdditionalPayDialogProps {
  entry: AdditionalPayEntry | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (entry: AdditionalPayEntry) => void;
  staffId?: string;
}

export function EditAdditionalPayDialog({ entry, open, onOpenChange, onSave, staffId }: EditAdditionalPayDialogProps) {
  const { toast } = useToast();
  const [date, setDate] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  
  const [alertMessage, setAlertMessage] = useState("");
  const [showAlert, setShowAlert] = useState(false);

  // Fetch payroll periods to check which period the date falls into
  const { data: payrollPeriods = [], isLoading: periodsLoading } = useQuery<PayrollPeriod[]>({
    queryKey: ["/api/payroll-periods"],
  });

  useEffect(() => {
    if (entry) {
      setDate(dateToInputString(entry.date));
      setAmount(entry.amount.toString());
      setCategory(entry.category);
      setDescription(entry.description || "");
    }
  }, [entry]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!entry) return;
    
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
    
    const updatedEntry: AdditionalPayEntry = {
      ...entry,
      date: date, // Send as YYYY-MM-DD string to avoid timezone issues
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
    <>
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
