import { InsideSalesForm } from "../InsideSalesForm";
import { Toaster } from "@/components/ui/toaster";

export default function InsideSalesFormExample() {
  return (
    <>
      <div className="max-w-2xl p-4">
        <InsideSalesForm />
      </div>
      <Toaster />
    </>
  );
}
