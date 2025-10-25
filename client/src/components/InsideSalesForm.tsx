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
import { ShoppingCart, Plus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import type { Location } from "@shared/schema";
import { getTodayInputString, dateStringToLocal } from "@/lib/dateUtils";

interface InsideSaleEntry {
  id: string;
  location: string;
  date: Date | string;
  amount: number;
  commission: number;
  description?: string;
}

interface InsideSalesFormProps {
  onAddEntry: (entry: InsideSaleEntry) => void;
  disabled?: boolean;
  defaultLocation?: string;
  periodStart?: string;
  periodEnd?: string;
}

export function InsideSalesForm({ onAddEntry, disabled = false, defaultLocation, periodStart, periodEnd }: InsideSalesFormProps) {
  const { toast } = useToast();
  
  // Fetch locations from admin settings
  const { data: locations = [] } = useQuery<Location[]>({
    queryKey: ["/api/locations"],
  });
  
  const [location, setLocation] = useState(defaultLocation || "");
  const [date, setDate] = useState(getTodayInputString());
  const [amount, setAmount] = useState("");
  const [commission, setCommission] = useState("30");
  const [description, setDescription] = useState("");

  // Update location when defaultLocation changes
  useEffect(() => {
    setLocation(defaultLocation ?? "");
  }, [defaultLocation]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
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
    
    const commissionAmount = parseFloat(commission) || 30;
    
    const newEntry: InsideSaleEntry = {
      id: `inside-${Date.now()}`,
      location,
      date: date, // Send as YYYY-MM-DD string to avoid timezone issues
      amount: parseFloat(amount) || 0,
      commission: commissionAmount,
      description: description.trim() || undefined,
    };
    
    onAddEntry(newEntry);
    
    toast({
      title: "Inside Sale Added",
      description: `$${amount} inside sale recorded at ${location}. Commission: $${commissionAmount.toFixed(2)}`,
    });
    
    setLocation(defaultLocation || "");
    setDate(getTodayInputString());
    setAmount("");
    setCommission("30");
    setDescription("");
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ShoppingCart className="h-5 w-5" />
          Inside Sale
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
              <Label htmlFor="inside-location">Location</Label>
              <Select value={location} onValueChange={setLocation} disabled={disabled} required>
                <SelectTrigger id="inside-location" data-testid="select-inside-location">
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
              <Label htmlFor="inside-date">Date</Label>
              <Input
                id="inside-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                data-testid="input-inside-date"
                disabled={disabled}
                required
              />
            </div>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="inside-amount">Sale Amount</Label>
            <Input
              id="inside-amount"
              type="number"
              step="0.01"
              placeholder="500.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              data-testid="input-inside-amount"
              disabled={disabled}
              required
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="inside-commission">Commission</Label>
            <Input
              id="inside-commission"
              type="number"
              step="0.01"
              placeholder="30.00"
              value={commission}
              onChange={(e) => setCommission(e.target.value)}
              data-testid="input-inside-commission"
              disabled={disabled}
              required
            />
            <p className="text-xs text-muted-foreground">Usually $30, but can be customized per entry</p>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="inside-description">Description</Label>
            <Textarea
              id="inside-description"
              placeholder="Describe the inside sale..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              data-testid="input-inside-description"
              disabled={disabled}
            />
          </div>
          <Button type="submit" className="w-full" data-testid="button-add-inside-sale" disabled={disabled}>
            <Plus className="h-4 w-4 mr-2" />
            Add Inside Sale
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
