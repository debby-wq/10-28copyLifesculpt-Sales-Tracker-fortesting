import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { Clock, Plus, Trash2, Coffee } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { LOCATIONS } from "@shared/constants";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Separator } from "@/components/ui/separator";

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

interface HoursEntryFormProps {
  disabled?: boolean;
  defaultLocation?: string;
  staffId?: string;
  isAdmin?: boolean;
  isManager?: boolean;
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

export function HoursEntryForm({ disabled = false, defaultLocation, staffId, isAdmin = false, isManager = false }: HoursEntryFormProps) {
  const { toast } = useToast();
  const [hourType, setHourType] = useState("");
  const [location, setLocation] = useState(defaultLocation || "");
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [breaks, setBreaks] = useState<Break[]>([]);
  const [calculatedHours, setCalculatedHours] = useState(0);
  
  // Manual entry mode (admin/manager only)
  const [useManualEntry, setUseManualEntry] = useState(false);
  const [regularHours, setRegularHours] = useState("");
  const [ptoHours, setPtoHours] = useState("");
  const [wfhHours, setWfhHours] = useState("");
  const [eventHours, setEventHours] = useState("");
  const [otherHours, setOtherHours] = useState("");
  
  // Note field (optional, required when "Other" type is selected)
  const [note, setNote] = useState("");
  
  const canUseManualEntry = isAdmin || isManager;

  // Update location when defaultLocation changes
  useEffect(() => {
    setLocation(defaultLocation ?? "");
  }, [defaultLocation]);

  // Calculate hours whenever times or breaks change
  useEffect(() => {
    const hours = calculateHours(startTime, endTime, breaks);
    setCalculatedHours(hours);
  }, [startTime, endTime, breaks]);

  const createHoursMutation = useMutation({
    mutationFn: async (data: any) => {
      return await apiRequest("POST", "/api/hours-entries", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/hours-entries"] });
      const totalHours = useManualEntry 
        ? (parseFloat(regularHours) || 0) + (parseFloat(ptoHours) || 0) + (parseFloat(wfhHours) || 0) + (parseFloat(eventHours) || 0) + (parseFloat(otherHours) || 0)
        : calculatedHours;
      toast({
        title: "Hours Logged",
        description: `${totalHours.toFixed(2)} hours recorded successfully at ${location}.`,
      });
      setLocation(defaultLocation || "");
      setHourType("");
      setDate(new Date().toISOString().split('T')[0]);
      setStartTime("");
      setEndTime("");
      setBreaks([]);
      setCalculatedHours(0);
      setRegularHours("");
      setPtoHours("");
      setWfhHours("");
      setEventHours("");
      setOtherHours("");
      setNote("");
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to log hours",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!staffId) {
      toast({
        title: "Error",
        description: "No staff member selected",
        variant: "destructive",
      });
      return;
    }

    let hoursData;

    if (useManualEntry) {
      // Manual entry mode - validate at least one hour type is entered
      const totalHours = 
        (parseFloat(regularHours) || 0) +
        (parseFloat(ptoHours) || 0) +
        (parseFloat(wfhHours) || 0) +
        (parseFloat(eventHours) || 0) +
        (parseFloat(otherHours) || 0);

      if (totalHours === 0) {
        toast({
          title: "Error",
          description: "Please enter hours for at least one type",
          variant: "destructive",
        });
        return;
      }

      // Check if note is required (when "Other" hours > 0)
      const hasOtherHours = (parseFloat(otherHours) || 0) > 0;
      if (hasOtherHours && !note.trim()) {
        toast({
          title: "Error",
          description: "Note is required when logging Other hours",
          variant: "destructive",
        });
        return;
      }

      hoursData = {
        staffId,
        date,
        location,
        regularHours: regularHours || "0",
        ptoHours: ptoHours || "0",
        wfhHours: wfhHours || "0",
        eventHours: eventHours || "0",
        otherHours: otherHours || "0",
        note: note.trim() || undefined,
      };
    } else {
      // Time-based entry mode
      if (calculatedHours === 0) {
        toast({
          title: "Error",
          description: "Please enter start and end times",
          variant: "destructive",
        });
        return;
      }

      if (!hourType) {
        toast({
          title: "Error",
          description: "Please select an hour type (Regular, PTO, etc.)",
          variant: "destructive",
        });
        return;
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

      hoursData = {
        staffId,
        date,
        location,
        regularHours: hourType === "regular" ? calculatedHours.toFixed(2) : "0",
        ptoHours: hourType === "pto" ? calculatedHours.toFixed(2) : "0",
        wfhHours: hourType === "wfh" ? calculatedHours.toFixed(2) : "0",
        eventHours: hourType === "event" ? calculatedHours.toFixed(2) : "0",
        otherHours: hourType === "other" ? calculatedHours.toFixed(2) : "0",
        startTime,
        endTime,
        breaks: breaks.length > 0 ? breaks : undefined,
        note: note.trim() || undefined,
      };
    }

    createHoursMutation.mutate(hoursData);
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
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Clock className="h-5 w-5" />
          Log Hours
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {disabled && (
            <div className="text-sm text-muted-foreground bg-muted/50 p-3 rounded-md">
              Viewing historical payroll period - form is read-only
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="hours-location">Location</Label>
              <Select value={location} onValueChange={setLocation} disabled={disabled} required>
                <SelectTrigger id="hours-location" data-testid="select-hours-location">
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
              <Label htmlFor="date">Date</Label>
              <Input
                id="date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                data-testid="input-date"
                disabled={disabled}
                required
              />
            </div>
          </div>

          {/* Manual Entry Toggle (Admin/Manager only) */}
          {canUseManualEntry && (
            <div className="flex items-center justify-between p-3 bg-muted/30 rounded-md border">
              <div className="flex flex-col">
                <Label className="text-sm font-semibold">Manual Entry Mode</Label>
                <span className="text-xs text-muted-foreground">Enter hours directly without time tracking (Admin/Manager only)</span>
              </div>
              <Button
                type="button"
                variant={useManualEntry ? "default" : "outline"}
                size="sm"
                onClick={() => setUseManualEntry(!useManualEntry)}
                disabled={disabled}
                data-testid="button-toggle-manual-entry"
              >
                {useManualEntry ? "Manual Entry" : "Time-Based Entry"}
              </Button>
            </div>
          )}

          {!useManualEntry ? (
            <>
              {/* Time-based Entry Fields */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="start-time">Start Time</Label>
                  <Input
                    id="start-time"
                    type="time"
                    step="900"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    data-testid="input-start-time"
                    disabled={disabled}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="end-time">End Time</Label>
                  <Input
                    id="end-time"
                    type="time"
                    step="900"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    data-testid="input-end-time"
                    disabled={disabled}
                    required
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
                    disabled={disabled}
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
                            disabled={disabled}
                            data-testid={`input-break-start-${index}`}
                          />
                          <Input
                            type="time"
                            step="900"
                            value={breakItem.endTime}
                            onChange={(e) => updateBreak(index, 'endTime', e.target.value)}
                            placeholder="End"
                            disabled={disabled}
                            data-testid={`input-break-end-${index}`}
                          />
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => removeBreak(index)}
                          disabled={disabled}
                          data-testid={`button-remove-break-${index}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <Separator />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="hour-type">Type</Label>
                  <Select value={hourType} onValueChange={setHourType} disabled={disabled} required>
                    <SelectTrigger id="hour-type" data-testid="select-hour-type">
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
                  <Label>Calculated Hours</Label>
                  <div className="h-9 px-3 py-2 border rounded-md bg-muted/50 flex items-center font-medium" data-testid="text-calculated-hours">
                    {calculatedHours.toFixed(2)} hours
                  </div>
                </div>
              </div>
            </>
          ) : (
            <>
              {/* Manual Entry Fields */}
              <div className="space-y-4 p-4 border rounded-md bg-muted/30">
                <div className="flex items-center justify-between">
                  <Label className="font-semibold">Enter Hours by Type</Label>
                  <span className="text-xs text-muted-foreground">Enter hours for each category</span>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="manual-regular">Regular Hours</Label>
                    <Input
                      id="manual-regular"
                      type="number"
                      step="0.01"
                      min="0"
                      value={regularHours}
                      onChange={(e) => setRegularHours(e.target.value)}
                      placeholder="0.00"
                      disabled={disabled}
                      data-testid="input-manual-regular"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="manual-pto">PTO Hours</Label>
                    <Input
                      id="manual-pto"
                      type="number"
                      step="0.01"
                      min="0"
                      value={ptoHours}
                      onChange={(e) => setPtoHours(e.target.value)}
                      placeholder="0.00"
                      disabled={disabled}
                      data-testid="input-manual-pto"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="manual-wfh">Work From Home Hours</Label>
                    <Input
                      id="manual-wfh"
                      type="number"
                      step="0.01"
                      min="0"
                      value={wfhHours}
                      onChange={(e) => setWfhHours(e.target.value)}
                      placeholder="0.00"
                      disabled={disabled}
                      data-testid="input-manual-wfh"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="manual-event">Event Hours</Label>
                    <Input
                      id="manual-event"
                      type="number"
                      step="0.01"
                      min="0"
                      value={eventHours}
                      onChange={(e) => setEventHours(e.target.value)}
                      placeholder="0.00"
                      disabled={disabled}
                      data-testid="input-manual-event"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="manual-other">Other Hours</Label>
                    <Input
                      id="manual-other"
                      type="number"
                      step="0.01"
                      min="0"
                      value={otherHours}
                      onChange={(e) => setOtherHours(e.target.value)}
                      placeholder="0.00"
                      disabled={disabled}
                      data-testid="input-manual-other"
                    />
                  </div>
                </div>
                
                <div className="pt-2 border-t">
                  <div className="flex items-center justify-between">
                    <Label className="font-semibold">Total Hours</Label>
                    <div className="h-9 px-3 py-2 border rounded-md bg-background flex items-center font-medium" data-testid="text-manual-total">
                      {((parseFloat(regularHours) || 0) + (parseFloat(ptoHours) || 0) + (parseFloat(wfhHours) || 0) + (parseFloat(eventHours) || 0) + (parseFloat(otherHours) || 0)).toFixed(2)} hours
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Note Field */}
          <div className="space-y-2">
            <Label htmlFor="hours-note">
              Note
              {((useManualEntry && (parseFloat(otherHours) || 0) > 0) || (!useManualEntry && hourType === "other")) && 
                <span className="text-destructive ml-1">*</span>
              }
              {((useManualEntry && (parseFloat(otherHours) || 0) > 0) || (!useManualEntry && hourType === "other")) && 
                <span className="text-xs text-muted-foreground ml-1">(required for Other hours)</span>
              }
            </Label>
            <Textarea
              id="hours-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Optional note..."
              disabled={disabled}
              data-testid="textarea-hours-note"
              rows={3}
            />
          </div>

          <Button 
            type="submit" 
            className="w-full" 
            data-testid="button-add-hours" 
            disabled={disabled || createHoursMutation.isPending}
          >
            <Plus className="h-4 w-4 mr-2" />
            {createHoursMutation.isPending ? "Adding..." : "Add Hours"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
