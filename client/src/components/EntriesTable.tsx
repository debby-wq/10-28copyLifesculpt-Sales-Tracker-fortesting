import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Trash2 } from "lucide-react";
import { format } from "date-fns";

interface Entry {
  id: string;
  type: "sale" | "hours" | "inside_sale" | "additional";
  date: Date;
  amount?: number;
  hours?: number;
  location: string;
  notes?: string;
}

interface EntriesTableProps {
  entries: Entry[];
  onDelete: (id: string) => void;
}

export function EntriesTable({ entries, onDelete }: EntriesTableProps) {
  const getTypeBadge = (type: Entry["type"]) => {
    const variants: Record<Entry["type"], { label: string; variant: "default" | "secondary" | "outline" }> = {
      sale: { label: "Sale", variant: "default" },
      hours: { label: "Hours", variant: "secondary" },
      inside_sale: { label: "Inside Sale", variant: "outline" },
      additional: { label: "Additional", variant: "outline" },
    };
    const config = variants[type];
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  return (
    <div className="border rounded-lg">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Date</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Location</TableHead>
            <TableHead className="text-right">Amount</TableHead>
            <TableHead className="text-right">Hours</TableHead>
            <TableHead>Notes</TableHead>
            <TableHead className="w-[50px]"></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {entries.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7} className="text-center text-muted-foreground h-24">
                No entries yet. Start tracking above!
              </TableCell>
            </TableRow>
          ) : (
            entries.map((entry) => (
              <TableRow key={entry.id} data-testid={`row-entry-${entry.id}`}>
                <TableCell className="font-mono text-sm">
                  {format(entry.date, 'MMM d, yyyy')}
                </TableCell>
                <TableCell>{getTypeBadge(entry.type)}</TableCell>
                <TableCell>{entry.location}</TableCell>
                <TableCell className="text-right font-mono">
                  {entry.amount ? `$${entry.amount.toFixed(2)}` : '-'}
                </TableCell>
                <TableCell className="text-right font-mono">
                  {entry.hours ? `${entry.hours}h` : '-'}
                </TableCell>
                <TableCell className="max-w-[200px] truncate text-sm text-muted-foreground">
                  {entry.notes || '-'}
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
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}
