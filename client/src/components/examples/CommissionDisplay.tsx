import { CommissionDisplay } from "../CommissionDisplay";

export default function CommissionDisplayExample() {
  return (
    <div className="max-w-md p-4">
      <CommissionDisplay
        monthlySales={8450}
        commissionRate={5}
        threshold={10000}
        nextRate={10}
      />
    </div>
  );
}
