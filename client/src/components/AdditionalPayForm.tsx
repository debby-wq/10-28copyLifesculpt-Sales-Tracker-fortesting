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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Wallet, Plus, PlusCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import type { Location } from "@shared/schema";
import { getTodayInputString, dateStringToLocal } from "@/lib/dateUtils";

const DEFAULT_PAY_TYPES = [
  { value: "bonus", label: "Bonus" },
  { value: "reimbursement", label: "Reimbursement" },
  { value: "adjustment", label: "Adjustment" },
  { value: "other", label: "Other" },
];

interface AdditionalPayEntry {
  id: string;
  location: string;
  date: Date | string;
  amount: number;
  category: string;
  description?: string;
}

interface AdditionalPayFormProps {
  onAddEntry: (entry: AdditionalPayEntry) => void;
  customPayTypes: string[];
  onAddCustomType: (type: string) => void;
  disabled?: boolean;
  defaultLocation?: string;
  periodStart?: string;
  periodEnd?: string;
}

export function AdditionalPayForm({ onAddEntry, customPayTypes, onAddCustomType, disabled = false, defaultLocation, periodStart, periodEnd }: AdditionalPayFormProps) {
  const { toast } = useToast();
  
  // Fetch locations from admin settings
  const { data: locations = [] } = useQuery<Location[]>({
    queryKey: ["/api/locations"],
  });
  
  const [location, setLocation] = useState(defaultLocation || "");
  const [date, setDate] = useState(getTodayInputString());
  const [amount, setAmount] = useState("");
  const [payType, setPayType] = useState("");
  const [description, setDescription] = useState("");

  // Update location when defaultLocation changes
  useEffect(() => {
    setLocation(defaultLocation ?? "");
  }, [defaultLocation]);
  
  // Add custom type dialog state
  const [showAddTypeDialog, setShowAddTypeDialog] = useState(false);
  const [newTypeName, setNewTypeName] = useState("");
  
  // Combine default and custom types
  const allPayTypes = [
    ...DEFAULT_PAY_TYPES,
    ...customPayTypes.map(type => ({ value: type.toLowerCase().replace(/\s+/g, '-'), label: type }))
  ];

  const handleAddCustomType = (e: React.FormEvent) => {
    e.preventDefault();
    if (newTypeName.trim()) {
      onAddCustomType(newTypeName.trim());
      toast({
        title: "Type Added",
        description: `"${newTypeName}" has been added to pay types.`,
      });
      setNewTypeName("");
      setShowAddTypeDialog(false);
    }
  };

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
    
    const selectedType = allPayTypes.find(t => t.value === payType);
    
    const newEntry: AdditionalPayEntry = {
      id: `addpay-${Date.now()}`,
      location,
      date: date, // Send as YYYY-MM-DD string to avoid timezone issues
      amount: parseFloat(amount) || 0,
      category: selectedType?.label || payType,
      description: description.trim() || undefined,
    };
    
    onAddEntry(newEntry);
    
    toast({
      title: "Additional Pay Added",
      description: `$${amount} ${selectedType?.label || payType} recorded at ${location}.`,
    });
    
    setLocation(defaultLocation || "");
    setDate(getTodayInputString());
    setAmount("");
    setPayType("");
    setDescription("");
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Wallet className="h-5 w-5" />
          Additional Pay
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
              <Label htmlFor="additional-location">Location</Label>
              <Select value={location} onValueChange={setLocation} disabled={disabled} required>
                <SelectTrigger id="additional-location" data-testid="select-additional-location">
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
              <Label htmlFor="additional-date">Date</Label>
              <Input
                id="additional-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                data-testid="input-additional-date"
                disabled={disabled}
                required
              />
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="additional-amount">Amount</Label>
              <Input
                id="additional-amount"
                type="number"
                step="0.01"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                data-testid="input-additional-amount"
                disabled={disabled}
                required
              />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="pay-type">Type</Label>
                <Dialog open={showAddTypeDialog} onOpenChange={setShowAddTypeDialog}>
                  <DialogTrigger asChild>
                    <Button 
                      type="button" 
                      variant="ghost" 
                      size="sm" 
                      className="h-auto p-1 text-xs"
                      data-testid="button-add-custom-type"
                      disabled={disabled}
                    >
                      <PlusCircle className="h-3 w-3 mr-1" />
                      Add Type
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Add Custom Pay Type</DialogTitle>
                      <DialogDescription>
                        Create a new pay type for additional pay entries.
                      </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleAddCustomType} className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="new-type-name">Type Name</Label>
                        <Input
                          id="new-type-name"
                          value={newTypeName}
                          onChange={(e) => setNewTypeName(e.target.value)}
                          placeholder="e.g., Commission, Training Pay"
                          data-testid="input-new-type-name"
                          required
                        />
                      </div>
                      <div className="flex justify-end gap-2">
                        <Button 
                          type="button" 
                          variant="outline" 
                          onClick={() => setShowAddTypeDialog(false)}
                          data-testid="button-cancel-add-type"
                        >
                          Cancel
                        </Button>
                        <Button type="submit" data-testid="button-save-new-type">
                          Add Type
                        </Button>
                      </div>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>
              <Select value={payType} onValueChange={setPayType} disabled={disabled} required>
                <SelectTrigger id="pay-type" data-testid="select-pay-type">
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  {allPayTypes.map((type) => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="additional-description">Description</Label>
            <Textarea
              id="additional-description"
              placeholder="Describe the additional pay..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              data-testid="input-additional-description"
              disabled={disabled}
              required
            />
          </div>
          <Button type="submit" className="w-full" data-testid="button-add-additional-pay" disabled={disabled}>
            <Plus className="h-4 w-4 mr-2" />
            Add Additional Pay
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
