import { EntriesTable } from "../EntriesTable";

export default function EntriesTableExample() {
  const mockEntries = [
    {
      id: "1",
      type: "sale" as const,
      date: new Date(2025, 9, 15),
      amount: 450,
      location: "Downtown",
      notes: "Large order for client",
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
