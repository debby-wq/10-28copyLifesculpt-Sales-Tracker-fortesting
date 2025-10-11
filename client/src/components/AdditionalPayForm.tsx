import { useState } from "react";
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
import { Wallet, Plus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const PAY_TYPES = [
  { value: "bonus", label: "Bonus" },
  { value: "reimbursement", label: "Reimbursement" },
  { value: "adjustment", label: "Adjustment" },
  { value: "other", label: "Other" },
];

interface AdditionalPayEntry {
  id: string;
  date: Date;
  amount: number;
  category: string;
  description?: string;
}

interface AdditionalPayFormProps {
  onAddEntry: (entry: AdditionalPayEntry) => void;
}

export function AdditionalPayForm({ onAddEntry }: AdditionalPayFormProps) {
  const { toast } = useToast();
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [amount, setAmount] = useState("");
  const [payType, setPayType] = useState("");
  const [description, setDescription] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const selectedType = PAY_TYPES.find(t => t.value === payType);
    
    const newEntry: AdditionalPayEntry = {
      id: `addpay-${Date.now()}`,
      date: new Date(date),
      amount: parseFloat(amount) || 0,
      category: selectedType?.label || payType,
      description: description.trim() || undefined,
    };
    
    onAddEntry(newEntry);
    
    toast({
      title: "Additional Pay Added",
      description: `$${amount} ${selectedType?.label || payType} recorded.`,
    });
    
    setDate(new Date().toISOString().split('T')[0]);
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
          <div className="space-y-2">
            <Label htmlFor="additional-date">Date</Label>
            <Input
              id="additional-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              data-testid="input-additional-date"
              required
            />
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
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="pay-type">Type</Label>
              <Select value={payType} onValueChange={setPayType} required>
                <SelectTrigger id="pay-type" data-testid="select-pay-type">
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  {PAY_TYPES.map((type) => (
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
              required
            />
          </div>
          <Button type="submit" className="w-full" data-testid="button-add-additional-pay">
            <Plus className="h-4 w-4 mr-2" />
            Add Additional Pay
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
