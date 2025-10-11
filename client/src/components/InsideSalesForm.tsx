import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ShoppingCart, Plus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface InsideSaleEntry {
  id: string;
  date: Date;
  amount: number;
  description?: string;
}

interface InsideSalesFormProps {
  onAddEntry: (entry: InsideSaleEntry) => void;
}

export function InsideSalesForm({ onAddEntry }: InsideSalesFormProps) {
  const { toast } = useToast();
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const newEntry: InsideSaleEntry = {
      id: `inside-${Date.now()}`,
      date: new Date(date),
      amount: parseFloat(amount) || 0,
      description: description.trim() || undefined,
    };
    
    onAddEntry(newEntry);
    
    toast({
      title: "Inside Sale Added",
      description: `$${amount} inside sale recorded. Commission: $30`,
    });
    
    setDate(new Date().toISOString().split('T')[0]);
    setAmount("");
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
          <div className="space-y-2">
            <Label htmlFor="inside-date">Date</Label>
            <Input
              id="inside-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              data-testid="input-inside-date"
              required
            />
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
              required
            />
            <p className="text-xs text-muted-foreground">Commission: $30 per entry (calculated automatically)</p>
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
            />
          </div>
          <Button type="submit" className="w-full" data-testid="button-add-inside-sale">
            <Plus className="h-4 w-4 mr-2" />
            Add Inside Sale
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
