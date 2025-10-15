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
import { Clock, Plus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { LOCATIONS } from "@shared/constants";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";

const HOUR_TYPES = [
  { value: "regular", label: "Regular" },
  { value: "pto", label: "PTO" },
  { value: "wfh", label: "Work From Home" },
  { value: "event", label: "Events" },
  { value: "other", label: "Other" },
];

interface HoursEntryFormProps {
  disabled?: boolean;
  defaultLocation?: string;
  staffId?: string;
}

export function HoursEntryForm({ disabled = false, defaultLocation, staffId }: HoursEntryFormProps) {
  const { toast } = useToast();
  const [hours, setHours] = useState("");
  const [hourType, setHourType] = useState("");
  const [location, setLocation] = useState(defaultLocation || "");
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);

  // Update location when defaultLocation changes
  useEffect(() => {
    setLocation(defaultLocation ?? "");
  }, [defaultLocation]);

  const createHoursMutation = useMutation({
    mutationFn: async (data: any) => {
      return await apiRequest("POST", "/api/hours-entries", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/hours-entries"] });
      toast({
        title: "Hours Logged",
        description: `${hours} hours recorded successfully at ${location}.`,
      });
      setLocation(defaultLocation || "");
      setHours("");
      setHourType("");
      setDate(new Date().toISOString().split('T')[0]);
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

    // Transform single hours/hourType into the schema format
    const hoursData = {
      staffId,
      date,
      location,
      regularHours: hourType === "regular" ? hours : "0",
      ptoHours: hourType === "pto" ? hours : "0",
      wfhHours: hourType === "wfh" ? hours : "0",
      eventHours: hourType === "event" ? hours : "0",
      otherHours: hourType === "other" ? hours : "0",
    };

    createHoursMutation.mutate(hoursData);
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
              <Label htmlFor="hours">Hours</Label>
              <Input
                id="hours"
                type="number"
                step="0.5"
                placeholder="8.0"
                value={hours}
                onChange={(e) => setHours(e.target.value)}
                data-testid="input-hours"
                disabled={disabled}
                required
              />
            </div>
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
