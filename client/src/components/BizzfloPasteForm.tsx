import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Upload, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface BizzfloEntry {
  id: string;
  location: string;
  invoice: string;
  date: Date;
  customer: string;
  salesClerk: string;
  itemService: string;
  total: number;
  tax: number;
  netTotal: number;
  note?: string;
}

interface BizzfloPasteFormProps {
  onEntriesParsed: (entries: BizzfloEntry[]) => void;
  isAdmin: boolean;
}

export function BizzfloPasteForm({ onEntriesParsed, isAdmin }: BizzfloPasteFormProps) {
  const { toast } = useToast();
  const [pasteData, setPasteData] = useState("");
  const [customNote, setCustomNote] = useState("");

  const parseExcelData = (data: string): BizzfloEntry[] => {
    const lines = data.trim().split('\n');
    if (lines.length === 0) {
      throw new Error("No data to parse");
    }

    const entries: BizzfloEntry[] = [];
    
    // Skip header row if it exists
    const startIndex = lines[0].toLowerCase().includes('location') || 
                      lines[0].toLowerCase().includes('invoice') ? 1 : 0;

    for (let i = startIndex; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      // Split by tab or comma
      const parts = line.includes('\t') ? line.split('\t') : line.split(',');
      
      if (parts.length < 8) {
        console.warn(`Skipping line ${i + 1}: insufficient columns`);
        continue;
      }

      try {
        const location = parts[0]?.trim() || "";
        const invoice = parts[1]?.trim() || "";
        const dateStr = parts[2]?.trim() || "";
        const customer = parts[3]?.trim() || "";
        const salesClerk = parts[4]?.trim() || "";
        const itemService = parts[5]?.trim() || "-";
        
        // Excel exports have different formats:
        // 8 columns: Location, Invoice, Date, Customer, Clerk, Item, Total, Tax
        // 10 columns: Location, Invoice, Date, Customer, Clerk, Item, [Empty], Total, Tax, NetTotal
        let total: number;
        let tax: number;
        
        // Check if parts[6] is empty/blank (indicates 10-column format with spacer)
        const isEmptyColumn = parts.length >= 10 && (!parts[6] || parts[6].trim() === '');
        
        if (isEmptyColumn) {
          // 10-column format: Total is at index 7, Tax at index 8
          total = parseFloat(parts[7]?.replace(/[^0-9.-]/g, '') || "0");
          tax = parseFloat(parts[8]?.replace(/[^0-9.-]/g, '') || "0");
        } else {
          // 8-column format: Total is at index 6, Tax at index 7
          total = parseFloat(parts[6]?.replace(/[^0-9.-]/g, '') || "0");
          tax = parseFloat(parts[7]?.replace(/[^0-9.-]/g, '') || "0");
        }

        // Parse date (supports MM/DD/YYYY, M/DD, YYYY-MM-DD, etc.)
        let date: Date;
        if (dateStr.includes('/')) {
          const parts = dateStr.split('/');
          let month: number, day: number, year: number;
          
          if (parts.length === 2) {
            // Format: M/DD or MM/DD (no year - use current year)
            month = parseInt(parts[0]);
            day = parseInt(parts[1]);
            year = new Date().getFullYear();
          } else if (parts.length === 3) {
            // Format: MM/DD/YYYY
            month = parseInt(parts[0]);
            day = parseInt(parts[1]);
            year = parseInt(parts[2]);
          } else {
            throw new Error(`Invalid date format: ${dateStr}`);
          }
          
          date = new Date(year, month - 1, day);
        } else if (dateStr.includes('-')) {
          // Format: YYYY-MM-DD - parse manually to avoid UTC conversion
          const parts = dateStr.split('-');
          if (parts.length !== 3) {
            throw new Error(`Invalid date format: ${dateStr}`);
          }
          const year = parseInt(parts[0]);
          const month = parseInt(parts[1]);
          const day = parseInt(parts[2]);
          date = new Date(year, month - 1, day);
        } else {
          throw new Error(`Invalid date format: ${dateStr}`);
        }

        entries.push({
          id: `bizzflo-${Date.now()}-${i}`,
          location,
          invoice,
          date,
          customer,
          salesClerk,
          itemService,
          total,
          tax,
          netTotal: total - tax,
          note: customNote.trim() || undefined,
        });
      } catch (err) {
        console.error(`Error parsing line ${i + 1}:`, err);
      }
    }

    return entries;
  };

  const handlePaste = () => {
    if (!pasteData.trim()) {
      toast({
        title: "No Data",
        description: "Please paste Excel data before processing.",
        variant: "destructive",
      });
      return;
    }

    try {
      const parsedEntries = parseExcelData(pasteData);
      
      if (parsedEntries.length === 0) {
        toast({
          title: "No Valid Entries",
          description: "Could not parse any valid entries from the pasted data.",
          variant: "destructive",
        });
        return;
      }

      onEntriesParsed(parsedEntries);
      toast({
        title: "Data Imported",
        description: `Successfully imported ${parsedEntries.length} entries from Excel.`,
      });
      setPasteData("");
      setCustomNote("");
    } catch (err) {
      toast({
        title: "Parse Error",
        description: err instanceof Error ? err.message : "Failed to parse Excel data.",
        variant: "destructive",
      });
    }
  };

  if (!isAdmin) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center gap-2 text-muted-foreground">
            <AlertCircle className="h-4 w-4" />
            <p className="text-sm">Admin access required to import Excel data</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Upload className="h-5 w-5" />
          Import from Excel
        </CardTitle>
        <CardDescription className="space-y-2">
          <p>Paste Excel data. Expected format: Location, Invoice, Date, Customer, Sales Clerk, Item/Service, Total, Tax (tab or comma separated)</p>
          <p className="text-xs font-medium text-yellow-600 dark:text-yellow-500">
            ⚠️ Note: Imported entries do NOT affect pay calculations until copied to Sales section
          </p>
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="custom-note">Custom Note (Optional)</Label>
          <Input
            id="custom-note"
            value={customNote}
            onChange={(e) => setCustomNote(e.target.value)}
            placeholder="e.g., Week 1 October Import, Q4 Reconciliation, etc."
            data-testid="input-custom-note"
            maxLength={200}
          />
          <p className="text-xs text-muted-foreground">
            This note will be added to all entries when copied to Sales
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="excel-paste">Excel Data</Label>
          <Textarea
            id="excel-paste"
            value={pasteData}
            onChange={(e) => setPasteData(e.target.value)}
            placeholder="Paste Excel data here...&#10;Example:&#10;Naperville, IL       INV-1234        10/5/2025       John Doe        Jane Smith      Product A       1000.00 75.00"
            rows={10}
            data-testid="textarea-bizzflo-paste"
            className="font-mono text-sm"
          />
        </div>

        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setPasteData("");
              setCustomNote("");
            }}
            data-testid="button-clear-paste"
          >
            Clear
          </Button>
          <Button
            onClick={handlePaste}
            data-testid="button-import-bizzflo"
          >
            <Upload className="h-4 w-4 mr-2" />
            Import Data
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
