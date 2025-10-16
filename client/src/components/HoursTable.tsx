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

interface HoursEntry {
  id: string;
  date: Date | string;
  location: string;
  regularHours: string | number;
  ptoHours: string | number;
  wfhHours: string | number;
  eventHours: string | number;
  otherHours: string | number;
}

interface HoursTableProps {
  entries: HoursEntry[];
  onEdit: (entry: HoursEntry) => void;
  onDelete: (id: string) => void;
}

export function HoursTable({ entries, onEdit, onDelete }: HoursTableProps) {
  const totalHours = entries.reduce((sum, entry) => {
    return sum + 
      Number(entry.regularHours || 0) +
      Number(entry.ptoHours || 0) +
      Number(entry.wfhHours || 0) +
      Number(entry.eventHours || 0) +
      Number(entry.otherHours || 0);
  }, 0);

  return (
    <>
      <div className="border rounded-lg overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Location</TableHead>
              <TableHead className="text-right">Regular</TableHead>
              <TableHead className="text-right">PTO</TableHead>
              <TableHead className="text-right">WFH</TableHead>
              <TableHead className="text-right">Events</TableHead>
              <TableHead className="text-right">Other</TableHead>
              <TableHead className="text-right">Total</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {entries.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="text-center text-muted-foreground h-24">
                  No hours logged yet.
                </TableCell>
              </TableRow>
            ) : (
              entries.map((entry) => {
                const entryTotal = 
                  Number(entry.regularHours || 0) +
                  Number(entry.ptoHours || 0) +
                  Number(entry.wfhHours || 0) +
                  Number(entry.eventHours || 0) +
                  Number(entry.otherHours || 0);
                
                const entryDate = typeof entry.date === 'string' ? new Date(entry.date) : entry.date;
                
                return (
                  <TableRow key={entry.id} data-testid={`row-hours-${entry.id}`}>
                    <TableCell>{format(entryDate, 'MM/dd/yyyy')}</TableCell>
                    <TableCell>{entry.location}</TableCell>
                    <TableCell className="text-right">{Number(entry.regularHours || 0).toFixed(1)}</TableCell>
                    <TableCell className="text-right">{Number(entry.ptoHours || 0).toFixed(1)}</TableCell>
                    <TableCell className="text-right">{Number(entry.wfhHours || 0).toFixed(1)}</TableCell>
                    <TableCell className="text-right">{Number(entry.eventHours || 0).toFixed(1)}</TableCell>
                    <TableCell className="text-right">{Number(entry.otherHours || 0).toFixed(1)}</TableCell>
                    <TableCell className="text-right font-medium">{entryTotal.toFixed(1)}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => onEdit(entry)}
                              data-testid={`button-edit-hours-${entry.id}`}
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
                              data-testid={`button-delete-hours-${entry.id}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Delete</TooltipContent>
                        </Tooltip>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {entries.length > 0 && (
        <div className="flex justify-end gap-2 text-sm mt-2">
          <span className="text-muted-foreground">Total Hours:</span>
          <span className="font-semibold" data-testid="text-total-hours">
            {totalHours.toFixed(1)}
          </span>
        </div>
      )}
    </>
  );
}
