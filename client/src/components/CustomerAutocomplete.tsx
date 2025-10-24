import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Check, ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import type { Customer } from "@shared/schema";

interface CustomerAutocompleteProps {
  value: string;
  onChange: (value: string) => void;
  location?: string;
  disabled?: boolean;
  placeholder?: string;
  testId?: string;
}

export function CustomerAutocomplete({
  value,
  onChange,
  location,
  disabled = false,
  placeholder = "Select or type customer name",
  testId = "input-customer",
}: CustomerAutocompleteProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState(value);

  // Sync search with value when value changes externally
  useEffect(() => {
    setSearch(value);
  }, [value]);

  // Fetch customers from the database
  const { data: customers } = useQuery<Customer[]>({
    queryKey: ['/api/customers', location],
    queryFn: () => 
      fetch(`/api/customers${location ? `?location=${encodeURIComponent(location)}` : ''}`).then(res => res.json()),
    enabled: !!location, // Only fetch if location is set
  });

  // Filter customers based on search input
  const filteredCustomers = customers?.filter((customer) =>
    customer.name.toLowerCase().includes(search.toLowerCase())
  ).slice(0, 10) || []; // Limit to 10 results

  const handleSelect = (customerName: string) => {
    setSearch(customerName);
    onChange(customerName);
    setOpen(false);
  };

  const handleInputChange = (newValue: string) => {
    setSearch(newValue);
    onChange(newValue);
    if (newValue && !open) {
      setOpen(true);
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between font-normal"
          disabled={disabled}
          data-testid={testId}
        >
          <span className={cn(!search && "text-muted-foreground")}>
            {search || placeholder}
          </span>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-full p-0" align="start">
        <Command shouldFilter={false}>
          <CommandInput
            placeholder="Search or type customer name..."
            value={search}
            onValueChange={handleInputChange}
            data-testid="input-customer-search"
          />
          <CommandList>
            {filteredCustomers.length === 0 && search ? (
              <CommandEmpty>
                Press Enter to use "{search}"
              </CommandEmpty>
            ) : (
              <>
                {search && !filteredCustomers.some(c => c.name.toLowerCase() === search.toLowerCase()) && (
                  <CommandGroup heading="Create New">
                    <CommandItem
                      value={search}
                      onSelect={() => handleSelect(search)}
                      data-testid="option-create-new"
                    >
                      Use "{search}"
                    </CommandItem>
                  </CommandGroup>
                )}
                {filteredCustomers.length > 0 && (
                  <CommandGroup heading="Existing Customers">
                    {filteredCustomers.map((customer) => (
                      <CommandItem
                        key={customer.id}
                        value={customer.name}
                        onSelect={() => handleSelect(customer.name)}
                        data-testid={`option-customer-${customer.id}`}
                      >
                        <Check
                          className={cn(
                            "mr-2 h-4 w-4",
                            value === customer.name ? "opacity-100" : "opacity-0"
                          )}
                        />
                        {customer.name}
                        {customer.email && (
                          <span className="ml-auto text-xs text-muted-foreground">
                            {customer.email}
                          </span>
                        )}
                      </CommandItem>
                    ))}
                  </CommandGroup>
                )}
              </>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
