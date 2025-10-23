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
import { useToast } from "@/hooks/use-toast";
import { LOCATIONS } from "@shared/constants";
import { dateStringToLocal, dateToInputString } from "@/lib/dateUtils";
import { Separator } from "@/components/ui/separator";
import { Plus, Trash2, Coffee } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

const HOUR_TYPES = [
  { value: "regular", label: "Regular" },
  { value: "pto", label: "PTO" },
  { value: "wfh", label: "Work From Home" },
  { value: "event", label: "Events" },
  { value: "other", label: "Other" },
];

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
  customPayRate?: string | number | null;
  note?: string;
}

interface EditHoursDialogProps {
  entry: HoursEntry | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (entry: HoursEntry) => void;
  defaultLocation?: string;
  staffPayType?: string; // 'hourly' or 'salary'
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

export function EditHoursDialog({ entry, open, onOpenChange, onSave, defaultLocation, staffPayType }: EditHoursDialogProps) {
  const { toast } = useToast();
  const { user } = useAuth();
  const [hourType, setHourType] = useState("");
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
  const [useTimeEntry, setUseTimeEntry] = useState(false);
  const [customPayRate, setCustomPayRate] = useState("");
  const [note, setNote] = useState("");
  
  // Check if user can edit custom pay rate (only for hourly employees)
  const canEditCustomRate = (user?.isAdmin || user?.role === 'manager') && staffPayType === 'hourly';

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
      setCustomPayRate(entry.customPayRate?.toString() || "");
      setNote(entry.note || "");
      
      // Determine if time entry is being used
      const hasTimeEntry = !!(entry.startTime && entry.endTime);
      setUseTimeEntry(hasTimeEntry);
      
      // Determine which hour type has non-zero hours
      if (hasTimeEntry) {
        const hourValues = {
          regular: Number(entry.regularHours || 0),
          pto: Number(entry.ptoHours || 0),
          wfh: Number(entry.wfhHours || 0),
          event: Number(entry.eventHours || 0),
          other: Number(entry.otherHours || 0),
        };
        
        // Find the type with the highest value (assuming that's the intended type)
        const maxType = Object.entries(hourValues).reduce((a, b) => a[1] > b[1] ? a : b)[0];
        setHourType(maxType);
      }
    }
  }, [entry, defaultLocation]);

  // Calculate hours whenever times or breaks change
  useEffect(() => {
    if (startTime && endTime && useTimeEntry) {
      const hours = calculateHours(startTime, endTime, breaks);
      setCalculatedHours(hours);
      
      // Clear all hour buckets and only populate the selected type
      setRegularHours("0");
      setPtoHours("0");
      setWfhHours("0");
      setEventHours("0");
      setOtherHours("0");
      
      const hoursStr = hours.toFixed(2);
      if (hourType === 'regular') setRegularHours(hoursStr);
      else if (hourType === 'pto') setPtoHours(hoursStr);
      else if (hourType === 'wfh') setWfhHours(hoursStr);
      else if (hourType === 'event') setEventHours(hoursStr);
      else if (hourType === 'other') setOtherHours(hoursStr);
    }
  }, [startTime, endTime, breaks, hourType, useTimeEntry]);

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
    
    // If using time entry, validate hour type is selected
    if (useTimeEntry && !hourType) {
      toast({
        title: "Error",
        description: "Please select an hour type (Regular, PTO, etc.)",
        variant: "destructive",
      });
      return;
    }
    
    // Check if note is required (when "Other" hours > 0 or hourType is "other")
    const hasOtherHours = Number(otherHours || 0) > 0;
    const isOtherType = useTimeEntry && hourType === "other";
    if ((hasOtherHours || isOtherType) && !note.trim()) {
      toast({
        title: "Error",
        description: "Note is required when logging Other hours",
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
      startTime: useTimeEntry && startTime ? startTime : undefined,
      endTime: useTimeEntry && endTime ? endTime : undefined,
      breaks: useTimeEntry && breaks.length > 0 ? breaks : undefined,
      customPayRate: customPayRate ? customPayRate : null,
      note: note.trim() || undefined,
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

          {/* Time Entry Toggle */}
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="use-time-entry"
              checked={useTimeEntry}
              onChange={(e) => setUseTimeEntry(e.target.checked)}
              className="h-4 w-4"
              data-testid="checkbox-use-time-entry"
            />
            <Label htmlFor="use-time-entry" className="cursor-pointer">
              Use start/end times instead of manual hours
            </Label>
          </div>

          {useTimeEntry && (
            <>
              <div className="space-y-2">
                <Label htmlFor="edit-hour-type">Hour Type</Label>
                <Select value={hourType} onValueChange={setHourType} required>
                  <SelectTrigger id="edit-hour-type" data-testid="select-edit-hour-type">
                    <SelectValue placeholder="Select hour type" />
                  </SelectTrigger>
                  <SelectContent>
                    {HOUR_TYPES.map((type) => (
                      <SelectItem key={type.value} value={type.value}>
                        {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-start-time">Start Time</Label>
                  <Input
                    id="edit-start-time"
                    type="time"
                    step="900"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    data-testid="input-edit-start-time"
                    required={useTimeEntry}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-end-time">End Time</Label>
                  <Input
                    id="edit-end-time"
                    type="time"
                    step="900"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    data-testid="input-edit-end-time"
                    required={useTimeEntry}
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
                            step="900"
                            value={breakItem.startTime}
                            onChange={(e) => updateBreak(index, 'startTime', e.target.value)}
                            placeholder="Start"
                            data-testid={`input-edit-break-start-${index}`}
                          />
                          <Input
                            type="time"
                            step="900"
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
            </>
          )}

          {!useTimeEntry && (
            <>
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
            </>
          )}
          
          {/* Custom Pay Rate (Admin/Manager Only) */}
          {canEditCustomRate && (
            <div className="space-y-2 p-4 border rounded-lg bg-muted/30">
              <div className="flex items-center justify-between">
                <Label htmlFor="edit-custom-pay-rate" className="font-semibold">
                  Custom Hourly Rate (Optional)
                </Label>
                <span className="text-xs text-muted-foreground">Admin/Manager Only</span>
              </div>
              <Input
                id="edit-custom-pay-rate"
                type="number"
                step="0.01"
                min="0"
                placeholder="Leave empty to use staff's default rate"
                value={customPayRate}
                onChange={(e) => setCustomPayRate(e.target.value)}
                data-testid="input-edit-custom-pay-rate"
              />
              <p className="text-xs text-muted-foreground">
                Set a special hourly rate for this entry. If left empty, the staff member's default rate will be used.
              </p>
            </div>
          )}

          {/* Note Field */}
          <div className="space-y-2">
            <Label htmlFor="edit-hours-note">
              Note
              {((Number(otherHours || 0) > 0) || (useTimeEntry && hourType === "other")) && 
                <span className="text-destructive ml-1">*</span>
              }
              {((Number(otherHours || 0) > 0) || (useTimeEntry && hourType === "other")) && 
                <span className="text-xs text-muted-foreground ml-1">(required for Other hours)</span>
              }
            </Label>
            <Textarea
              id="edit-hours-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Optional note..."
              data-testid="textarea-edit-hours-note"
              rows={3}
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
