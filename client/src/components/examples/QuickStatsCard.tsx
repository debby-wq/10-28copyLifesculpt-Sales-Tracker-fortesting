import { QuickStatsCard } from "../QuickStatsCard";
import { DollarSign, Clock, TrendingUp } from "lucide-react";

export default function QuickStatsCardExample() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4">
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
  );
}
