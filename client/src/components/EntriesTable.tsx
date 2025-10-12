import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Trash2, Pencil } from "lucide-react";
import { format } from "date-fns";

interface Entry {
  id: string;
  location: string;
  invoice: string;
  date: Date;
  customer: string;
  salesClerk: string;
  itemService: string;
  total: number;
  tax: number;
  netTotal: number;
  tips?: number;
  note?: string;
}

interface EntriesTableProps {
  entries: Entry[];
  onDelete: (id: string) => void;
  onEdit: (entry: Entry) => void;
  commissionRate: number; // percentage
}

export function EntriesTable({ entries, onDelete, onEdit, commissionRate }: EntriesTableProps) {
  let runningTotal = 0;

  return (
    <TooltipProvider>
      <div className="border rounded-lg overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Location</TableHead>
              <TableHead>Invoice</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Sales Clerk</TableHead>
              <TableHead>Item/Service</TableHead>
              <TableHead>Note</TableHead>
              <TableHead className="text-right">Total</TableHead>
              <TableHead className="text-right">Tax</TableHead>
              <TableHead className="text-right">Net Total</TableHead>
              <TableHead className="text-right">Tips</TableHead>
              <TableHead className="text-right">Commission Rate</TableHead>
              <TableHead className="text-right">Commission</TableHead>
              <TableHead className="text-right">Running Total</TableHead>
              <TableHead className="w-[100px]">Actions</TableHead>
            </TableRow>
          </TableHeader>
        <TableBody>
          {entries.length === 0 ? (
            <TableRow>
              <TableCell colSpan={15} className="text-center text-muted-foreground h-24">
                No entries yet. Start tracking above!
              </TableCell>
            </TableRow>
          ) : (
            entries.map((entry) => {
              runningTotal += Number(entry.netTotal);
              const entryCommission = Number(entry.netTotal) * (commissionRate / 100);
              return (
                <TableRow key={entry.id} data-testid={`row-entry-${entry.id}`}>
                  <TableCell className="text-sm" data-testid={`text-location-${entry.id}`}>
                    {entry.location}
                  </TableCell>
                  <TableCell className="font-mono text-sm" data-testid={`text-invoice-${entry.id}`}>
                    {entry.invoice}
                  </TableCell>
                  <TableCell className="font-mono text-sm">
                    {format(entry.date, 'MMM d, yyyy')}
                  </TableCell>
                  <TableCell>{entry.customer}</TableCell>
                  <TableCell>{entry.salesClerk}</TableCell>
                  <TableCell className="max-w-[200px] truncate">{entry.itemService}</TableCell>
                  <TableCell className="max-w-[150px]">
                    {entry.note ? (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <div className="truncate cursor-help text-muted-foreground">
                            {entry.note}
                          </div>
                        </TooltipTrigger>
                        <TooltipContent className="max-w-sm">
                          <p>{entry.note}</p>
                        </TooltipContent>
                      </Tooltip>
                    ) : (
                      <span className="text-muted-foreground">-</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right font-mono">
                    ${Number(entry.total).toFixed(2)}
                  </TableCell>
                  <TableCell className="text-right font-mono">
                    ${Number(entry.tax).toFixed(2)}
                  </TableCell>
                  <TableCell className="text-right font-mono font-medium">
                    ${Number(entry.netTotal).toFixed(2)}
                  </TableCell>
                  <TableCell className="text-right font-mono" data-testid={`text-tips-${entry.id}`}>
                    {entry.tips && Number(entry.tips) > 0 ? `$${Number(entry.tips).toFixed(2)}` : '-'}
                  </TableCell>
                  <TableCell className="text-right font-mono text-muted-foreground" data-testid={`text-commission-rate-${entry.id}`}>
                    {commissionRate}%
                  </TableCell>
                  <TableCell className="text-right font-mono font-medium text-chart-2" data-testid={`text-commission-amount-${entry.id}`}>
                    ${entryCommission.toFixed(2)}
                  </TableCell>
                  <TableCell className="text-right font-mono font-semibold text-primary">
                    ${runningTotal.toFixed(2)}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => onEdit(entry)}
                        data-testid={`button-edit-${entry.id}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => onDelete(entry.id)}
                        data-testid={`button-delete-${entry.id}`}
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
    </TooltipProvider>
  );
}
