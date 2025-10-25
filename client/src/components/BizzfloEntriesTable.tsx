import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Copy, Trash2 } from "lucide-react";
import { format } from "date-fns";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface BizzfloEntry {
  id: string;
  location: string;
  invoice: string;
  date: Date;
  customer: string;  // Keep as 'customer' for imported data
  salesClerk: string;
  itemService: string;
  total: number;
  tax: number;
  netTotal: number;
  note?: string;
  isInsideSale?: boolean;
}

interface SalesEntry {
  id: string;
  location: string;
  invoice: string;
  date: Date;
  client: string;  // Changed to 'client' to match database
  salesClerk: string;
  itemService: string;
  total: number;
  tax: number;
  netTotal: number;
  note?: string;
}

interface BizzfloEntriesTableProps {
  entries: BizzfloEntry[];
  salesEntries: SalesEntry[];
  onCopyToSales: (entry: BizzfloEntry) => void;
  onDelete: (id: string) => void;
  isAdmin: boolean;
  onToggleInsideSale?: (id: string, isInsideSale: boolean) => void;
}

export function BizzfloEntriesTable({
  entries,
  salesEntries,
  onCopyToSales,
  onDelete,
  isAdmin,
  onToggleInsideSale,
}: BizzfloEntriesTableProps) {
  // Check match status: "matched", "partial", or "missing"
  const getMatchStatus = (bizzfloEntry: BizzfloEntry): "matched" | "partial" | "missing" => {
    const matchingSale = salesEntries.find(
      (sale) => sale.invoice.toLowerCase() === bizzfloEntry.invoice.toLowerCase()
    );
    
    if (!matchingSale) {
      return "missing";
    }
    
    // Check if both total and netTotal match
    const totalMatches = Math.abs(matchingSale.total - bizzfloEntry.total) < 0.01;
    const netTotalMatches = Math.abs(matchingSale.netTotal - bizzfloEntry.netTotal) < 0.01;
    
    if (totalMatches && netTotalMatches) {
      return "matched";
    }
    
    return "partial"; // Invoice matches but amounts differ
  };

  if (entries.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <p>No Excel entries imported yet.</p>
        <p className="text-sm mt-1">Use the import form above to paste data from Excel.</p>
      </div>
    );
  }

  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Status</TableHead>
            <TableHead>Inside Sale</TableHead>
            <TableHead>Location</TableHead>
            <TableHead>Invoice</TableHead>
            <TableHead>Date</TableHead>
            <TableHead>Customer</TableHead>
            <TableHead>Sales Clerk</TableHead>
            <TableHead>Item/Service</TableHead>
            <TableHead className="text-right">Total</TableHead>
            <TableHead className="text-right">Tax</TableHead>
            <TableHead className="text-right">Net Total</TableHead>
            {isAdmin && <TableHead className="text-right">Actions</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {entries.map((entry) => {
            const matchStatus = getMatchStatus(entry);
            const rowClassName = matchStatus === "matched" 
              ? "" 
              : matchStatus === "partial"
              ? "bg-orange-50 dark:bg-orange-950/20"
              : "bg-yellow-50 dark:bg-yellow-950/20";
            
            return (
              <TableRow key={entry.id} className={rowClassName} data-testid={`row-bizzflo-${entry.id}`}>
                <TableCell>
                  {matchStatus === "matched" ? (
                    <Tooltip>
                      <TooltipTrigger>
                        <Badge variant="default" className="bg-chart-2" data-testid={`badge-match-${entry.id}`}>
                          Matched
                        </Badge>
                      </TooltipTrigger>
                      <TooltipContent>
                        Invoice, Total, and Net Total all match a Sales entry
                      </TooltipContent>
                    </Tooltip>
                  ) : matchStatus === "partial" ? (
                    <Tooltip>
                      <TooltipTrigger>
                        <Badge variant="default" className="bg-orange-600" data-testid={`badge-partial-${entry.id}`}>
                          Mismatch
                        </Badge>
                      </TooltipTrigger>
                      <TooltipContent>
                        Invoice found but amounts differ
                      </TooltipContent>
                    </Tooltip>
                  ) : (
                    <Tooltip>
                      <TooltipTrigger>
                        <Badge variant="default" className="bg-yellow-600" data-testid={`badge-missing-${entry.id}`}>
                          Missing
                        </Badge>
                      </TooltipTrigger>
                      <TooltipContent>
                        No matching Sales entry found
                      </TooltipContent>
                    </Tooltip>
                  )}
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    {entry.isInsideSale && (
                      <Badge variant="secondary" className="text-xs whitespace-nowrap">
                        Inside Sale
                      </Badge>
                    )}
                    {onToggleInsideSale && (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <div className="flex items-center">
                            <Checkbox
                              checked={entry.isInsideSale || false}
                              onCheckedChange={(checked) => onToggleInsideSale(entry.id, checked === true)}
                              data-testid={`checkbox-inside-sale-bizzflo-${entry.id}`}
                            />
                          </div>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>Mark as Inside Sale</p>
                        </TooltipContent>
                      </Tooltip>
                    )}
                  </div>
                </TableCell>
                <TableCell>{entry.location}</TableCell>
                <TableCell className="font-medium">{entry.invoice}</TableCell>
                <TableCell>{format(entry.date, 'MM/dd/yyyy')}</TableCell>
                <TableCell>{entry.customer}</TableCell>
                <TableCell>{entry.salesClerk}</TableCell>
                <TableCell>
                  <Tooltip>
                    <TooltipTrigger className="text-left max-w-[200px] truncate block">
                      {entry.itemService}
                    </TooltipTrigger>
                    <TooltipContent className="max-w-sm">
                      {entry.itemService}
                    </TooltipContent>
                  </Tooltip>
                </TableCell>
                <TableCell className="text-right">${entry.total.toFixed(2)}</TableCell>
                <TableCell className="text-right">${entry.tax.toFixed(2)}</TableCell>
                <TableCell className="text-right font-medium">${entry.netTotal.toFixed(2)}</TableCell>
                {isAdmin && (
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      {matchStatus !== "matched" && (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => onCopyToSales(entry)}
                              data-testid={`button-copy-to-sales-${entry.id}`}
                            >
                              <Copy className="h-4 w-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>
                            Copy to Sales section
                          </TooltipContent>
                        </Tooltip>
                      )}
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => onDelete(entry.id)}
                            data-testid={`button-delete-bizzflo-${entry.id}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          Delete from Excel list
                        </TooltipContent>
                      </Tooltip>
                    </div>
                  </TableCell>
                )}
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
