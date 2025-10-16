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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { LOCATIONS } from "@shared/constants";

interface HoursEntry {
  id: string;
  date: Date | string;
  location: string;
  regularHours: string | number;
  ptoHours: string | number;
  wfhHours: string | number;
  eventHours: string | number;
  otherHours: string | number;
}

interface EditHoursDialogProps {
  entry: HoursEntry | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (entry: HoursEntry) => void;
  defaultLocation?: string;
}

export function EditHoursDialog({ entry, open, onOpenChange, onSave, defaultLocation }: EditHoursDialogProps) {
  const { toast } = useToast();
  const [location, setLocation] = useState("");
  const [date, setDate] = useState("");
  const [regularHours, setRegularHours] = useState("");
  const [ptoHours, setPtoHours] = useState("");
  const [wfhHours, setWfhHours] = useState("");
  const [eventHours, setEventHours] = useState("");
  const [otherHours, setOtherHours] = useState("");

  useEffect(() => {
    if (entry) {
      const entryDate = typeof entry.date === 'string' ? new Date(entry.date) : entry.date;
      setLocation(entry.location || defaultLocation || "");
      setDate(format(entryDate, 'yyyy-MM-dd'));
      setRegularHours(entry.regularHours?.toString() || "0");
      setPtoHours(entry.ptoHours?.toString() || "0");
      setWfhHours(entry.wfhHours?.toString() || "0");
      setEventHours(entry.eventHours?.toString() || "0");
      setOtherHours(entry.otherHours?.toString() || "0");
    }
  }, [entry, defaultLocation]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!entry) return;
    
    // Validate at least one hour type has a value
    const totalHours = 
      Number(regularHours || 0) +
      Number(ptoHours || 0) +
      Number(wfhHours || 0) +
      Number(eventHours || 0) +
      Number(otherHours || 0);
    
    if (totalHours === 0) {
      toast({
        title: "Error",
        description: "Please enter hours for at least one type",
        variant: "destructive",
      });
      return;
    }
    
    const updatedEntry: HoursEntry = {
      ...entry,
      location,
      date: new Date(date),
      regularHours: regularHours || "0",
      ptoHours: ptoHours || "0",
      wfhHours: wfhHours || "0",
      eventHours: eventHours || "0",
      otherHours: otherHours || "0",
    };
    
    onSave(updatedEntry);
    onOpenChange(false);
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit Hours Entry</DialogTitle>
            <DialogDescription>
              Update the hours entry details
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-hours-location">Location</Label>
                <Select value={location} onValueChange={setLocation} required>
                  <SelectTrigger id="edit-hours-location" data-testid="select-edit-hours-location">
                    <SelectValue placeholder="Select location" />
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
                <Label htmlFor="edit-hours-date">Date</Label>
                <Input
                  id="edit-hours-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  data-testid="input-edit-hours-date"
                  required
                />
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-regular-hours">Regular Hours</Label>
                <Input
                  id="edit-regular-hours"
                  type="number"
                  step="0.5"
                  min="0"
                  placeholder="0"
                  value={regularHours}
                  onChange={(e) => setRegularHours(e.target.value)}
                  data-testid="input-edit-regular-hours"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-pto-hours">PTO Hours</Label>
                <Input
                  id="edit-pto-hours"
                  type="number"
                  step="0.5"
                  min="0"
                  placeholder="0"
                  value={ptoHours}
                  onChange={(e) => setPtoHours(e.target.value)}
                  data-testid="input-edit-pto-hours"
                />
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-wfh-hours">Work From Home Hours</Label>
                <Input
                  id="edit-wfh-hours"
                  type="number"
                  step="0.5"
                  min="0"
                  placeholder="0"
                  value={wfhHours}
                  onChange={(e) => setWfhHours(e.target.value)}
                  data-testid="input-edit-wfh-hours"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-event-hours">Events Hours</Label>
                <Input
                  id="edit-event-hours"
                  type="number"
                  step="0.5"
                  min="0"
                  placeholder="0"
                  value={eventHours}
                  onChange={(e) => setEventHours(e.target.value)}
                  data-testid="input-edit-event-hours"
                />
              </div>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="edit-other-hours">Other Hours</Label>
              <Input
                id="edit-other-hours"
                type="number"
                step="0.5"
                min="0"
                placeholder="0"
                value={otherHours}
                onChange={(e) => setOtherHours(e.target.value)}
                data-testid="input-edit-other-hours"
              />
            </div>
            
            <div className="flex justify-end gap-2">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => onOpenChange(false)}
                data-testid="button-cancel-edit-hours"
              >
                Cancel
              </Button>
              <Button type="submit" data-testid="button-save-hours">
                Save Changes
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
