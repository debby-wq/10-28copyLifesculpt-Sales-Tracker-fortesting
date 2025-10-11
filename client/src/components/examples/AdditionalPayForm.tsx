import { AdditionalPayForm } from "../AdditionalPayForm";
import { Toaster } from "@/components/ui/toaster";

export default function AdditionalPayFormExample() {
  return (
    <>
      <div className="max-w-2xl p-4">
        <AdditionalPayForm />
      </div>
      <Toaster />
    </>
  );
}
