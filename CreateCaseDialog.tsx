import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Plus, FileWarning } from "lucide-react";
import { useCreateCase } from "@/hooks/use-bat-data";

export function CreateCaseDialog() {
  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState({
    caseId: `CASE-${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`,
    crimeType: "Burglary",
    status: "Open",
    date: new Date().toISOString().split('T')[0],
    location: "Downtown",
    source: "Scanner",
    notes: ""
  });
  
  const { mutate, isPending } = useCreateCase();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    mutate(
      formData,
      {
        onSuccess: () => {
          setOpen(false);
          setFormData(prev => ({
            ...prev,
            caseId: `CASE-${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`,
            notes: ""
          }));
        },
      }
    );
  };

  const handleChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button 
          variant="outline" 
          size="sm" 
          className="border-[#d22] text-[#d22] hover:bg-[#d22] hover:text-[#0b0b0b] uppercase text-xs tracking-wider"
        >
          <Plus className="w-3 h-3 mr-2" />
          Open File
        </Button>
      </DialogTrigger>
      <DialogContent className="bg-[#0b0b0b] border border-[#d22] text-[#d22] max-w-lg shadow-[0_0_20px_rgba(221,34,34,0.1)]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-mono uppercase tracking-widest text-sm border-b border-[#3a0000] pb-2">
            <FileWarning className="w-4 h-4" />
            New Case File
          </DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="uppercase text-xs text-[#d22]/70">Case ID</Label>
              <Input 
                value={formData.caseId}
                onChange={(e) => handleChange("caseId", e.target.value)}
                className="bg-[#0b0b0b] border-[#3a0000] focus:border-[#d22] focus:ring-1 focus:ring-[#d22] text-[#d22] font-mono text-sm"
                required
              />
            </div>
            <div className="space-y-2">
              <Label className="uppercase text-xs text-[#d22]/70">Date</Label>
              <Input 
                type="date"
                value={formData.date}
                onChange={(e) => handleChange("date", e.target.value)}
                className="bg-[#0b0b0b] border-[#3a0000] focus:border-[#d22] focus:ring-1 focus:ring-[#d22] text-[#d22] font-mono text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="uppercase text-xs text-[#d22]/70">Crime Type</Label>
              <Input 
                value={formData.crimeType}
                onChange={(e) => handleChange("crimeType", e.target.value)}
                className="bg-[#0b0b0b] border-[#3a0000] focus:border-[#d22] focus:ring-1 focus:ring-[#d22] text-[#d22] font-mono text-sm"
              />
            </div>
            <div className="space-y-2">
              <Label className="uppercase text-xs text-[#d22]/70">Status</Label>
              <select 
                value={formData.status}
                onChange={(e) => handleChange("status", e.target.value)}
                className="w-full bg-[#0b0b0b] border border-[#3a0000] focus:border-[#d22] focus:ring-1 focus:ring-[#d22] text-[#d22] font-mono text-sm h-10 px-3 py-2 rounded-none"
              >
                <option value="Open">Open</option>
                <option value="Closed">Closed</option>
                <option value="Pending">Pending</option>
                <option value="Cold">Cold</option>
              </select>
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="uppercase text-xs text-[#d22]/70">Location</Label>
              <Input 
                value={formData.location}
                onChange={(e) => handleChange("location", e.target.value)}
                className="bg-[#0b0b0b] border-[#3a0000] focus:border-[#d22] focus:ring-1 focus:ring-[#d22] text-[#d22] font-mono text-sm"
              />
            </div>
            <div className="space-y-2">
              <Label className="uppercase text-xs text-[#d22]/70">Source</Label>
              <Input 
                value={formData.source}
                onChange={(e) => handleChange("source", e.target.value)}
                className="bg-[#0b0b0b] border-[#3a0000] focus:border-[#d22] focus:ring-1 focus:ring-[#d22] text-[#d22] font-mono text-sm"
              />
            </div>
          </div>
          
          <div className="space-y-2">
            <Label className="uppercase text-xs text-[#d22]/70">Case Notes</Label>
            <Textarea 
              value={formData.notes}
              onChange={(e) => handleChange("notes", e.target.value)}
              placeholder="Case details..."
              className="bg-[#0b0b0b] border-[#3a0000] focus:border-[#d22] focus:ring-1 focus:ring-[#d22] text-[#d22] font-mono text-sm min-h-[80px]"
            />
          </div>

          <div className="flex justify-end pt-2">
            <Button 
              type="submit" 
              disabled={isPending}
              className="bg-[#d22] text-[#0b0b0b] hover:bg-[#a00] font-bold uppercase tracking-wider text-xs"
            >
              {isPending ? "Processing..." : "Init Case File"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
