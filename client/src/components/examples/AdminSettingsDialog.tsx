import { AdminSettingsDialog } from "../AdminSettingsDialog";
import { Toaster } from "@/components/ui/toaster";

export default function AdminSettingsDialogExample() {
  return (
    <>
      <div className="p-4">
        <AdminSettingsDialog />
        <p className="text-sm text-muted-foreground mt-4">
          Demo password: <code className="font-mono">admin</code>
        </p>
      </div>
      <Toaster />
    </>
  );
}
