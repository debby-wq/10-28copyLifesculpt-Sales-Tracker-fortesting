import { HoursEntryForm } from "../HoursEntryForm";
import { Toaster } from "@/components/ui/toaster";

export default function HoursEntryFormExample() {
  const mockLocations = ["Downtown", "Uptown", "Westside"];
  
  return (
    <>
      <div className="max-w-2xl p-4">
        <HoursEntryForm locations={mockLocations} />
      </div>
      <Toaster />
    </>
  );
}
