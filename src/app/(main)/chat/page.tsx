"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import { useChatStore } from "@/stores/chatStore";
import { useAuthStore } from "@/stores/authStore";
import { CreateRoomModal } from "@/components/chat/CreateRoomModal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  MessageCircle,
  Plus,
  Search,
  Hash,
  Users,
  Globe,
  Lock,
  Loader2,
  Sparkles,
} from "lucide-react";

export default function ChatPage() {
  const { rooms, fetchRooms, isLoadingRooms, unreadCounts } = useChatStore();
  const user = useAuthStore((s) => s.user);
  const [search, setSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);

  useEffect(() => {
    fetchRooms();
  }, [fetchRooms]);

  const filteredRooms = rooms.filter((r) =>
    r.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="px-4 md:px-6 py-4 glass-strong border-b border-glass-border">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <MessageCircle className="w-5 h-5 text-neon" />
            <h1 className="text-lg font-bold">Chat Rooms</h1>
          </div>
          <Button
            size="sm"
            onClick={() => setCreateOpen(true)}
            className="gradient-neon text-white font-medium neon-glow"
          >
            <Plus className="w-4 h-4 mr-1" />
            New Room
          </Button>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search rooms..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 bg-secondary/50 border-glass-border focus:border-neon h-9"
          />
        </div>
      </div>

      {/* Room List */}
      <ScrollArea className="flex-1">
        <div className="p-4 md:p-6 space-y-2">
          {isLoadingRooms ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="w-6 h-6 text-neon animate-spin" />
            </div>
          ) : filteredRooms.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center py-20"
            >
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-secondary/50 mb-4">
                <Sparkles className="w-8 h-8 text-neon/50" />
              </div>
              <h3 className="text-lg font-semibold mb-2">No rooms yet</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Be the first to create a room!
              </p>
              <Button
                onClick={() => setCreateOpen(true)}
                className="gradient-neon text-white"
              >
                <Plus className="w-4 h-4 mr-1" />
                Create Room
              </Button>
            </motion.div>
          ) : (
            filteredRooms.map((room, i) => {
              const unread = unreadCounts[room.id] || 0;
              return (
                <motion.div
                  key={room.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                >
                  <Link href={`/chat/${room.id}`}>
                    <div className="group flex items-center gap-4 p-4 rounded-xl glass border border-glass-border hover:border-neon/30 transition-all cursor-pointer">
                      <div className="w-11 h-11 rounded-xl bg-neon/10 flex items-center justify-center group-hover:bg-neon/20 transition-colors">
                        <Hash className="w-5 h-5 text-neon" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                          <h3 className="font-semibold truncate group-hover:text-neon transition-colors">
                            {room.name}
                          </h3>
                          {room.is_public ? (
                            <Globe className="w-3.5 h-3.5 text-muted-foreground" />
                          ) : (
                            <Lock className="w-3.5 h-3.5 text-muted-foreground" />
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground truncate">
                          {room.description || "No description"}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {unread > 0 && (
                          <Badge className="gradient-neon text-white text-xs h-5 min-w-[20px] px-1.5">
                            {unread}
                          </Badge>
                        )}
                        <Users className="w-4 h-4 text-muted-foreground" />
                      </div>
                    </div>
                  </Link>
                </motion.div>
              );
            })
          )}
        </div>
      </ScrollArea>

      <CreateRoomModal open={createOpen} onOpenChange={setCreateOpen} />
    </div>
  );
}
