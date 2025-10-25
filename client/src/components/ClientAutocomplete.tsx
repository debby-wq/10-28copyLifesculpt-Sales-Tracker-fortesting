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
import type { Client } from "@shared/schema";

interface ClientAutocompleteProps {
  value: string;
  onChange: (value: string) => void;
  location?: string;
  disabled?: boolean;
  placeholder?: string;
  testId?: string;
}

export function ClientAutocomplete({
  value,
  onChange,
  location,
  disabled = false,
  placeholder = "Select or type client name",
  testId = "input-client",
}: ClientAutocompleteProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState(value);

  // Sync search with value when value changes externally
  useEffect(() => {
    setSearch(value);
  }, [value]);

  // Fetch clients from the database
  const { data: clients } = useQuery<Client[]>({
    queryKey: ['/api/clients', location],
    queryFn: () => 
      fetch(`/api/clients${location ? `?location=${encodeURIComponent(location)}` : ''}`).then(res => res.json()),
    enabled: !!location, // Only fetch if location is set
  });

  // Filter clients based on search input
  const filteredClients = clients?.filter((client) =>
    client.name.toLowerCase().includes(search.toLowerCase())
  ).slice(0, 10) || []; // Limit to 10 results

  const handleSelect = (clientName: string) => {
    setSearch(clientName);
    onChange(clientName);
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
            placeholder="Search or type client name..."
            value={search}
            onValueChange={handleInputChange}
            data-testid="input-client-search"
          />
          <CommandList>
            {filteredClients.length === 0 && search ? (
              <CommandEmpty>
                Press Enter to use "{search}"
              </CommandEmpty>
            ) : (
              <>
                {search && !filteredClients.some(c => c.name.toLowerCase() === search.toLowerCase()) && (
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
                {filteredClients.length > 0 && (
                  <CommandGroup heading="Existing Clients">
                    {filteredClients.map((client) => (
                      <CommandItem
                        key={client.id}
                        value={client.name}
                        onSelect={() => handleSelect(client.name)}
                        data-testid={`option-client-${client.id}`}
                      >
                        <Check
                          className={cn(
                            "mr-2 h-4 w-4",
                            value === client.name ? "opacity-100" : "opacity-0"
                          )}
                        />
                        {client.name}
                        {client.email && (
                          <span className="ml-auto text-xs text-muted-foreground">
                            {client.email}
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
