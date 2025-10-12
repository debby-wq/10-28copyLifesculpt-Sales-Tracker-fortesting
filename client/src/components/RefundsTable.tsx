import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Trash2, Pencil } from "lucide-react";
import { format } from "date-fns";

interface Refund {
  id: string;
  invoice: string;
  refundDate: Date;
  customer: string;
  salesClerk: string;
  note: string;
  amountOwed: number;
  amountPaidBack: number;
}

interface RefundsTableProps {
  refunds: Refund[];
  onDelete: (id: string) => void;
  onEdit: (refund: Refund) => void;
}

export function RefundsTable({ refunds, onDelete, onEdit }: RefundsTableProps) {
  let totalOwed = 0;
  let totalPaidBack = 0;

  return (
    <div className="border rounded-lg overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Invoice</TableHead>
            <TableHead>Refund Date</TableHead>
            <TableHead>Customer</TableHead>
            <TableHead>Sales Clerk</TableHead>
            <TableHead>Note</TableHead>
            <TableHead className="text-right">Amount Owed</TableHead>
            <TableHead className="text-right">Amount Paid Back</TableHead>
            <TableHead className="text-right">Running Total</TableHead>
            <TableHead className="w-[100px]">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {refunds.length === 0 ? (
            <TableRow>
              <TableCell colSpan={9} className="text-center text-muted-foreground h-24">
                No refunds yet.
              </TableCell>
            </TableRow>
          ) : (
            refunds.map((refund) => {
              totalOwed += Number(refund.amountOwed);
              totalPaidBack += Number(refund.amountPaidBack);
              const runningTotal = totalOwed - totalPaidBack;
              
              return (
                <TableRow key={refund.id} data-testid={`row-refund-${refund.id}`}>
                  <TableCell className="font-mono text-sm" data-testid={`text-refund-invoice-${refund.id}`}>
                    {refund.invoice}
                  </TableCell>
                  <TableCell className="font-mono text-sm">
                    {format(refund.refundDate, 'MMM d, yyyy')}
                  </TableCell>
                  <TableCell>{refund.customer}</TableCell>
                  <TableCell>{refund.salesClerk}</TableCell>
                  <TableCell className="max-w-[200px] truncate">{refund.note || '-'}</TableCell>
                  <TableCell className="text-right font-mono">
                    ${Number(refund.amountOwed).toFixed(2)}
                  </TableCell>
                  <TableCell className="text-right font-mono">
                    ${Number(refund.amountPaidBack).toFixed(2)}
                  </TableCell>
                  <TableCell className="text-right font-mono font-semibold text-primary">
                    ${runningTotal.toFixed(2)}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => onEdit(refund)}
                        data-testid={`button-edit-refund-${refund.id}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => onDelete(refund.id)}
                        data-testid={`button-delete-refund-${refund.id}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
    </div>
  );
}
