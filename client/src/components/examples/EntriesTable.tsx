import { EntriesTable } from "../EntriesTable";

export default function EntriesTableExample() {
  const mockEntries = [
    {
      id: "1",
      invoice: "INV-2450",
      date: new Date(2025, 9, 15),
      customer: "Acme Corporation",
      salesClerk: "John Smith",
      itemService: "Premium Package - Corporate Event",
      total: 2650.00,
      tax: 200.00,
      netTotal: 2450.00,
    },
    {
      id: "2",
      invoice: "INV-2451",
      date: new Date(2025, 9, 16),
      customer: "Jane Williams",
      salesClerk: "John Smith",
      itemService: "Wedding Photography Package",
      total: 1800.00,
      tax: 135.00,
      netTotal: 1665.00,
    },
  ];

  const handleDelete = (id: string) => {
    console.log("Delete entry:", id);
  };

  return (
    <div className="p-4">
      <EntriesTable entries={mockEntries} onDelete={handleDelete} />
    </div>
  );
}
