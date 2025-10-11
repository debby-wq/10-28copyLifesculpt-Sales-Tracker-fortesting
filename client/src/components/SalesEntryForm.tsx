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
import { DollarSign, Plus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface SalesEntryFormProps {
  locations: string[];
}

export function SalesEntryForm({ locations }: SalesEntryFormProps) {
  const { toast } = useToast();
  const [saleAmount, setSaleAmount] = useState("");
  const [tips, setTips] = useState("");
  const [location, setLocation] = useState("");
  const [notes, setNotes] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log("Sale entry:", { saleAmount, tips, location, notes });
    toast({
      title: "Sale Added",
      description: `Sale of $${saleAmount} recorded successfully.`,
    });
    setSaleAmount("");
    setTips("");
    setNotes("");
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <DollarSign className="h-5 w-5" />
          Log Sale
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="sale-amount">Sale Amount</Label>
              <Input
                id="sale-amount"
                type="number"
                step="0.01"
                placeholder="0.00"
                value={saleAmount}
                onChange={(e) => setSaleAmount(e.target.value)}
                data-testid="input-sale-amount"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="tips">Tips</Label>
              <Input
                id="tips"
                type="number"
                step="0.01"
                placeholder="0.00"
                value={tips}
                onChange={(e) => setTips(e.target.value)}
                data-testid="input-tips"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="location">Location</Label>
            <Select value={location} onValueChange={setLocation} required>
              <SelectTrigger id="location" data-testid="select-location">
                <SelectValue placeholder="Select location" />
              </SelectTrigger>
              <SelectContent>
                {locations.map((loc) => (
                  <SelectItem key={loc} value={loc}>
                    {loc}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              placeholder="Add any notes about this sale..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              data-testid="input-notes"
            />
          </div>
          <Button type="submit" className="w-full" data-testid="button-add-sale">
            <Plus className="h-4 w-4 mr-2" />
            Add Sale
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
