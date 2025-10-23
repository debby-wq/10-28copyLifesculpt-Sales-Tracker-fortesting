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
import { LOCATIONS } from "@shared/constants";
import { dateStringToLocal, dateToInputString } from "@/lib/dateUtils";
import { Separator } from "@/components/ui/separator";
import { Plus, Trash2, Coffee } from "lucide-react";

interface Break {
  startTime: string;
  endTime: string;
}

interface HoursEntry {
  id: string;
  date: Date | string;
  location: string;
  regularHours: string | number;
  ptoHours: string | number;
  wfhHours: string | number;
  eventHours: string | number;
  otherHours: string | number;
  startTime?: string;
  endTime?: string;
  breaks?: Break[];
}

interface EditHoursDialogProps {
  entry: HoursEntry | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (entry: HoursEntry) => void;
  defaultLocation?: string;
}

function calculateHours(startTime: string, endTime: string, breaks: Break[]): number {
  if (!startTime || !endTime) return 0;
  
  const [startHour, startMin] = startTime.split(':').map(Number);
  const [endHour, endMin] = endTime.split(':').map(Number);
  
  const startMinutes = startHour * 60 + startMin;
  const endMinutes = endHour * 60 + endMin;
  
  let totalMinutes = endMinutes - startMinutes;
  
  // Handle overnight shifts
  if (totalMinutes < 0) {
    totalMinutes += 24 * 60;
  }
  
  // Subtract break times
  breaks.forEach(breakItem => {
    if (breakItem.startTime && breakItem.endTime) {
      const [breakStartHour, breakStartMin] = breakItem.startTime.split(':').map(Number);
      const [breakEndHour, breakEndMin] = breakItem.endTime.split(':').map(Number);
      
      const breakStartMinutes = breakStartHour * 60 + breakStartMin;
      const breakEndMinutes = breakEndHour * 60 + breakEndMin;
      
      let breakDuration = breakEndMinutes - breakStartMinutes;
      if (breakDuration < 0) {
        breakDuration += 24 * 60;
      }
      
      totalMinutes -= breakDuration;
    }
  });
  
  return Math.max(0, totalMinutes / 60);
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
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [breaks, setBreaks] = useState<Break[]>([]);
  const [calculatedHours, setCalculatedHours] = useState(0);

  useEffect(() => {
    if (entry) {
      setLocation(entry.location || defaultLocation || "");
      setDate(dateToInputString(entry.date));
      setRegularHours(entry.regularHours?.toString() || "0");
      setPtoHours(entry.ptoHours?.toString() || "0");
      setWfhHours(entry.wfhHours?.toString() || "0");
      setEventHours(entry.eventHours?.toString() || "0");
      setOtherHours(entry.otherHours?.toString() || "0");
      setStartTime(entry.startTime || "");
      setEndTime(entry.endTime || "");
      setBreaks(entry.breaks || []);
    }
  }, [entry, defaultLocation]);

  // Calculate hours whenever times or breaks change
  useEffect(() => {
    if (startTime && endTime) {
      const hours = calculateHours(startTime, endTime, breaks);
      setCalculatedHours(hours);
      
      // Determine which hour type has the most hours to update
      const hourValues = {
        regular: Number(regularHours || 0),
        pto: Number(ptoHours || 0),
        wfh: Number(wfhHours || 0),
        event: Number(eventHours || 0),
        other: Number(otherHours || 0),
      };
      
      // Find the type with the highest value
      const maxType = Object.entries(hourValues).reduce((a, b) => a[1] > b[1] ? a : b)[0];
      
      // Update that type with the calculated hours
      const hoursStr = hours.toFixed(2);
      if (maxType === 'regular') setRegularHours(hoursStr);
      else if (maxType === 'pto') setPtoHours(hoursStr);
      else if (maxType === 'wfh') setWfhHours(hoursStr);
      else if (maxType === 'event') setEventHours(hoursStr);
      else if (maxType === 'other') setOtherHours(hoursStr);
    }
  }, [startTime, endTime, breaks]);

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
        description: "Please enter hours for at least one type or set start/end times",
        variant: "destructive",
      });
      return;
    }
    
    const updatedEntry: HoursEntry = {
      ...entry,
      location,
      date,
      regularHours: regularHours || "0",
      ptoHours: ptoHours || "0",
      wfhHours: wfhHours || "0",
      eventHours: eventHours || "0",
      otherHours: otherHours || "0",
      startTime: startTime || undefined,
      endTime: endTime || undefined,
      breaks: breaks.length > 0 ? breaks : undefined,
    };
    
    onSave(updatedEntry);
    onOpenChange(false);
  };

  const addBreak = () => {
    setBreaks([...breaks, { startTime: "", endTime: "" }]);
  };

  const removeBreak = (index: number) => {
    setBreaks(breaks.filter((_, i) => i !== index));
  };

  const updateBreak = (index: number, field: 'startTime' | 'endTime', value: string) => {
    const newBreaks = [...breaks];
    newBreaks[index][field] = value;
    setBreaks(newBreaks);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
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
              <Label htmlFor="edit-start-time">Start Time</Label>
              <Input
                id="edit-start-time"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                data-testid="input-edit-start-time"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-end-time">End Time</Label>
              <Input
                id="edit-end-time"
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                data-testid="input-edit-end-time"
              />
            </div>
          </div>

          {/* Breaks Section */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="flex items-center gap-2">
                <Coffee className="h-4 w-4" />
                Breaks
              </Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addBreak}
                data-testid="button-add-break"
              >
                <Plus className="h-3 w-3 mr-1" />
                Add Break
              </Button>
            </div>
            
            {breaks.length > 0 && (
              <div className="space-y-2 p-3 border rounded-md bg-muted/30">
                {breaks.map((breakItem, index) => (
                  <div key={index} className="flex gap-2 items-center">
                    <div className="flex-1 grid grid-cols-2 gap-2">
                      <Input
                        type="time"
                        value={breakItem.startTime}
                        onChange={(e) => updateBreak(index, 'startTime', e.target.value)}
                        placeholder="Start"
                        data-testid={`input-edit-break-start-${index}`}
                      />
                      <Input
                        type="time"
                        value={breakItem.endTime}
                        onChange={(e) => updateBreak(index, 'endTime', e.target.value)}
                        placeholder="End"
                        data-testid={`input-edit-break-end-${index}`}
                      />
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeBreak(index)}
                      data-testid={`button-remove-break-${index}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {startTime && endTime && (
            <div className="p-3 bg-muted/50 rounded-md">
              <p className="text-sm text-muted-foreground">
                Calculated hours from time: <span className="font-medium text-foreground">{calculatedHours.toFixed(2)} hours</span>
              </p>
            </div>
          )}

          <Separator />
          
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="edit-regular-hours">Regular Hours</Label>
              <Input
                id="edit-regular-hours"
                type="number"
                step="0.01"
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
                step="0.01"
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
                step="0.01"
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
                step="0.01"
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
              step="0.01"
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
  );
}
