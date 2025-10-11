import { useState } from "react";
import { StaffSelector } from "../StaffSelector";

export default function StaffSelectorExample() {
  const [selectedStaff, setSelectedStaff] = useState("staff1");
  
  const mockStaff = [
    { id: "staff1", name: "John Smith" },
    { id: "staff2", name: "Sarah Johnson" },
    { id: "staff3", name: "Mike Williams" },
  ];

  return (
    <StaffSelector 
      staff={mockStaff} 
      selectedStaffId={selectedStaff}
      onSelectStaff={setSelectedStaff}
    />
  );
}
