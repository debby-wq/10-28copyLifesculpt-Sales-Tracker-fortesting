import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Trash2 } from "lucide-react";
import { format } from "date-fns";

interface Entry {
  id: string;
  invoice: string;
  date: Date;
  customer: string;
  salesClerk: string;
  itemService: string;
  total: number;
  tax: number;
  netTotal: number;
}

interface EntriesTableProps {
  entries: Entry[];
  onDelete: (id: string) => void;
}

export function EntriesTable({ entries, onDelete }: EntriesTableProps) {
  let runningTotal = 0;

  return (
    <div className="border rounded-lg overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Invoice</TableHead>
            <TableHead>Date</TableHead>
            <TableHead>Customer</TableHead>
            <TableHead>Sales Clerk</TableHead>
            <TableHead>Item/Service</TableHead>
            <TableHead className="text-right">Total</TableHead>
            <TableHead className="text-right">Tax</TableHead>
            <TableHead className="text-right">Net Total</TableHead>
            <TableHead className="text-right">Running Total</TableHead>
            <TableHead className="w-[50px]"></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {entries.length === 0 ? (
            <TableRow>
              <TableCell colSpan={10} className="text-center text-muted-foreground h-24">
                No entries yet. Start tracking above!
              </TableCell>
            </TableRow>
          ) : (
            entries.map((entry) => {
              runningTotal += entry.netTotal;
              return (
                <TableRow key={entry.id} data-testid={`row-entry-${entry.id}`}>
                  <TableCell className="font-mono text-sm" data-testid={`text-invoice-${entry.id}`}>
                    {entry.invoice}
                  </TableCell>
                  <TableCell className="font-mono text-sm">
                    {format(entry.date, 'MMM d, yyyy')}
                  </TableCell>
                  <TableCell>{entry.customer}</TableCell>
                  <TableCell>{entry.salesClerk}</TableCell>
                  <TableCell className="max-w-[200px] truncate">{entry.itemService}</TableCell>
                  <TableCell className="text-right font-mono">
                    ${entry.total.toFixed(2)}
                  </TableCell>
                  <TableCell className="text-right font-mono">
                    ${entry.tax.toFixed(2)}
                  </TableCell>
                  <TableCell className="text-right font-mono font-medium">
                    ${entry.netTotal.toFixed(2)}
                  </TableCell>
                  <TableCell className="text-right font-mono font-semibold text-primary">
                    ${runningTotal.toFixed(2)}
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => onDelete(entry.id)}
                      data-testid={`button-delete-${entry.id}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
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
