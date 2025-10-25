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
import { useQuery } from "@tanstack/react-query";
import type { Location } from "@shared/schema";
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
  
  // Fetch locations from admin settings
  const { data: locations = [] } = useQuery<Location[]>({
    queryKey: ["/api/locations"],
  });
  
  const [hourType, setHourType] = useState("");
  const [location, setLocation] = useState("");
  const [date, setDate] = useState("");
  const [manualHours, setManualHours] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [breaks, setBreaks] = useState<Break[]>([]);
  const [calculatedHours, setCalculatedHours] = useState(0);
  const [useTimeEntry, setUseTimeEntry] = useState(false);
  const [customPayRate, setCustomPayRate] = useState("");
  const [note, setNote] = useState("");
  
  // Check if user can use manual entry
  const canUseManualEntry = user?.isAdmin || user?.role === 'manager';

  useEffect(() => {
    if (entry) {
      setLocation(entry.location || defaultLocation || "");
      setDate(dateToInputString(entry.date));
      setStartTime(entry.startTime || "");
      setEndTime(entry.endTime || "");
      setBreaks(entry.breaks || []);
      setCustomPayRate(entry.customPayRate?.toString() || "");
      setNote(entry.note || "");
      
      // Determine if time entry is being used
      const hasTimeEntry = !!(entry.startTime && entry.endTime);
      setUseTimeEntry(hasTimeEntry);
      
      // Determine which hour type has non-zero hours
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
      
      // Set manual hours to the total (since we're now using a single input)
      if (!hasTimeEntry) {
        const total = hourValues[maxType as keyof typeof hourValues];
        setManualHours(total.toString());
      }
    }
  }, [entry, defaultLocation]);

  // Calculate hours whenever times or breaks change
  useEffect(() => {
    if (startTime && endTime && useTimeEntry) {
      const hours = calculateHours(startTime, endTime, breaks);
      setCalculatedHours(hours);
    }
  }, [startTime, endTime, breaks, useTimeEntry]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!entry) return;
    
    if (!hourType) {
      toast({
        title: "Error",
        description: "Please select an hour type (Regular, PTO, etc.)",
        variant: "destructive",
      });
      return;
    }
    
    let regularHours = "0";
    let ptoHours = "0";
    let wfhHours = "0";
    let eventHours = "0";
    let otherHours = "0";
    
    if (useTimeEntry) {
      // Time-based entry
      if (calculatedHours === 0) {
        toast({
          title: "Error",
          description: "Please enter start and end times",
          variant: "destructive",
        });
        return;
      }
      
      const hoursStr = calculatedHours.toFixed(2);
      if (hourType === 'regular') regularHours = hoursStr;
      else if (hourType === 'pto') ptoHours = hoursStr;
      else if (hourType === 'wfh') wfhHours = hoursStr;
      else if (hourType === 'event') eventHours = hoursStr;
      else if (hourType === 'other') otherHours = hoursStr;
    } else {
      // Manual entry
      const hours = parseFloat(manualHours);
      
      if (!manualHours || hours === 0) {
        toast({
          title: "Error",
          description: "Please enter hours",
          variant: "destructive",
        });
        return;
      }
      
      if (hourType === 'regular') regularHours = manualHours;
      else if (hourType === 'pto') ptoHours = manualHours;
      else if (hourType === 'wfh') wfhHours = manualHours;
      else if (hourType === 'event') eventHours = manualHours;
      else if (hourType === 'other') otherHours = manualHours;
    }
    
    // Check if note is required (when "Other" type is selected)
    if (hourType === "other" && !note.trim()) {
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
      regularHours,
      ptoHours,
      wfhHours,
      eventHours,
      otherHours,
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
                  {locations.map((loc) => (
                    <SelectItem key={loc.id} value={loc.name}>
                      {loc.name}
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

          {/* Time Entry Toggle (Admin/Manager only) */}
          {canUseManualEntry && (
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
          )}

          {useTimeEntry ? (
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
          ) : (
            <>
              {/* Manual Entry Fields */}
              <div className="space-y-4 p-4 border rounded-md bg-muted/30">
                <div className="flex items-center justify-between">
                  <Label className="font-semibold">Manual Entry</Label>
                  <span className="text-xs text-muted-foreground">Select type and enter hours</span>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="edit-manual-hour-type">Hour Type</Label>
                    <Select value={hourType} onValueChange={setHourType} required>
                      <SelectTrigger id="edit-manual-hour-type" data-testid="select-edit-manual-hour-type">
                        <SelectValue placeholder="Select type" />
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
                  <div className="space-y-2">
                    <Label htmlFor="edit-manual-hours">Hours</Label>
                    <Input
                      id="edit-manual-hours"
                      type="number"
                      step="0.01"
                      min="0"
                      value={manualHours}
                      onChange={(e) => setManualHours(e.target.value)}
                      placeholder="0.00"
                      data-testid="input-edit-manual-hours"
                      required
                    />
                  </div>
                </div>

                {/* Custom Pay Rate (Admin/Manager Only) */}
                {canUseManualEntry && (
                  <div className="space-y-2">
                    <Label htmlFor="edit-custom-pay-rate">
                      Custom Hourly Rate (Optional)
                    </Label>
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
              </div>
            </>
          )}

          {/* Note Field */}
          <div className="space-y-2">
            <Label htmlFor="edit-hours-note">
              Note
              {hourType === "other" && 
                <span className="text-destructive ml-1">*</span>
              }
              {hourType === "other" && 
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
