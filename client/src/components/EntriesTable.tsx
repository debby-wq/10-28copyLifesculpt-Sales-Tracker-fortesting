import { useState } from "react";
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
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Trash2, Pencil, GripVertical, Info, ChevronDown, ChevronUp } from "lucide-react";
import { format, startOfMonth } from "date-fns";
import { normalizeDate } from "@/lib/dateUtils";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

interface EditHistoryEntry {
  editedAt: string;
  editedBy: string;
  changes: Record<string, { from: any; to: any }>;
}

interface Entry {
  id: string;
  location: string;
  invoice: string;
  date: Date;
  client: string;
  salesClerk: string;
  itemService: string;
  total: number;
  tax: number;
  netTotal: number;
  tips?: number;
  note?: string;
  isInsideSale?: boolean;
  editHistory?: EditHistoryEntry[];
}

interface EntriesTableProps {
  entries: Entry[];
  onDelete: (id: string) => void;
  onEdit: (entry: Entry) => void;
  commissionRate: number;
  baseCommissionRate?: number;
  tierCommissionRate?: number;
  threshold?: number;
  onReorder?: (entries: Entry[]) => void;
  insideSaleCommission?: number;
  onToggleInsideSale?: (id: string, isInsideSale: boolean) => void;
  monthStartingTotals?: Map<string, number>;
  hideRunningTotal?: boolean;
  showCommissionColumn?: boolean;
}

interface SortableRowProps {
  entry: Entry;
  runningTotal: number;
  entryCommission: number;
  commissionRateDisplay: string;
  onDelete: (id: string) => void;
  onEdit: (entry: Entry) => void;
  onToggleInsideSale?: (id: string, isInsideSale: boolean) => void;
  isExpanded: boolean;
  onToggleExpand: () => void;
  hideRunningTotal?: boolean;
  showCommissionColumn?: boolean;
}

