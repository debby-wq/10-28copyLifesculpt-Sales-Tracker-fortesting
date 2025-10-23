import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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

export function HoursEntryForm({ disabled = false, defaultLocation, staffId }: HoursEntryFormProps) {
  const { toast } = useToast();
  const [hourType, setHourType] = useState("");
  const [location, setLocation] = useState(defaultLocation || "");
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [breaks, setBreaks] = useState<Break[]>([]);
  const [calculatedHours, setCalculatedHours] = useState(0);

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
      toast({
        title: "Hours Logged",
        description: `${calculatedHours.toFixed(2)} hours recorded successfully at ${location}.`,
      });
      setLocation(defaultLocation || "");
      setHourType("");
      setDate(new Date().toISOString().split('T')[0]);
      setStartTime("");
      setEndTime("");
      setBreaks([]);
      setCalculatedHours(0);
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

    // Transform single hours/hourType into the schema format
    const hoursData = {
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
    };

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
