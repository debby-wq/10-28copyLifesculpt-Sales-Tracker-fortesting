import { CommissionDisplay } from "../CommissionDisplay";

export default function CommissionDisplayExample() {
  return (
    <div className="max-w-md p-4">
      <CommissionDisplay
        monthlySales={8450}
        baseRate={5}
        tierRate={10}
        threshold={30000}
      />
    </div>
  );
}