function SortableRow({ 
  entry, 
  runningTotal, 
  entryCommission, 
  commissionRateDisplay, 
  onDelete, 
  onEdit, 
  onToggleInsideSale,
  isExpanded,
  onToggleExpand,
  hideRunningTotal,
  showCommissionColumn
}: SortableRowProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: entry.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <>
      <TableRow
        ref={setNodeRef}
        style={style}
        key={entry.id}
        data-testid={`row-entry-${entry.id}`}
      >
        <TableCell>
          <div
            {...attributes}
            {...listeners}
            className="cursor-grab active:cursor-grabbing p-1 hover-elevate rounded"
            data-testid={`drag-handle-${entry.id}`}
          >
            <GripVertical className="h-4 w-4 text-muted-foreground" />
          </div>
        </TableCell>
        <TableCell>
          <Button
            variant="ghost"
            size="icon"
            onClick={onToggleExpand}
            data-testid={`button-expand-${entry.id}`}
          >
            {isExpanded ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </Button>
        </TableCell>
        <TableCell className="font-mono text-sm">
          {format(normalizeDate(entry.date), 'MMM d, yyyy')}
        </TableCell>
        <TableCell className="font-mono text-sm" data-testid={`text-invoice-${entry.id}`}>
          {entry.invoice}
        </TableCell>
        <TableCell>{entry.client}</TableCell>
        <TableCell className="text-right font-mono font-medium">
          ${Number(entry.netTotal).toFixed(2)}
        </TableCell>
        {!hideRunningTotal && (
          <TableCell className="text-right font-mono font-semibold text-primary">
            ${runningTotal.toFixed(2)}
          </TableCell>
        )}
        {showCommissionColumn && (
          <TableCell className="text-right font-mono font-semibold text-chart-2" data-testid={`text-commission-${entry.id}`}>
            ${entryCommission.toFixed(2)}
          </TableCell>
        )}
        <TableCell>
          <div className="flex items-center gap-1">
            {entry.editHistory && entry.editHistory.length > 0 && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    data-testid={`button-edit-history-${entry.id}`}
                  >
                    <Info className="h-4 w-4 text-muted-foreground" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="left" className="max-w-md">
                  <div className="space-y-2">
                    <p className="font-semibold text-sm">Edit History</p>
                    {entry.editHistory.map((edit, idx) => (
                      <div key={idx} className="text-xs space-y-1 border-t pt-2 first:border-t-0 first:pt-0">
                        <p className="text-muted-foreground">
                          {format(new Date(edit.editedAt), 'MMM d, yyyy h:mm a')} by {edit.editedBy}
                        </p>
                        <div className="space-y-0.5">
                          {Object.entries(edit.changes).map(([field, change]) => (
                            <p key={field}>
                              <span className="font-medium capitalize">{field}:</span>{' '}
                              <span className="line-through text-red-500">{String(change.from)}</span>
                              {' → '}
                              <span className="text-green-500">{String(change.to)}</span>
                            </p>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </TooltipContent>
              </Tooltip>
            )}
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
      
      {isExpanded && (
        <TableRow className="bg-muted/50">
          <TableCell colSpan={hideRunningTotal ? (showCommissionColumn ? 8 : 7) : (showCommissionColumn ? 9 : 8)} className="py-4">
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 px-4">
              <div>
                <p className="text-xs text-muted-foreground mb-1">Location</p>
                <p className="text-sm font-medium" data-testid={`text-location-${entry.id}`}>{entry.location}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">Sales Clerk</p>
                <p className="text-sm font-medium">{entry.salesClerk}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">Item/Service</p>
                <p className="text-sm font-medium truncate">{entry.itemService}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">Total</p>
                <p className="text-sm font-mono">${Number(entry.total).toFixed(2)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">Tax</p>
                <p className="text-sm font-mono">${Number(entry.tax).toFixed(2)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">Tips</p>
                <p className="text-sm font-mono" data-testid={`text-tips-${entry.id}`}>
                  {entry.tips && Number(entry.tips) > 0 ? `$${Number(entry.tips).toFixed(2)}` : '-'}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">Commission Rate</p>
                <p className="text-sm font-mono" data-testid={`text-commission-rate-${entry.id}`}>{commissionRateDisplay}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">Commission</p>
                <p className="text-sm font-mono font-medium text-chart-2" data-testid={`text-commission-amount-${entry.id}`}>
                  ${entryCommission.toFixed(2)}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">Inside Sale</p>
                <div className="flex items-center gap-2">
                  {entry.isInsideSale && (
                    <Badge variant="secondary" className="text-xs" data-testid={`badge-inside-sale-${entry.id}`}>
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
                            data-testid={`checkbox-toggle-inside-sale-${entry.id}`}
                          />
                        </div>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>Toggle Inside Sale</p>
                      </TooltipContent>
                    </Tooltip>
                  )}
                </div>
              </div>
              {entry.note && (
                <div className="col-span-2 md:col-span-3">
                  <p className="text-xs text-muted-foreground mb-1">Note</p>
                  <p className="text-sm">{entry.note}</p>
                </div>
              )}
            </div>
          </TableCell>
        </TableRow>
      )}
    </>
  );
}

export function EntriesTable({ 
  entries, 
  onDelete, 
  onEdit, 
  commissionRate, 
  baseCommissionRate, 
  tierCommissionRate, 
  threshold, 
  onReorder, 
  insideSaleCommission, 
  onToggleInsideSale,
  monthStartingTotals = new Map(),
  hideRunningTotal = false,
  showCommissionColumn = false
}: EntriesTableProps) {
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());

  const sensors = useSensors(
    useSensor(MouseSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(TouchSensor, {
      activationConstraint: {
        delay: 250,
        tolerance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = entries.findIndex((entry) => entry.id === active.id);
      const newIndex = entries.findIndex((entry) => entry.id === over.id);
      
      const reorderedEntries = arrayMove(entries, oldIndex, newIndex);
      onReorder?.(reorderedEntries);
    }
  };

  const toggleExpand = (id: string) => {
    setExpandedRows(prev => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  };

  const entriesWithCommission = entries.map((entry, index) => {
    const entryMonth = format(startOfMonth(normalizeDate(entry.date)), 'yyyy-MM');
    
    const monthStartingTotal = monthStartingTotals.get(entryMonth) || 0;
    
    let previousTotal = monthStartingTotal;
    for (let i = 0; i < index; i++) {
      const prevEntry = entries[i];
      const prevMonth = format(startOfMonth(normalizeDate(prevEntry.date)), 'yyyy-MM');
      
      if (prevMonth === entryMonth && !prevEntry.isInsideSale) {
        previousTotal += Number(prevEntry.netTotal);
      }
    }
    
    const runningTotalAfter = previousTotal + (entry.isInsideSale ? 0 : Number(entry.netTotal));
    
    let entryCommission = 0;
    let commissionRateDisplay = '';
    
    if (entry.isInsideSale) {
      entryCommission = insideSaleCommission || 30;
      commissionRateDisplay = 'Fixed';
    } else if (!threshold || !baseCommissionRate || !tierCommissionRate) {
      entryCommission = Number(entry.netTotal) * (commissionRate / 100);
      commissionRateDisplay = `${commissionRate}%`;
    } else {
      const saleAmount = Number(entry.netTotal);
      const base = baseCommissionRate;
      const tier = tierCommissionRate;
      
      if (previousTotal >= threshold) {
        entryCommission = saleAmount * (tier / 100);
        commissionRateDisplay = `${tier}%`;
      } else if (runningTotalAfter <= threshold) {
        entryCommission = saleAmount * (base / 100);
        commissionRateDisplay = `${base}%`;
      } else {
        const amountAtBase = threshold - previousTotal;
        const amountAtTier = runningTotalAfter - threshold;
        
        const basePortionCommission = amountAtBase * (base / 100);
        const tierPortionCommission = amountAtTier * (tier / 100);
        
        entryCommission = basePortionCommission + tierPortionCommission;
        commissionRateDisplay = `${base}%/${tier}%`;
      }
    }
    
    return {
      entry,
      runningTotal: runningTotalAfter,
      entryCommission,
      commissionRateDisplay,
    };
  });

  return (
    <TooltipProvider>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <div className="border rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[50px]"></TableHead>
                  <TableHead className="w-[50px]"></TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Invoice</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead className="text-right">Net Total</TableHead>
                  {!hideRunningTotal && <TableHead className="text-right">Running Total</TableHead>}
                  {showCommissionColumn && <TableHead className="text-right">Commission</TableHead>}
                  <TableHead className="w-[140px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <SortableContext
                items={entries.map((e) => e.id)}
                strategy={verticalListSortingStrategy}
              >
                <TableBody>
                  {entriesWithCommission.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={hideRunningTotal ? (showCommissionColumn ? 8 : 7) : (showCommissionColumn ? 9 : 8)} className="text-center text-muted-foreground h-24">
                        No entries yet. Start tracking above!
                      </TableCell>
                    </TableRow>
                  ) : (
                    entriesWithCommission.map(({ entry, runningTotal, entryCommission, commissionRateDisplay }) => (
                      <SortableRow
                        key={entry.id}
                        entry={entry}
                        runningTotal={runningTotal}
                        entryCommission={entryCommission}
                        commissionRateDisplay={commissionRateDisplay}
                        onDelete={onDelete}
                        onEdit={onEdit}
                        onToggleInsideSale={onToggleInsideSale}
                        isExpanded={expandedRows.has(entry.id)}
                        onToggleExpand={() => toggleExpand(entry.id)}
                        hideRunningTotal={hideRunningTotal}
                        showCommissionColumn={showCommissionColumn}
                      />
                    ))
                  )}
                </TableBody>
              </SortableContext>
            </Table>
          </div>
        </div>
      </DndContext>
    </TooltipProvider>
  );
}
