import { useQuery, useMutation } from "@tanstack/react-query";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Trash2, Eye } from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { WeightLossShot } from "@shared/schema";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useState } from "react";

interface WeightLossShotsTableProps {
  location?: string;
}

export function WeightLossShotsTable({ location }: WeightLossShotsTableProps) {
  const { toast } = useToast();
  const [selectedShot, setSelectedShot] = useState<WeightLossShot | null>(null);

  const { data: shots, isLoading } = useQuery<WeightLossShot[]>({
    queryKey: ['/api/weight-loss-shots', location],
    queryFn: async () => {
      const response = await fetch(`/api/weight-loss-shots${location ? `?location=${encodeURIComponent(location)}` : ''}`, {
        credentials: 'include'
      });
      if (!response.ok) throw new Error('Failed to fetch weight loss shots');
      return response.json();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("DELETE", `/api/weight-loss-shots/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/weight-loss-shots'] });
      toast({
        title: "Success",
        description: "Weight loss shot entry deleted successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleDelete = (id: string) => {
    if (confirm("Are you sure you want to delete this entry?")) {
      deleteMutation.mutate(id);
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-8">
          <p className="text-center text-muted-foreground">Loading entries...</p>
        </CardContent>
      </Card>
    );
  }

  if (!shots || shots.length === 0) {
    return (
      <Card>
        <CardContent className="p-8">
          <p className="text-center text-muted-foreground">
            No weight loss shot entries found. Add your first entry using the form above.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date Sold</TableHead>
                  <TableHead>Client Name</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Medication</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="text-right">Units Sold</TableHead>
                  <TableHead>Dr. Visit Date</TableHead>
                  <TableHead className="text-right">Starting Weight</TableHead>
                  <TableHead className="text-right">Dose Amount</TableHead>
                  <TableHead className="text-center">Dosages</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {shots.map((shot) => (
                  <TableRow key={shot.id} data-testid={`row-shot-${shot.id}`}>
                    <TableCell className="text-sm">
                      {format(new Date(shot.dateSold), "MMM d, yyyy")}
                    </TableCell>
                    <TableCell className="font-medium" data-testid={`text-client-${shot.id}`}>
                      {shot.clientName}
                    </TableCell>
                    <TableCell className="text-sm">{shot.location}</TableCell>
                    <TableCell className="text-sm">{shot.medication}</TableCell>
                    <TableCell className="text-right font-medium">
                      ${parseFloat(shot.amount).toFixed(2)}
                    </TableCell>
                    <TableCell className="text-right">
                      {parseFloat(shot.unitsSold).toFixed(2)}
                    </TableCell>
                    <TableCell className="text-sm">
                      {format(new Date(shot.drVisitDate), "MMM d, yyyy")}
                    </TableCell>
                    <TableCell className="text-right">
                      {parseFloat(shot.startingWeight).toFixed(2)} lb
                    </TableCell>
                    <TableCell className="text-right">
                      {parseFloat(shot.doseAmount).toFixed(2)}
                    </TableCell>
                    <TableCell className="text-center">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelectedShot(shot)}
                        data-testid={`button-view-dosages-${shot.id}`}
                      >
                        <Eye className="w-4 h-4 mr-1" />
                        {Array.isArray(shot.dosages) ? shot.dosages.length : 0}
                      </Button>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(shot.id)}
                        data-testid={`button-delete-${shot.id}`}
                      >
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Dosages Dialog */}
      <Dialog open={!!selectedShot} onOpenChange={(open) => !open && setSelectedShot(null)}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>
              Dosages for {selectedShot?.clientName}
            </DialogTitle>
            <DialogDescription>
              View all dose information for this weight loss shot entry
            </DialogDescription>
          </DialogHeader>
          
          {selectedShot && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 p-4 bg-muted rounded-md">
                <div>
                  <p className="text-sm text-muted-foreground">Medication</p>
                  <p className="font-medium">{selectedShot.medication}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Starting Weight</p>
                  <p className="font-medium">{parseFloat(selectedShot.startingWeight).toFixed(2)} lb</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Date Sold</p>
                  <p className="font-medium">{format(new Date(selectedShot.dateSold), "MMM d, yyyy")}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Dr. Visit Date</p>
                  <p className="font-medium">{format(new Date(selectedShot.drVisitDate), "MMM d, yyyy")}</p>
                </div>
              </div>

              {Array.isArray(selectedShot.dosages) && selectedShot.dosages.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Dose #</TableHead>
                      <TableHead>Date Applied</TableHead>
                      <TableHead className="text-right">Units</TableHead>
                      <TableHead className="text-right">Weight (lb)</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {selectedShot.dosages.map((dosage: any, index: number) => (
                      <TableRow key={index}>
                        <TableCell className="font-medium">Dose {dosage.doseNumber}</TableCell>
                        <TableCell>
                          {format(new Date(dosage.dateApplied), "MMM d, yyyy")}
                        </TableCell>
                        <TableCell className="text-right">{dosage.units.toFixed(2)}</TableCell>
                        <TableCell className="text-right">{dosage.weight.toFixed(2)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <p className="text-center text-muted-foreground py-8">
                  No dosages recorded for this entry.
                </p>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
