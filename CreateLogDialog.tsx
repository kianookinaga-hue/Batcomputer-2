import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Terminal } from "lucide-react";
import { useCreateFieldLog } from "@/hooks/use-bat-data";

export function CreateLogDialog() {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [location, setLocation] = useState("Honolulu");
  const { mutate, isPending } = useCreateFieldLog();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    mutate(
      { text, location },
      {
        onSuccess: () => {
          setOpen(false);
          setText("");
        },
      }
    );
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
          Add Entry
        </Button>
      </DialogTrigger>
      <DialogContent className="bg-[#0b0b0b] border border-[#d22] text-[#d22] max-w-md shadow-[0_0_20px_rgba(221,34,34,0.1)]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-mono uppercase tracking-widest text-sm border-b border-[#3a0000] pb-2">
            <Terminal className="w-4 h-4" />
            New Field Log
          </DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div className="space-y-2">
            <Label className="uppercase text-xs text-[#d22]/70">Location</Label>
            <Input 
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="bg-[#0b0b0b] border-[#3a0000] focus:border-[#d22] focus:ring-1 focus:ring-[#d22] text-[#d22] font-mono text-sm"
            />
          </div>
          
          <div className="space-y-2">
            <Label className="uppercase text-xs text-[#d22]/70">Observation Data</Label>
            <Textarea 
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Enter surveillance details..."
              className="bg-[#0b0b0b] border-[#3a0000] focus:border-[#d22] focus:ring-1 focus:ring-[#d22] text-[#d22] font-mono text-sm min-h-[100px]"
              required
            />
          </div>

          <div className="flex justify-end pt-2">
            <Button 
              type="submit" 
              disabled={isPending}
              className="bg-[#d22] text-[#0b0b0b] hover:bg-[#a00] font-bold uppercase tracking-wider text-xs"
            >
              {isPending ? "Encrypting..." : "Transmit Log"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
