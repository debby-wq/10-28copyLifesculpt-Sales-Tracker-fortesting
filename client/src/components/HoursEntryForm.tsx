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
import { Clock, Plus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { LOCATIONS } from "@shared/constants";

const HOUR_TYPES = [
  { value: "regular", label: "Regular" },
  { value: "pto", label: "PTO" },
  { value: "wfh", label: "Work From Home" },
  { value: "events", label: "Events" },
  { value: "other", label: "Other" },
];

interface HoursEntryFormProps {
  disabled?: boolean;
  defaultLocation?: string;
}

export function HoursEntryForm({ disabled = false, defaultLocation }: HoursEntryFormProps) {
  const { toast } = useToast();
  const [hours, setHours] = useState("");
  const [hourType, setHourType] = useState("");
  const [location, setLocation] = useState(defaultLocation || "");
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState("");

  // Update location when defaultLocation changes
  useEffect(() => {
    setLocation(defaultLocation ?? "");
  }, [defaultLocation]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log("Hours entry:", { hours, hourType, location, date, notes });
    toast({
      title: "Hours Logged",
      description: `${hours} hours recorded successfully at ${location}.`,
    });
    setLocation(defaultLocation || "");
    setHours("");
    setHourType("");
    setDate(new Date().toISOString().split('T')[0]);
    setNotes("");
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
          <div className="space-y-2">
            <Label htmlFor="hours-notes">Notes</Label>
            <Textarea
              id="hours-notes"
              placeholder="Add any notes..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              data-testid="input-hours-notes"
              disabled={disabled}
            />
          </div>
          <Button type="submit" className="w-full" data-testid="button-add-hours" disabled={disabled}>
            <Plus className="h-4 w-4 mr-2" />
            Add Hours
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
