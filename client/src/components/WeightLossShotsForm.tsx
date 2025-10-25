import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { ClientAutocomplete } from "./ClientAutocomplete";
import { Plus, Trash2 } from "lucide-react";
import { insertWeightLossShotSchema, type Location } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { format } from "date-fns";

// Extend the base schema for the form
const formSchema = insertWeightLossShotSchema;

type FormData = z.infer<typeof formSchema>;

interface Dosage {
  doseNumber: number;
  dateApplied: string;
  units: number;
  weight: number;
}

export function WeightLossShotsForm() {
  const { toast } = useToast();
  const [dosages, setDosages] = useState<Dosage[]>([]);

  const { data: locations } = useQuery<Location[]>({
    queryKey: ['/api/locations'],
  });

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      location: "",
      clientName: "",
      amount: "",
      medication: "",
      unitsSold: "",
      dateSold: new Date(),
      drVisitDate: new Date(),
      startingWeight: "",
      doseAmount: "",
      dosages: [],
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: FormData) => {
      return await apiRequest("POST", "/api/weight-loss-shots", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/weight-loss-shots'] });
      toast({
        title: "Success",
        description: "Weight loss shot entry created successfully",
      });
      form.reset();
      setDosages([]);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleAddDosage = () => {
    const nextDoseNumber = dosages.length + 1;
    if (nextDoseNumber > 16) {
      toast({
        title: "Maximum doses reached",
        description: "You can only add up to 16 doses",
        variant: "destructive",
      });
      return;
    }
    
    setDosages([
      ...dosages,
      {
        doseNumber: nextDoseNumber,
        dateApplied: format(new Date(), "yyyy-MM-dd"),
        units: 0,
        weight: 0,
      },
    ]);
  };

  const handleRemoveDosage = (index: number) => {
    const newDosages = dosages.filter((_, i) => i !== index);
    // Renumber the doses
    const renumbered = newDosages.map((d, i) => ({ ...d, doseNumber: i + 1 }));
    setDosages(renumbered);
  };

  const handleDosageChange = (index: number, field: keyof Dosage, value: any) => {
    const newDosages = [...dosages];
    newDosages[index] = { ...newDosages[index], [field]: value };
    setDosages(newDosages);
  };

  const onSubmit = (data: FormData) => {
    // Add dosages to the submission data
    const submissionData = {
      ...data,
      dosages,
    };
    createMutation.mutate(submissionData as FormData);
  };

  const selectedLocation = form.watch("location");

  return (
    <Card>
      <CardHeader>
        <CardTitle>Add Weight Loss Shot Entry</CardTitle>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Location */}
              <FormField
                control={form.control}
                name="location"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Location *</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-location">
                          <SelectValue placeholder="Select location" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {locations?.map((loc) => (
                          <SelectItem key={loc.id} value={loc.name}>
                            {loc.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Client Name */}
              <FormField
                control={form.control}
                name="clientName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Client Name *</FormLabel>
                    <FormControl>
                      <ClientAutocomplete
                        value={field.value}
                        onChange={field.onChange}
                        location={selectedLocation}
                        disabled={!selectedLocation}
                        testId="input-client-name"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Amount */}
              <FormField
                control={form.control}
                name="amount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Amount ($) *</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.01"
                        placeholder="0.00"
                        data-testid="input-amount"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Medication */}
              <FormField
                control={form.control}
                name="medication"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Medication *</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Enter medication name"
                        data-testid="input-medication"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Units Sold */}
              <FormField
                control={form.control}
                name="unitsSold"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Units Sold *</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.01"
                        placeholder="0"
                        data-testid="input-units-sold"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Date Sold */}
              <FormField
                control={form.control}
                name="dateSold"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Date Sold *</FormLabel>
                    <FormControl>
                      <Input
                        type="date"
                        data-testid="input-date-sold"
                        value={field.value instanceof Date ? format(field.value, "yyyy-MM-dd") : field.value}
                        onChange={(e) => field.onChange(new Date(e.target.value))}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Date of Dr. Visit */}
              <FormField
                control={form.control}
                name="drVisitDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Date of Dr. Visit *</FormLabel>
                    <FormControl>
                      <Input
                        type="date"
                        data-testid="input-dr-visit-date"
                        value={field.value instanceof Date ? format(field.value, "yyyy-MM-dd") : field.value}
                        onChange={(e) => field.onChange(new Date(e.target.value))}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Starting Weight */}
              <FormField
                control={form.control}
                name="startingWeight"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Starting Weight (lb) *</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.01"
                        placeholder="0.00"
                        data-testid="input-starting-weight"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Dose Amount */}
              <FormField
                control={form.control}
                name="doseAmount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Dose Amount *</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.01"
                        placeholder="0.00"
                        data-testid="input-dose-amount"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Dosages Section */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-medium">Dosages</h3>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleAddDosage}
                  data-testid="button-add-dosage"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Dosage
                </Button>
              </div>

              {dosages.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">
                  No dosages added yet. Click "Add Dosage" to add dose information.
                </p>
              ) : (
                <div className="space-y-3">
                  {dosages.map((dosage, index) => (
                    <Card key={index} className="p-4">
                      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                        <div>
                          <label className="text-sm font-medium">Dose #</label>
                          <Input
                            type="number"
                            value={dosage.doseNumber}
                            disabled
                            className="mt-1"
                            data-testid={`input-dose-number-${index}`}
                          />
                        </div>
                        <div>
                          <label className="text-sm font-medium">Date Applied *</label>
                          <Input
                            type="date"
                            value={dosage.dateApplied}
                            onChange={(e) => handleDosageChange(index, "dateApplied", e.target.value)}
                            className="mt-1"
                            data-testid={`input-dose-date-${index}`}
                          />
                        </div>
                        <div>
                          <label className="text-sm font-medium">Units *</label>
                          <Input
                            type="number"
                            step="0.01"
                            value={dosage.units}
                            onChange={(e) => handleDosageChange(index, "units", parseFloat(e.target.value) || 0)}
                            className="mt-1"
                            placeholder="0.00"
                            data-testid={`input-dose-units-${index}`}
                          />
                        </div>
                        <div>
                          <label className="text-sm font-medium">Weight (lb) *</label>
                          <Input
                            type="number"
                            step="0.01"
                            value={dosage.weight}
                            onChange={(e) => handleDosageChange(index, "weight", parseFloat(e.target.value) || 0)}
                            className="mt-1"
                            placeholder="0.00"
                            data-testid={`input-dose-weight-${index}`}
                          />
                        </div>
                        <div className="flex items-end">
                          <Button
                            type="button"
                            variant="destructive"
                            size="icon"
                            onClick={() => handleRemoveDosage(index)}
                            data-testid={`button-remove-dosage-${index}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end">
              <Button
                type="submit"
                disabled={createMutation.isPending}
                data-testid="button-submit"
              >
                {createMutation.isPending ? "Creating..." : "Create Entry"}
              </Button>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
