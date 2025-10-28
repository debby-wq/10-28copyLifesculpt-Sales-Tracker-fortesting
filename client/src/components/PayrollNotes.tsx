import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { StickyNote, Plus, Trash2, Pencil } from "lucide-react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import type { PayrollNote } from "@shared/schema";

interface PayrollNotesProps {
  staffId: string;
  periodId: string;
  isAdmin: boolean;
  className?: string;
}

export function PayrollNotes({ staffId, periodId, isAdmin, className }: PayrollNotesProps) {
  const { toast } = useToast();
  const [newNote, setNewNote] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");

  // Fetch notes for this staff member and period
  const { data: notes = [], isLoading } = useQuery<PayrollNote[]>({
    queryKey: ['/api/payroll-notes', staffId, periodId],
    enabled: !!staffId && !!periodId,
  });

  // Create note mutation
  const createNoteMutation = useMutation({
    mutationFn: async (noteText: string) => {
      return await apiRequest("POST", "/api/payroll-notes", {
        staffId,
        periodId,
        note: noteText,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/payroll-notes', staffId, periodId] });
      setNewNote("");
      toast({
        title: "Note Added",
        description: "Payroll note added successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to add note",
        variant: "destructive",
      });
    },
  });

  // Update note mutation
  const updateNoteMutation = useMutation({
    mutationFn: async ({ id, note }: { id: string; note: string }) => {
      return await apiRequest("PATCH", `/api/payroll-notes/${id}`, { note });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/payroll-notes', staffId, periodId] });
      setEditingId(null);
      setEditText("");
      toast({
        title: "Note Updated",
        description: "Payroll note updated successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update note",
        variant: "destructive",
      });
    },
  });

  // Delete note mutation
  const deleteNoteMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("DELETE", `/api/payroll-notes/${id}`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/payroll-notes', staffId, periodId] });
      toast({
        title: "Note Deleted",
        description: "Payroll note deleted successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete note",
        variant: "destructive",
      });
    },
  });

  const handleAddNote = () => {
    if (!newNote.trim()) {
      toast({
        title: "Error",
        description: "Please enter a note",
        variant: "destructive",
      });
      return;
    }
    createNoteMutation.mutate(newNote);
  };

  const handleEditNote = (note: PayrollNote) => {
    setEditingId(note.id);
    setEditText(note.note);
  };

  const handleSaveEdit = () => {
    if (!editText.trim() || !editingId) return;
    updateNoteMutation.mutate({ id: editingId, note: editText });
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditText("");
  };

  const handleDeleteNote = (id: string) => {
    if (confirm("Are you sure you want to delete this note?")) {
      deleteNoteMutation.mutate(id);
    }
  };

  if (!staffId || !periodId) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <StickyNote className="h-5 w-5" />
            Payroll Notes
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Select a staff member and payroll period to view notes</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <StickyNote className="h-5 w-5" />
          Payroll Notes
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Add new note */}
        <div className="space-y-2">
          <Textarea
            placeholder="Add a note about this payroll period..."
            value={newNote}
            onChange={(e) => setNewNote(e.target.value)}
            rows={3}
            data-testid="input-new-note"
          />
          <Button
            onClick={handleAddNote}
            disabled={createNoteMutation.isPending || !newNote.trim()}
            className="w-full"
            data-testid="button-add-note"
          >
            <Plus className="h-4 w-4 mr-2" />
            {createNoteMutation.isPending ? "Adding..." : "Add Note"}
          </Button>
        </div>

        <Separator />

        {/* Display notes */}
        <div className="space-y-3">
          {isLoading ? (
            <p className="text-sm text-muted-foreground text-center py-4">Loading notes...</p>
          ) : notes.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">No notes yet</p>
          ) : (
            notes.map((note) => (
              <div
                key={note.id}
                className="bg-card border rounded-md p-3 space-y-2 hover-elevate"
                data-testid={`note-${note.id}`}
              >
                {editingId === note.id ? (
                  <div className="space-y-2">
                    <Textarea
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                      rows={3}
                      data-testid={`input-edit-note-${note.id}`}
                    />
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={handleSaveEdit}
                        disabled={updateNoteMutation.isPending || !editText.trim()}
                        data-testid={`button-save-edit-${note.id}`}
                      >
                        {updateNoteMutation.isPending ? "Saving..." : "Save"}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={handleCancelEdit}
                        disabled={updateNoteMutation.isPending}
                        data-testid={`button-cancel-edit-${note.id}`}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <>
                    <p className="text-sm whitespace-pre-wrap" data-testid={`text-note-${note.id}`}>
                      {note.note}
                    </p>
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>
                        By {note.createdBy} on{" "}
                        {note.createdAt ? format(new Date(note.createdAt), "MMM d, yyyy 'at' h:mm a") : "Unknown"}
                        {note.updatedAt && " (edited)"}
                      </span>
                      <div className="flex gap-1">
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-6 w-6"
                          onClick={() => handleEditNote(note)}
                          data-testid={`button-edit-note-${note.id}`}
                        >
                          <Pencil className="h-3 w-3" />
                        </Button>
                        {isAdmin && (
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-6 w-6"
                            onClick={() => handleDeleteNote(note.id)}
                            disabled={deleteNoteMutation.isPending}
                            data-testid={`button-delete-note-${note.id}`}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
}
