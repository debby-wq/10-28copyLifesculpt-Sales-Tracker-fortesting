import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { format, parseISO } from "date-fns";
import { Loader2 } from "lucide-react";

interface BalanceForwardInputProps {
  staffId: string;
  periodId: string;
  month: string; // Format: "2025-10"
}

export function BalanceForwardInput({ staffId, periodId, month }: BalanceForwardInputProps) {
  const [inputValue, setInputValue] = useState("");
  const [debouncedValue, setDebouncedValue] = useState("");

  // Fetch current balance forward
  const { data: balances = [], isLoading } = useQuery<any[]>({
    queryKey: ['/api/balance-forward', staffId, periodId],
    queryFn: async () => {
      const response = await fetch(`/api/balance-forward/${staffId}/${periodId}`);
      if (!response.ok) throw new Error('Failed to fetch balance forward');
      return response.json();
    },
    enabled: !!staffId && !!periodId,
  });

  // Find the balance for this specific month
  const currentBalance = balances.find(b => b.month === month);

  // Initialize input value when data loads
  useEffect(() => {
    if (currentBalance && !inputValue) {
      const amount = currentBalance.amount || '0';
      setInputValue(amount === '0' ? '' : amount);
      setDebouncedValue(amount === '0' ? '' : amount);
    }
  }, [currentBalance, inputValue]);

  // Debounce input changes
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(inputValue);
    }, 500);

    return () => clearTimeout(timer);
  }, [inputValue]);

  // Mutation to save balance forward
  const saveMutation = useMutation({
    mutationFn: async (amount: string) => {
      return await apiRequest(`/api/balance-forward/${staffId}/${periodId}/${month}`, {
        method: 'PUT',
        body: { amount: amount || '0' },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/balance-forward', staffId, periodId] });
      // Invalidate sales entries with all variations of query keys
      queryClient.invalidateQueries({ 
        predicate: (query) => {
          const key = query.queryKey;
          return key[0] === '/api/sales-entries' && key[1] === staffId;
        }
      });
      queryClient.invalidateQueries({ 
        predicate: (query) => {
          const key = query.queryKey;
          return key[0] === '/api/monthly-summaries' && key[1] === staffId;
        }
      });
    },
  });

  // Save when debounced value changes (normalize empty string and "0" to be equivalent)
  useEffect(() => {
    const normalizedDebounced = debouncedValue || '0';
    const normalizedCurrent = currentBalance?.amount || '0';
    
    if (normalizedDebounced !== normalizedCurrent && debouncedValue !== undefined) {
      saveMutation.mutate(debouncedValue);
    }
  }, [debouncedValue, currentBalance?.amount]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    // Allow empty string, numbers, and decimals
    if (value === '' || /^\d*\.?\d*$/.test(value)) {
      setInputValue(value);
    }
  };

  const monthDate = parseISO(`${month}-01`);
  const monthLabel = format(monthDate, 'MMMM yyyy');

  return (
    <div className="flex items-center gap-4">
      <Label htmlFor={`balance-${month}`} className="min-w-[120px]">
        {monthLabel}:
      </Label>
      <div className="flex items-center gap-2 flex-1">
        <span className="text-sm text-muted-foreground">$</span>
        <Input
          id={`balance-${month}`}
          type="text"
          value={inputValue}
          onChange={handleChange}
          placeholder="0.00"
          className="max-w-[200px]"
          data-testid={`input-balance-forward-${month}`}
          disabled={isLoading}
        />
        {saveMutation.isPending && (
          <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
        )}
      </div>
    </div>
  );
}
