"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { useChatStore } from "@/stores/chatStore";
import { useAuthStore } from "@/stores/authStore";
import { MessageBubble } from "@/components/chat/MessageBubble";
import { TypingIndicator } from "@/components/chat/TypingIndicator";
import { getSupabase } from "@/lib/supabase/client";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Send,
  ArrowLeft,
  Users,
  Settings,
  Hash,
  Loader2,
  MoreVertical,
  UserMinus,
  Volume2,
  VolumeX,
  AlertTriangle,
  LogOut,
} from "lucide-react";
import { toast } from "sonner";

export default function ChatRoomPage() {
  const params = useParams();
  const router = useRouter();
  const roomId = params.roomId as string;

  const user = useAuthStore((s) => s.user);
  const {
    currentRoom,
    messages,
    members,
    typingUsers,
    isLoadingMessages,
    fetchMessages,
    fetchMembers,
    sendMessage,
    subscribeToRoom,
    unsubscribeFromRoom,
    setCurrentRoom,
    setTyping,
    clearUnread,
    joinRoom,
    leaveRoom,
  } = useChatStore();

  const [input, setInput] = useState("");
  const [showMembers, setShowMembers] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Fetch room data
  useEffect(() => {
    if (!roomId || !user) return;

    const loadRoom = async () => {
      const supabase = getSupabase();
      const { data: room } = await supabase
        .from("rooms")
        .select("*")
        .eq("id", roomId)
        .single();

      if (room) {
        setCurrentRoom(room);
        await joinRoom(roomId, user.id);
        await fetchMessages(roomId);
        await fetchMembers(roomId);
        subscribeToRoom(roomId, user.id, user.username);
        clearUnread(roomId);
      } else {
        toast.error("Room not found");
        router.push("/chat");
      }
    };

    loadRoom();

    return () => {
      unsubscribeFromRoom();
      setCurrentRoom(null);
    };
  }, [roomId, user]);

  // Auto-scroll on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || !user || !roomId) return;
    const content = input.trim();
    setInput("");
    setTyping(roomId, user.id, user.username, false);
    await sendMessage(roomId, content, user.id);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInput(e.target.value);
    if (!user || !roomId) return;

    setTyping(roomId, user.id, user.username, true);
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      setTyping(roomId, user.id, user.username, false);
    }, 2000);
  };

  const handleKick = async (userId: string) => {
    const supabase = getSupabase();
    await supabase
      .from("room_members")
      .delete()
      .eq("room_id", roomId)
      .eq("user_id", userId);
    toast.success("User kicked");
    fetchMembers(roomId);
  };

  const handleMute = async (memberId: string, currentMute: boolean) => {
    const supabase = getSupabase();
    await supabase
      .from("room_members")
      .update({ is_muted: !currentMute })
      .eq("id", memberId);
    toast.success(currentMute ? "User unmuted" : "User muted");
    fetchMembers(roomId);
  };

  const handleBan = async (userId: string) => {
    const supabase = getSupabase();
    await supabase
      .from("room_members")
      .update({ is_banned: true })
      .eq("room_id", roomId)
      .eq("user_id", userId);
    toast.success("User banned from room");
    fetchMembers(roomId);
  };

  const isOwner = currentRoom?.owner_id === user?.id;

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 glass-strong border-b border-glass-border z-10">
        <Button
          size="icon"
          variant="ghost"
          onClick={() => router.push("/chat")}
          className="md:hidden h-8 w-8"
        >
          <ArrowLeft className="w-4 h-4" />
        </Button>

        <div className="w-9 h-9 rounded-lg bg-neon/10 flex items-center justify-center">
          <Hash className="w-4 h-4 text-neon" />
        </div>
        <div className="flex-1 min-w-0">
          <h2 className="font-semibold truncate text-sm">
            {currentRoom?.name || "Loading..."}
          </h2>
          <p className="text-xs text-muted-foreground">
            {members.length} member{members.length !== 1 ? "s" : ""}
          </p>
        </div>
        <Button
          size="icon"
          variant="ghost"
          onClick={() => setShowMembers(!showMembers)}
          className={`h-8 w-8 ${showMembers ? "text-neon" : "text-muted-foreground"}`}
        >
          <Users className="w-4 h-4" />
        </Button>
      </div>

      {/* Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Messages */}
        <div className="flex-1 flex flex-col overflow-hidden">
          <ScrollArea className="flex-1 px-4">
            <div className="space-y-3 py-4">
              {isLoadingMessages ? (
                <div className="flex justify-center py-20">
                  <Loader2 className="w-6 h-6 text-neon animate-spin" />
                </div>
              ) : messages.length === 0 ? (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-center py-20"
                >
                  <Hash className="w-12 h-12 text-neon/20 mx-auto mb-3" />
                  <h3 className="font-semibold mb-1">Welcome to #{currentRoom?.name}</h3>
                  <p className="text-sm text-muted-foreground">
                    Send the first message!
                  </p>
                </motion.div>
              ) : (
                messages.map((msg) => (
                  <MessageBubble
                    key={msg.id}
                    message={msg}
                    isOwn={msg.sender_id === user?.id}
                  />
                ))
              )}
              <div ref={messagesEndRef} />
            </div>
          </ScrollArea>

          {/* Typing Indicator */}
          <TypingIndicator typingUsers={typingUsers} />

          {/* Input */}
          <div className="px-4 py-3 glass-strong border-t border-glass-border">
            <div className="flex gap-2">
              <Input
                placeholder="Type a message..."
                value={input}
                onChange={handleInputChange}
                onKeyDown={(e) => e.key === "Enter" && handleSend()}
                className="bg-secondary/50 border-glass-border focus:border-neon"
              />
              <Button
                size="icon"
                onClick={handleSend}
                disabled={!input.trim()}
                className="gradient-neon text-white h-10 w-10 neon-glow shrink-0"
              >
                <Send className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>

        {/* Members Panel */}
        {showMembers && (
          <motion.div
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 260, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            className="hidden md:flex flex-col border-l border-glass-border glass-strong overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-glass-border">
              <h3 className="text-sm font-semibold">
                Members ({members.length})
              </h3>
            </div>
            <ScrollArea className="flex-1">
              <div className="p-2 space-y-0.5">
                {members.map((member) => (
                  <div
                    key={member.id}
                    className="flex items-center gap-2.5 p-2 rounded-lg hover:bg-secondary/30 group"
                  >
                    <Avatar className="h-7 w-7 border border-glass-border">
                      <AvatarImage src={member.profile?.avatar_url || ""} />
                      <AvatarFallback
                        className="text-[9px] font-bold text-white"
                        style={{
                          backgroundColor:
                            member.profile?.neon_color || "#a855f7",
                        }}
                      >
                        {member.profile?.username
                          ?.slice(0, 2)
                          .toUpperCase() || "??"}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p
                        className="text-sm font-medium truncate"
                        style={{
                          color: member.profile?.neon_color || "#a855f7",
                        }}
                      >
                        {member.profile?.display_name ||
                          member.profile?.username ||
                          "Unknown"}
                      </p>
                      <p className="text-[10px] text-muted-foreground capitalize">
                        {member.role}
                        {member.is_muted && " · Muted"}
                      </p>
                    </div>

                    {isOwner && member.user_id !== user?.id && (
                      <DropdownMenu>
                        <DropdownMenuTrigger className="h-6 w-6 opacity-0 group-hover:opacity-100 flex items-center justify-center rounded-md hover:bg-secondary/80 text-muted-foreground outline-none transition-opacity">
                          <MoreVertical className="w-3 h-3" />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent
                          align="end"
                          className="glass-strong border-glass-border"
                        >
                          <DropdownMenuItem
                            onClick={() =>
                              handleMute(member.id, member.is_muted)
                            }
                          >
                            {member.is_muted ? (
                              <Volume2 className="w-4 h-4 mr-2" />
                            ) : (
                              <VolumeX className="w-4 h-4 mr-2" />
                            )}
                            {member.is_muted ? "Unmute" : "Mute"}
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => handleKick(member.user_id)}
                          >
                            <UserMinus className="w-4 h-4 mr-2" />
                            Kick
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => handleBan(member.user_id)}
                            className="text-destructive"
                          >
                            <AlertTriangle className="w-4 h-4 mr-2" />
                            Ban
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </div>
                ))}
              </div>
            </ScrollArea>
          </motion.div>
        )}
      </div>
    </div>
  );
}
