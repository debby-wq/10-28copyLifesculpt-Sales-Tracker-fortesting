import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { User } from "lucide-react";

interface StaffMember {
  id: string;
  name: string;
}

interface StaffSelectorProps {
  staff: StaffMember[];
  selectedStaffId: string;
  onSelectStaff: (staffId: string) => void;
}

export function StaffSelector({ staff, selectedStaffId, onSelectStaff }: StaffSelectorProps) {
  const sortedStaff = [...staff].sort((a, b) => a.name.localeCompare(b.name));
  
  return (
    <Select value={selectedStaffId} onValueChange={onSelectStaff}>
      <SelectTrigger className="w-[240px]" data-testid="select-staff">
        <User className="h-4 w-4 mr-2" />
        <SelectValue placeholder="Select staff member" />
      </SelectTrigger>
      <SelectContent>
        {sortedStaff.map((member) => (
          <SelectItem key={member.id} value={member.id}>
            {member.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
