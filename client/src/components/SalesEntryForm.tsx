import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DollarSign, Plus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export function SalesEntryForm() {
  const { toast } = useToast();
  const [invoice, setInvoice] = useState("");
  const [customer, setCustomer] = useState("");
  const [itemService, setItemService] = useState("");
  const [total, setTotal] = useState("");
  const [tax, setTax] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const totalAmount = parseFloat(total) || 0;
    const taxAmount = parseFloat(tax) || 0;
    const netTotal = totalAmount - taxAmount;
    
    console.log("Sale entry:", { invoice, customer, itemService, total: totalAmount, tax: taxAmount, netTotal });
    toast({
      title: "Sale Added",
      description: `Invoice ${invoice} for $${netTotal.toFixed(2)} recorded.`,
    });
    
    setInvoice("");
    setCustomer("");
    setItemService("");
    setTotal("");
    setTax("");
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
              <Label htmlFor="invoice">Invoice #</Label>
              <Input
                id="invoice"
                placeholder="INV-001"
                value={invoice}
                onChange={(e) => setInvoice(e.target.value)}
                data-testid="input-invoice"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="customer">Customer</Label>
              <Input
                id="customer"
                placeholder="Customer name"
                value={customer}
                onChange={(e) => setCustomer(e.target.value)}
                data-testid="input-customer"
                required
              />
            </div>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="item-service">Item/Service</Label>
            <Input
              id="item-service"
              placeholder="Product or service description"
              value={itemService}
              onChange={(e) => setItemService(e.target.value)}
              data-testid="input-item-service"
              required
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="total">Total</Label>
              <Input
                id="total"
                type="number"
                step="0.01"
                placeholder="0.00"
                value={total}
                onChange={(e) => setTotal(e.target.value)}
                data-testid="input-total"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="tax">Tax</Label>
              <Input
                id="tax"
                type="number"
                step="0.01"
                placeholder="0.00"
                value={tax}
                onChange={(e) => setTax(e.target.value)}
                data-testid="input-tax"
                required
              />
            </div>
          </div>

          {total && tax && (
            <div className="text-sm text-muted-foreground">
              Net Total: <span className="font-mono font-medium text-foreground">
                ${(parseFloat(total) - parseFloat(tax)).toFixed(2)}
              </span>
            </div>
          )}

          <Button type="submit" className="w-full" data-testid="button-add-sale">
            <Plus className="h-4 w-4 mr-2" />
            Add Sale
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
