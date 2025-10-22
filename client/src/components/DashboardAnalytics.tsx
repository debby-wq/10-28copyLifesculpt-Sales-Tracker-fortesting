import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { DollarSign, FileText, Clock, Coins, Receipt, TrendingUp, User, Calendar } from "lucide-react";
import { format, addMonths, subMonths } from "date-fns";

interface AnalyticsData {
  entryCounts: {
    sales: number;
    insideSales: number;
    hours: number;
    additionalPay: number;
    refunds: number;
  };
  locationRevenues: Array<{ 
    location: string; 
    revenue: string; 
    count: number;
    staffBreakdown: Array<{ staffId: string; staffName: string; revenue: string }>;
  }>;
  revenueGrowth: Array<{ month: string; revenue: string }>;
}

interface DashboardAnalyticsProps {
  selectedMonth: string; // Format: "yyyy-MM"
  onMonthChange: (month: string) => void;
}

export function DashboardAnalytics({ selectedMonth, onMonthChange }: DashboardAnalyticsProps) {
  const { data: analytics, isLoading, isError, error } = useQuery<AnalyticsData>({
    queryKey: ["/api/dashboard/analytics", selectedMonth],
    queryFn: () => fetch(`/api/dashboard/analytics?month=${selectedMonth}`).then(res => res.json()),
  });

  // Generate month options (6 months in the past, current, 12 months in the future)
  const generateMonthOptions = () => {
    const options = [];
    const today = new Date();
    
    // Add past 6 months
    for (let i = 6; i > 0; i--) {
      const date = subMonths(today, i);
      options.push({
        value: format(date, 'yyyy-MM'),
        label: format(date, 'MMMM yyyy')
      });
    }
    
    // Add current month
    options.push({
      value: format(today, 'yyyy-MM'),
      label: format(today, 'MMMM yyyy')
    });
    
    // Add future 12 months
    for (let i = 1; i <= 12; i++) {
      const date = addMonths(today, i);
      options.push({
        value: format(date, 'yyyy-MM'),
        label: format(date, 'MMMM yyyy')
      });
    }
    
    return options;
  };

  const monthOptions = generateMonthOptions();

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
          {[1, 2, 3, 4, 5].map((i) => (
            <Card key={i} data-testid={`skeleton-stat-card-${i}`}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Loading...</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">--</div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center space-y-2">
          <p className="text-destructive font-medium">Failed to load analytics</p>
          <p className="text-sm text-muted-foreground">
            {error instanceof Error ? error.message : "Please try again later"}
          </p>
        </div>
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className="flex items-center justify-center py-12">
        <p className="text-muted-foreground">No analytics data available</p>
      </div>
    );
  }

  const { entryCounts, locationRevenues, revenueGrowth } = analytics;

  const formatCurrency = (value: string | number) => {
    const numValue = typeof value === 'string' ? parseFloat(value) : value;
    if (isNaN(numValue)) return '$0.00';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(numValue);
  };

  const formatMonth = (month: string) => {
    const [year, monthNum] = month.split('-');
    const date = new Date(parseInt(year), parseInt(monthNum) - 1);
    return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
  };

  const revenueChartData = revenueGrowth.map(item => {
    const revenue = parseFloat(item.revenue);
    return {
      month: formatMonth(item.month),
      revenue: isNaN(revenue) ? 0 : revenue,
    };
  });

  const locationChartData = locationRevenues.map(item => {
    const revenue = parseFloat(item.revenue);
    return {
      location: item.location,
      revenue: isNaN(revenue) ? 0 : revenue,
      count: item.count || 0,
    };
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight" data-testid="text-analytics-title">Analytics Dashboard</h2>
          <p className="text-muted-foreground">Overview of all entries and revenue metrics</p>
        </div>
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-muted-foreground" />
          <Select value={selectedMonth} onValueChange={onMonthChange}>
            <SelectTrigger className="w-[200px]" data-testid="select-month">
              <SelectValue placeholder="Select month" />
            </SelectTrigger>
            <SelectContent>
              {monthOptions.map((option) => (
                <SelectItem key={option.value} value={option.value} data-testid={`month-option-${option.value}`}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
        <Card data-testid="card-sales-count">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Sales</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-sales-count">{entryCounts.sales}</div>
            <p className="text-xs text-muted-foreground">Sales entries</p>
          </CardContent>
        </Card>

        <Card data-testid="card-inside-sales-count">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Inside Sales</CardTitle>
            <Coins className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-inside-sales-count">{entryCounts.insideSales}</div>
            <p className="text-xs text-muted-foreground">Inside sales entries</p>
          </CardContent>
        </Card>

        <Card data-testid="card-hours-count">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Hours Logged</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-hours-count">{entryCounts.hours}</div>
            <p className="text-xs text-muted-foreground">Hours entries</p>
          </CardContent>
        </Card>

        <Card data-testid="card-additional-pay-count">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Additional Pay</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-additional-pay-count">{entryCounts.additionalPay}</div>
            <p className="text-xs text-muted-foreground">Additional pay entries</p>
          </CardContent>
        </Card>

        <Card data-testid="card-refunds-count">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Refunds</CardTitle>
            <Receipt className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-refunds-count">{entryCounts.refunds}</div>
            <p className="text-xs text-muted-foreground">Refund entries</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card data-testid="card-revenue-growth">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Revenue Growth
            </CardTitle>
            <CardDescription>Monthly revenue trends (last 12 months)</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={revenueChartData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis 
                  dataKey="month" 
                  className="text-xs"
                  tick={{ fill: 'currentColor' }}
                />
                <YAxis 
                  className="text-xs"
                  tick={{ fill: 'currentColor' }}
                  tickFormatter={(value) => `$${(value / 1000).toFixed(0)}k`}
                />
                <Tooltip 
                  formatter={(value: number) => formatCurrency(value.toString())}
                  contentStyle={{
                    backgroundColor: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '6px',
                  }}
                />
                <Line 
                  type="monotone" 
                  dataKey="revenue" 
                  stroke="hsl(var(--primary))" 
                  strokeWidth={2}
                  dot={{ fill: 'hsl(var(--primary))' }}
                  name="Revenue"
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card data-testid="card-location-revenues">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <DollarSign className="h-5 w-5" />
              Revenue by Location
            </CardTitle>
            <CardDescription>Total sales revenue per location</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={locationChartData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis 
                  dataKey="location" 
                  className="text-xs"
                  tick={{ fill: 'currentColor' }}
                  angle={-45}
                  textAnchor="end"
                  height={80}
                />
                <YAxis 
                  className="text-xs"
                  tick={{ fill: 'currentColor' }}
                  tickFormatter={(value) => `$${(value / 1000).toFixed(0)}k`}
                />
                <Tooltip 
                  formatter={(value: number) => formatCurrency(value.toString())}
                  contentStyle={{
                    backgroundColor: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '6px',
                  }}
                />
                <Bar 
                  dataKey="revenue" 
                  fill="hsl(var(--primary))" 
                  name="Revenue"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {locationRevenues.length > 0 && (
        <Card data-testid="card-location-details">
          <CardHeader>
            <CardTitle>Location Details</CardTitle>
            <CardDescription>Detailed breakdown by location and staff member</CardDescription>
          </CardHeader>
          <CardContent>
            <Accordion type="multiple" className="w-full">
              {locationRevenues.map((loc, index) => (
                <AccordionItem 
                  key={loc.location} 
                  value={loc.location}
                  data-testid={`location-accordion-${index}`}
                >
                  <AccordionTrigger 
                    className="hover:no-underline"
                    data-testid={`accordion-trigger-${index}`}
                  >
                    <div className="flex items-center justify-between w-full pr-4">
                      <div>
                        <div className="font-medium text-left" data-testid={`text-location-name-${index}`}>
                          {loc.location}
                        </div>
                        <div className="text-sm text-muted-foreground text-left" data-testid={`text-location-count-${index}`}>
                          {loc.count} {loc.count === 1 ? 'sale' : 'sales'}
                        </div>
                      </div>
                      <div className="text-xl font-bold" data-testid={`text-location-revenue-${index}`}>
                        {formatCurrency(loc.revenue)}
                      </div>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent>
                    <div className="space-y-2 pt-2" data-testid={`staff-breakdown-${index}`}>
                      {loc.staffBreakdown.length > 0 ? (
                        <div className="space-y-2">
                          <h4 className="text-sm font-medium text-muted-foreground mb-3">Sales by Staff Member</h4>
                          {loc.staffBreakdown.map((staffMember, staffIndex) => (
                            <div 
                              key={staffMember.staffId}
                              className="flex items-center justify-between p-3 rounded-md bg-muted/30"
                              data-testid={`staff-member-${index}-${staffIndex}`}
                            >
                              <div className="flex items-center gap-2">
                                <User className="h-4 w-4 text-muted-foreground" />
                                <span className="font-medium" data-testid={`text-staff-name-${index}-${staffIndex}`}>
                                  {staffMember.staffName}
                                </span>
                              </div>
                              <div className="text-lg font-semibold" data-testid={`text-staff-revenue-${index}-${staffIndex}`}>
                                {formatCurrency(staffMember.revenue)}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-muted-foreground text-center py-4">
                          No staff data available
                        </p>
                      )}
                    </div>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
