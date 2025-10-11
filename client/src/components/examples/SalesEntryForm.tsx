import { SalesEntryForm } from "../SalesEntryForm";
import { Toaster } from "@/components/ui/toaster";

export default function SalesEntryFormExample() {
  return (
    <>
      <div className="max-w-2xl p-4">
        <SalesEntryForm />
      </div>
      <Toaster />
    </>
  );
}
