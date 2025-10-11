import { useState } from "react";
import { StaffSelector } from "@/components/StaffSelector";
import { PayrollPeriodDisplay } from "@/components/PayrollPeriodDisplay";
import { QuickStatsCard } from "@/components/QuickStatsCard";
import { SalesEntryForm } from "@/components/SalesEntryForm";
import { HoursEntryForm } from "@/components/HoursEntryForm";
import { InsideSalesForm } from "@/components/InsideSalesForm";
import { AdditionalPayForm } from "@/components/AdditionalPayForm";
import { CommissionDisplay } from "@/components/CommissionDisplay";
import { EntriesTable } from "@/components/EntriesTable";
import { AdminSettingsDialog } from "@/components/AdminSettingsDialog";
import { ThemeToggle } from "@/components/ThemeToggle";
import { DollarSign, Clock, TrendingUp, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

// todo: remove mock functionality
const mockStaff = [
  { id: "staff1", name: "John Smith" },
  { id: "staff2", name: "Sarah Johnson" },
  { id: "staff3", name: "Mike Williams" },
];

const mockLocations = ["Downtown", "Uptown", "Westside"];

const mockEntries = [
  {
    id: "1",
    type: "sale" as const,
    date: new Date(2025, 9, 15),
    amount: 2450,
    location: "Downtown",
    notes: "Large order for corporate client",
  },
  {
    id: "2",
    type: "hours" as const,
    date: new Date(2025, 9, 16),
    hours: 8,
    location: "Uptown",
    notes: "Regular shift",
  },
  {
    id: "3",
    type: "inside_sale" as const,
    date: new Date(2025, 9, 17),
    amount: 37,
    location: "Downtown",
  },
  {
    id: "4",
    type: "sale" as const,
    date: new Date(2025, 9, 18),
    amount: 3500,
    location: "Westside",
    notes: "Event sales",
  },
  {
    id: "5",
    type: "additional" as const,
    date: new Date(2025, 9, 19),
    amount: 150,
    location: "Downtown",
    notes: "Bonus for exceeding sales target",
  },
];

export default function Dashboard() {
  const [selectedStaffId, setSelectedStaffId] = useState("staff1");
  const [entries, setEntries] = useState(mockEntries);

  const handleDeleteEntry = (id: string) => {
    setEntries(entries.filter(entry => entry.id !== id));
    console.log("Deleted entry:", id);
  };

  const handleExport = () => {
    console.log("Export to Excel triggered");
    // todo: remove mock functionality - implement real export
    alert("Export functionality will be implemented in the full version");
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card/50 backdrop-blur sticky top-0 z-10">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-4 flex-wrap">
              <h1 className="text-2xl font-semibold">Commission Tracker</h1>
              <StaffSelector 
                staff={mockStaff}
                selectedStaffId={selectedStaffId}
                onSelectStaff={setSelectedStaffId}
              />
            </div>
            <div className="flex items-center gap-4 flex-wrap">
              <PayrollPeriodDisplay />
              <AdminSettingsDialog />
              <ThemeToggle />
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-6 py-8">
        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <QuickStatsCard
            title="Total Sales"
            value="$8,450"
            subtitle="This month"
            icon={DollarSign}
            trend={{ value: 12.5, isPositive: true }}
          />
          <QuickStatsCard
            title="Hours Logged"
            value="78.5"
            subtitle="This period"
            icon={Clock}
          />
          <QuickStatsCard
            title="Commission"
            value="$422.50"
            subtitle="Estimated"
            icon={TrendingUp}
            trend={{ value: 8.3, isPositive: true }}
          />
        </div>

        {/* Commission Progress */}
        <div className="mb-8">
          <CommissionDisplay
            monthlySales={8450}
            commissionRate={5}
            threshold={10000}
            nextRate={10}
          />
        </div>

        {/* Entry Forms */}
        <Tabs defaultValue="sales" className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <TabsList>
              <TabsTrigger value="sales">Sales</TabsTrigger>
              <TabsTrigger value="hours">Hours</TabsTrigger>
              <TabsTrigger value="inside">Inside Sales</TabsTrigger>
              <TabsTrigger value="additional">Additional Pay</TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="sales">
            <SalesEntryForm locations={mockLocations} />
          </TabsContent>

          <TabsContent value="hours">
            <HoursEntryForm locations={mockLocations} />
          </TabsContent>

          <TabsContent value="inside">
            <InsideSalesForm />
          </TabsContent>

          <TabsContent value="additional">
            <AdditionalPayForm />
          </TabsContent>
        </Tabs>

        {/* Recent Entries */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">Recent Entries</h2>
            <Button variant="outline" onClick={handleExport} data-testid="button-export">
              <Download className="h-4 w-4 mr-2" />
              Export to Excel
            </Button>
          </div>
          <EntriesTable entries={entries} onDelete={handleDeleteEntry} />
        </div>
      </main>
    </div>
  );
}
