import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Edit2, Trash2, Clock, Coffee, DollarSign, FileText } from "lucide-react";
import { format } from "date-fns";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Badge } from "@/components/ui/badge";

interface Break {
  startTime: string;
  endTime: string;
}

interface HoursEntry {
  id: string;
  date: Date | string;
  location: string;
  regularHours: string | number;
  ptoHours: string | number;
  wfhHours: string | number;
  eventHours: string | number;
  otherHours: string | number;
  startTime?: string;
  endTime?: string;
  breaks?: Break[];
  customPayRate?: string | number | null;
  note?: string;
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
              <TableHead>Time</TableHead>
              <TableHead>Breaks</TableHead>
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
                <TableCell colSpan={11} className="text-center text-muted-foreground h-24">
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
                
                const formatTime = (time?: string) => {
                  if (!time) return '-';
                  const [hours, minutes] = time.split(':');
                  const hour = parseInt(hours);
                  const ampm = hour >= 12 ? 'PM' : 'AM';
                  const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
                  return `${displayHour}:${minutes} ${ampm}`;
                };

                const totalBreakTime = (breaks?: Break[]) => {
                  if (!breaks || breaks.length === 0) return 0;
                  return breaks.reduce((sum, breakItem) => {
                    const [startHour, startMin] = breakItem.startTime.split(':').map(Number);
                    const [endHour, endMin] = breakItem.endTime.split(':').map(Number);
                    const startMinutes = startHour * 60 + startMin;
                    const endMinutes = endHour * 60 + endMin;
                    let duration = endMinutes - startMinutes;
                    if (duration < 0) duration += 24 * 60;
                    return sum + duration;
                  }, 0);
                };

                return (
                  <TableRow key={entry.id} data-testid={`row-hours-${entry.id}`}>
                    <TableCell>{format(entryDate, 'MM/dd/yyyy')}</TableCell>
                    <TableCell>{entry.location}</TableCell>
                    <TableCell>
                      {entry.startTime && entry.endTime ? (
                        <div className="flex items-center gap-1 text-sm">
                          <Clock className="h-3 w-3 text-muted-foreground" />
                          {formatTime(entry.startTime)} - {formatTime(entry.endTime)}
                        </div>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {entry.breaks && entry.breaks.length > 0 ? (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <div>
                              <Badge variant="outline" className="cursor-pointer">
                                <Coffee className="h-3 w-3 mr-1" />
                                {entry.breaks.length} ({(totalBreakTime(entry.breaks) / 60).toFixed(1)}h)
                              </Badge>
                            </div>
                          </TooltipTrigger>
                          <TooltipContent>
                            <div className="space-y-1">
                              {entry.breaks.map((breakItem, i) => (
                                <div key={i} className="text-xs">
                                  {formatTime(breakItem.startTime)} - {formatTime(breakItem.endTime)}
                                </div>
                              ))}
                            </div>
                          </TooltipContent>
                        </Tooltip>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">{Number(entry.regularHours || 0).toFixed(1)}</TableCell>
                    <TableCell className="text-right">{Number(entry.ptoHours || 0).toFixed(1)}</TableCell>
                    <TableCell className="text-right">{Number(entry.wfhHours || 0).toFixed(1)}</TableCell>
                    <TableCell className="text-right">{Number(entry.eventHours || 0).toFixed(1)}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <span>{Number(entry.otherHours || 0).toFixed(1)}</span>
                        {entry.note && (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <div>
                                <Badge variant="outline" className="cursor-pointer">
                                  <FileText className="h-3 w-3" />
                                </Badge>
                              </div>
                            </TooltipTrigger>
                            <TooltipContent>
                              <div className="max-w-xs">
                                <p className="text-xs font-semibold mb-1">Note:</p>
                                <p className="text-xs">{entry.note}</p>
                              </div>
                            </TooltipContent>
                          </Tooltip>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <span className="font-medium">{entryTotal.toFixed(1)}</span>
                        {entry.customPayRate && (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <div>
                                <Badge variant="secondary" className="cursor-pointer">
                                  <DollarSign className="h-3 w-3 mr-1" />
                                  ${Number(entry.customPayRate).toFixed(2)}/hr
                                </Badge>
                              </div>
                            </TooltipTrigger>
                            <TooltipContent>
                              Custom hourly rate
                            </TooltipContent>
                          </Tooltip>
                        )}
                      </div>
                    </TableCell>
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
