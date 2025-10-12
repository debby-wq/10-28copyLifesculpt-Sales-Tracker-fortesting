import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Edit2, Trash2 } from "lucide-react";
import { format } from "date-fns";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface InsideSaleEntry {
  id: string;
  date: Date;
  amount: number;
  commission: number;
  description?: string;
}

interface InsideSalesTableProps {
  entries: InsideSaleEntry[];
  onEdit: (entry: InsideSaleEntry) => void;
  onDelete: (id: string) => void;
}

export function InsideSalesTable({ entries, onEdit, onDelete }: InsideSalesTableProps) {
  if (entries.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <p>No inside sales entries yet.</p>
        <p className="text-sm mt-1">Add your first inside sale using the form above.</p>
      </div>
    );
  }

  const totalAmount = entries.reduce((sum, entry) => sum + Number(entry.amount), 0);
  const totalCommission = entries.reduce((sum, entry) => sum + Number(entry.commission), 0);

  return (
    <div className="space-y-4">
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead className="text-right">Commission</TableHead>
              <TableHead>Description</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {entries.map((entry) => (
              <TableRow key={entry.id} data-testid={`row-inside-sale-${entry.id}`}>
                <TableCell>{format(entry.date, 'MM/dd/yyyy')}</TableCell>
                <TableCell className="text-right font-medium">${Number(entry.amount).toFixed(2)}</TableCell>
                <TableCell className="text-right font-medium text-chart-2" data-testid={`text-commission-${entry.id}`}>
                  ${Number(entry.commission).toFixed(2)}
                </TableCell>
                <TableCell>
                  {entry.description ? (
                    <Tooltip>
                      <TooltipTrigger className="text-left max-w-[300px] truncate block">
                        {entry.description}
                      </TooltipTrigger>
                      <TooltipContent className="max-w-sm">
                        {entry.description}
                      </TooltipContent>
                    </Tooltip>
                  ) : (
                    <span className="text-muted-foreground text-sm">-</span>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-1">
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => onEdit(entry)}
                          data-testid={`button-edit-inside-sale-${entry.id}`}
                        >
                          <Edit2 className="h-4 w-4" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>Edit</TooltipContent>
                    </Tooltip>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => onDelete(entry.id)}
                          data-testid={`button-delete-inside-sale-${entry.id}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>Delete</TooltipContent>
                    </Tooltip>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Running Totals */}
      <div className="flex justify-end gap-8 text-sm">
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground">Total Amount:</span>
          <span className="font-semibold" data-testid="text-total-inside-sales">
            ${totalAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground">Total Entries:</span>
          <span className="font-semibold">{entries.length}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground">Total Commission:</span>
          <span className="font-semibold text-chart-2" data-testid="text-total-inside-commission">
            ${totalCommission.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
        </div>
      </div>
    </div>
  );
}
