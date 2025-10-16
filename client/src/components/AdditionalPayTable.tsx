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

interface AdditionalPayEntry {
  id: string;
  date: Date;
  amount: number;
  category: string;
  description?: string;
}

interface AdditionalPayTableProps {
  entries: AdditionalPayEntry[];
  onEdit: (entry: AdditionalPayEntry) => void;
  onDelete: (id: string) => void;
}

export function AdditionalPayTable({ entries, onEdit, onDelete }: AdditionalPayTableProps) {
  const totalAmount = entries.reduce((sum, entry) => sum + Number(entry.amount), 0);

  return (
    <>
      <div className="border rounded-lg overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Category</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead>Description</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {entries.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center text-muted-foreground h-24">
                  No additional pay entries yet.
                </TableCell>
              </TableRow>
            ) : (
              entries.map((entry) => (
                <TableRow key={entry.id} data-testid={`row-additional-pay-${entry.id}`}>
                  <TableCell>{format(entry.date, 'MM/dd/yyyy')}</TableCell>
                  <TableCell>{entry.category}</TableCell>
                  <TableCell className="text-right font-medium">${Number(entry.amount).toFixed(2)}</TableCell>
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
                            data-testid={`button-edit-additional-pay-${entry.id}`}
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
                            data-testid={`button-delete-additional-pay-${entry.id}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>Delete</TooltipContent>
                      </Tooltip>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {entries.length > 0 && (
        <div className="flex justify-end gap-2 text-sm mt-2">
          <span className="text-muted-foreground">Total Additional Pay:</span>
          <span className="font-semibold" data-testid="text-total-additional-pay">
            ${totalAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
        </div>
      )}
    </>
  );
}
