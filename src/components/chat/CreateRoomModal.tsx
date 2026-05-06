"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { useAuthStore } from "@/stores/authStore";
import { useChatStore } from "@/stores/chatStore";
import { roomCreateSchema } from "@/lib/validations";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Loader2, Plus, Globe, Lock } from "lucide-react";

interface CreateRoomModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CreateRoomModal({ open, onOpenChange }: CreateRoomModalProps) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isPublic, setIsPublic] = useState(true);
  const [loading, setLoading] = useState(false);
  const user = useAuthStore((s) => s.user);
  const createRoom = useChatStore((s) => s.createRoom);

  const handleCreate = async () => {
    const result = roomCreateSchema.safeParse({
      name,
      description: description || undefined,
      is_public: isPublic,
    });
    if (!result.success) {
      toast.error(result.error.issues[0].message);
      return;
    }
    if (!user) return;

    setLoading(true);
    try {
      const room = await createRoom(name, description, user.id, isPublic);
      if (room) {
        toast.success(`Room "${name}" created!`);
        setName("");
        setDescription("");
        onOpenChange(false);
      } else {
        toast.error("Failed to create room");
      }
    } catch {
      toast.error("Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[420px] glass-strong border-glass-border bg-transparent">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold gradient-neon-text">
            Create Room
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 mt-2">
          <div className="space-y-2">
            <Label className="text-sm text-muted-foreground">Room Name</Label>
            <Input
              placeholder="awesome-room"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="bg-secondary/50 border-glass-border focus:border-neon"
            />
          </div>

          <div className="space-y-2">
            <Label className="text-sm text-muted-foreground">
              Description (optional)
            </Label>
            <Input
              placeholder="What's this room about?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="bg-secondary/50 border-glass-border focus:border-neon"
            />
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => setIsPublic(true)}
              className={`flex-1 flex items-center gap-2 p-3 rounded-xl border transition-all ${
                isPublic
                  ? "border-neon bg-neon/10 text-neon"
                  : "border-glass-border text-muted-foreground hover:text-foreground"
              }`}
            >
              <Globe className="w-4 h-4" />
              <span className="text-sm font-medium">Public</span>
            </button>
            <button
              onClick={() => setIsPublic(false)}
              className={`flex-1 flex items-center gap-2 p-3 rounded-xl border transition-all ${
                !isPublic
                  ? "border-neon bg-neon/10 text-neon"
                  : "border-glass-border text-muted-foreground hover:text-foreground"
              }`}
            >
              <Lock className="w-4 h-4" />
              <span className="text-sm font-medium">Private</span>
            </button>
          </div>

          <Button
            onClick={handleCreate}
            disabled={loading || !name.trim()}
            className="w-full gradient-neon text-white font-semibold h-11 neon-glow"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <Plus className="w-4 h-4 mr-2" />
                Create Room
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
