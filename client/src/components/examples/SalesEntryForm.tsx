import { SalesEntryForm } from "../SalesEntryForm";
import { Toaster } from "@/components/ui/toaster";

export default function SalesEntryFormExample() {
  const mockLocations = ["Downtown", "Uptown", "Westside"];
  
  return (
    <>
      <div className="max-w-2xl p-4">
        <SalesEntryForm locations={mockLocations} />
      </div>
      <Toaster />
    </>
  );
}
