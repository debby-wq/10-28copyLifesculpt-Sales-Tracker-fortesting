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
import { useMutation, useQuery } from "@tanstack/react-query";
import type { Location } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Separator } from "@/components/ui/separator";
import { getTodayInputString } from "@/lib/dateUtils";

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
  periodStart?: string;
  periodEnd?: string;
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

export function HoursEntryForm({ disabled = false, defaultLocation, staffId, isAdmin = false, isManager = false, periodStart, periodEnd }: HoursEntryFormProps) {
  const { toast } = useToast();
  
  // Fetch locations from admin settings
  const { data: locations = [] } = useQuery<Location[]>({
    queryKey: ["/api/locations"],
  });
  
  const [hourType, setHourType] = useState("");
  const [location, setLocation] = useState(defaultLocation || "");
  const [date, setDate] = useState(getTodayInputString());
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [breaks, setBreaks] = useState<Break[]>([]);
  const [calculatedHours, setCalculatedHours] = useState(0);
  
  // Manual entry mode (admin/manager only)
  const [useManualEntry, setUseManualEntry] = useState(false);
  const [manualHours, setManualHours] = useState("");
  const [customPayRate, setCustomPayRate] = useState("");
  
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
        ? (parseFloat(manualHours) || 0)
        : calculatedHours;
      toast({
        title: "Hours Logged",
        description: `${totalHours.toFixed(2)} hours recorded successfully at ${location}.`,
      });
      setLocation(defaultLocation || "");
      setHourType("");
      setDate(getTodayInputString());
      setStartTime("");
      setEndTime("");
      setBreaks([]);
      setCalculatedHours(0);
      setManualHours("");
      setCustomPayRate("");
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

    // Validate date is within payroll period
    if (periodStart && periodEnd) {
      if (date < periodStart || date > periodEnd) {
        toast({
          title: "Date Outside Payroll Period",
          description: `Please select a date between ${periodStart} and ${periodEnd}`,
          variant: "destructive",
        });
        return;
      }
    }

    if (!hourType) {
      toast({
        title: "Error",
        description: "Please select an hour type (Regular, PTO, etc.)",
        variant: "destructive",
      });
      return;
    }

    let hoursData;

    if (useManualEntry) {
      // Manual entry mode - validate hours entered
      const hours = parseFloat(manualHours);

      if (!manualHours || hours === 0) {
        toast({
          title: "Error",
          description: "Please enter hours",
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
        regularHours: hourType === "regular" ? manualHours : "0",
        ptoHours: hourType === "pto" ? manualHours : "0",
        wfhHours: hourType === "wfh" ? manualHours : "0",
        eventHours: hourType === "event" ? manualHours : "0",
        otherHours: hourType === "other" ? manualHours : "0",
        customPayRate: customPayRate || undefined,
        note: note.trim() || undefined,
        // Explicitly exclude time-based fields in manual entry mode
        startTime: undefined,
        endTime: undefined,
        breaks: undefined,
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
                  {locations.map((loc) => (
                    <SelectItem key={loc.id} value={loc.name}>
                      {loc.name}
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
                  <Label className="font-semibold">Manual Entry</Label>
                  <span className="text-xs text-muted-foreground">Select type and enter hours</span>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="manual-hour-type">Hour Type</Label>
                    <Select value={hourType} onValueChange={setHourType} disabled={disabled} required>
                      <SelectTrigger id="manual-hour-type" data-testid="select-manual-hour-type">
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
                    <Label htmlFor="manual-hours">Hours</Label>
                    <Input
                      id="manual-hours"
                      type="number"
                      step="0.01"
                      min="0"
                      value={manualHours}
                      onChange={(e) => setManualHours(e.target.value)}
                      placeholder="0.00"
                      disabled={disabled}
                      data-testid="input-manual-hours"
                      required
                    />
                  </div>
                </div>

                {/* Custom Pay Rate (Admin/Manager Only) */}
                <div className="space-y-2">
                  <Label htmlFor="custom-pay-rate">
                    Custom Hourly Rate (Optional)
                  </Label>
                  <Input
                    id="custom-pay-rate"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="Leave empty to use staff's default rate"
                    value={customPayRate}
                    onChange={(e) => setCustomPayRate(e.target.value)}
                    disabled={disabled}
                    data-testid="input-custom-pay-rate"
                  />
                  <p className="text-xs text-muted-foreground">
                    Set a special hourly rate for this entry. If left empty, the staff member's default rate will be used.
                  </p>
                </div>
              </div>
            </>
          )}

          {/* Note Field */}
          <div className="space-y-2">
            <Label htmlFor="hours-note">
              Note
              {hourType === "other" && 
                <span className="text-destructive ml-1">*</span>
              }
              {hourType === "other" && 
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
