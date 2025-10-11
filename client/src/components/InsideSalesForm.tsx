import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ShoppingCart, Plus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export function InsideSalesForm() {
  const { toast } = useToast();
  const [saleAmount, setSaleAmount] = useState("37");
  const [commission, setCommission] = useState("30");
  const [notes, setNotes] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log("Inside sale entry:", { saleAmount, commission, notes });
    toast({
      title: "Inside Sale Added",
      description: `Commission of $${commission} recorded.`,
    });
    setSaleAmount("37");
    setCommission("30");
    setNotes("");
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
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="inside-sale">Sale Amount</Label>
              <Input
                id="inside-sale"
                type="number"
                step="0.01"
                placeholder="37.00"
                value={saleAmount}
                onChange={(e) => setSaleAmount(e.target.value)}
                data-testid="input-inside-sale"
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
                required
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="inside-notes">Notes</Label>
            <Textarea
              id="inside-notes"
              placeholder="Add any notes..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              data-testid="input-inside-notes"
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
