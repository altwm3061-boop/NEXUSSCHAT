"use client";

import { motion } from "framer-motion";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import type { Message } from "@/types/database";
import { format } from "date-fns";

interface MessageBubbleProps {
  message: Message;
  isOwn: boolean;
}

function formatTime(dateString: string) {
  try {
    return format(new Date(dateString), "HH:mm");
  } catch {
    return "";
  }
}

export function MessageBubble({ message, isOwn }: MessageBubbleProps) {
  const sender = message.sender;
  const neonColor = sender?.neon_color || "#a855f7";

  if (message.type === "system") {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="flex justify-center py-1"
      >
        <span className="text-xs text-muted-foreground bg-secondary/30 px-3 py-1 rounded-full">
          {message.content}
        </span>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 500, damping: 30 }}
      className={`flex gap-2.5 group ${isOwn ? "flex-row-reverse" : ""}`}
    >
      {/* Avatar */}
      {!isOwn && (
        <Avatar className="h-8 w-8 mt-1 border border-glass-border shrink-0">
          <AvatarImage src={sender?.avatar_url || ""} />
          <AvatarFallback
            className="text-[10px] font-bold text-white"
            style={{ backgroundColor: neonColor }}
          >
            {sender?.username?.slice(0, 2).toUpperCase() || "??"}
          </AvatarFallback>
        </Avatar>
      )}

      {/* Bubble */}
      <div className={`max-w-[75%] ${isOwn ? "items-end" : "items-start"}`}>
        {!isOwn && (
          <span
            className="text-xs font-semibold mb-0.5 block"
            style={{ color: neonColor }}
          >
            {sender?.display_name || sender?.username || "Unknown"}
          </span>
        )}
        <div
          className={`relative px-3.5 py-2 rounded-2xl text-sm leading-relaxed ${
            isOwn
              ? "rounded-br-md text-white"
              : "rounded-bl-md bg-secondary/60 text-foreground border border-glass-border"
          }`}
          style={
            isOwn
              ? {
                  background: `linear-gradient(135deg, ${neonColor}, ${neonColor}99)`,
                  boxShadow: `0 2px 12px ${neonColor}30`,
                }
              : undefined
          }
        >
          <p className="break-words whitespace-pre-wrap">{message.content}</p>
        </div>
        <span
          className={`text-[10px] text-muted-foreground mt-0.5 block opacity-0 group-hover:opacity-100 transition-opacity ${
            isOwn ? "text-right" : ""
          }`}
        >
          {formatTime(message.created_at)}
        </span>
      </div>
    </motion.div>
  );
}
