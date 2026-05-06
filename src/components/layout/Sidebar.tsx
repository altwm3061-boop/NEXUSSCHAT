"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useAuthStore } from "@/stores/authStore";
import { useChatStore } from "@/stores/chatStore";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { CreateRoomModal } from "@/components/chat/CreateRoomModal";
import {
  MessageCircle,
  ShoppingBag,
  User,
  Shield,
  LogOut,
  Plus,
  Zap,
  Coins,
  Hash,
  ChevronLeft,
  ChevronRight,
  Settings,
} from "lucide-react";
import { toast } from "sonner";

const navItems = [
  { href: "/chat", icon: MessageCircle, label: "Chat" },
  { href: "/store", icon: ShoppingBag, label: "Store" },
  { href: "/profile", icon: User, label: "Profile" },
];

export function Sidebar() {
  const pathname = usePathname();
  const { user, signOut } = useAuthStore();
  const { rooms, unreadCounts } = useChatStore();
  const [collapsed, setCollapsed] = useState(false);
  const [createRoomOpen, setCreateRoomOpen] = useState(false);

  const handleSignOut = async () => {
    await signOut();
    toast.success("Signed out successfully");
  };

  return (
    <>
      <motion.aside
        animate={{ width: collapsed ? 72 : 280 }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
        className="h-full flex flex-col glass-strong border-r border-glass-border relative z-20"
      >
        {/* Logo */}
        <div className="flex items-center gap-3 px-4 py-5 min-h-[72px]">
          <div className="w-10 h-10 min-w-[40px] rounded-xl gradient-neon flex items-center justify-center neon-glow">
            <Zap className="w-5 h-5 text-white" />
          </div>
          <AnimatePresence>
            {!collapsed && (
              <motion.span
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                className="text-lg font-bold gradient-neon-text whitespace-nowrap"
              >
                NexusChat
              </motion.span>
            )}
          </AnimatePresence>
        </div>

        <Separator className="bg-glass-border" />

        {/* Nav Links */}
        <nav className="px-2 py-3 space-y-1">
          {navItems.map((item) => {
            const isActive = pathname.startsWith(item.href);
            return (
              <Link key={item.href} href={item.href}>
                <motion.div
                  whileHover={{ x: 2 }}
                  whileTap={{ scale: 0.98 }}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all cursor-pointer ${
                    isActive
                      ? "bg-neon/10 text-neon neon-glow"
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
                  }`}
                >
                  <item.icon className="w-5 h-5 min-w-[20px]" />
                  <AnimatePresence>
                    {!collapsed && (
                      <motion.span
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="text-sm font-medium whitespace-nowrap"
                      >
                        {item.label}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </motion.div>
              </Link>
            );
          })}

          {user?.role === "admin" && (
            <Link href="/admin-panel">
              <motion.div
                whileHover={{ x: 2 }}
                whileTap={{ scale: 0.98 }}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all cursor-pointer ${
                  pathname === "/admin-panel"
                    ? "bg-red-500/10 text-red-400"
                    : "text-muted-foreground hover:text-red-400 hover:bg-red-500/5"
                }`}
              >
                <Shield className="w-5 h-5 min-w-[20px]" />
                <AnimatePresence>
                  {!collapsed && (
                    <motion.span
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="text-sm font-medium whitespace-nowrap"
                    >
                      Admin Panel
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.div>
            </Link>
          )}
        </nav>

        <Separator className="bg-glass-border mx-4" />

        {/* Rooms */}
        <div className="flex-1 overflow-hidden flex flex-col">
          <div className="flex items-center justify-between px-4 py-3">
            <AnimatePresence>
              {!collapsed && (
                <motion.span
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="text-xs font-semibold text-muted-foreground uppercase tracking-wider"
                >
                  Rooms
                </motion.span>
              )}
            </AnimatePresence>
            <Button
              size="icon"
              variant="ghost"
              onClick={() => setCreateRoomOpen(true)}
              className="h-7 w-7 text-muted-foreground hover:text-neon"
            >
              <Plus className="w-4 h-4" />
            </Button>
          </div>

          <ScrollArea className="flex-1 px-2">
            <div className="space-y-0.5 pb-4">
              {rooms.map((room) => {
                const isActive = pathname === `/chat/${room.id}`;
                const unread = unreadCounts[room.id] || 0;
                return (
                  <Link key={room.id} href={`/chat/${room.id}`}>
                    <motion.div
                      whileHover={{ x: 2 }}
                      className={`flex items-center gap-2.5 px-3 py-2 rounded-lg transition-all cursor-pointer ${
                        isActive
                          ? "bg-neon/10 text-foreground"
                          : "text-muted-foreground hover:text-foreground hover:bg-secondary/30"
                      }`}
                    >
                      <Hash className="w-4 h-4 min-w-[16px] opacity-50" />
                      <AnimatePresence>
                        {!collapsed && (
                          <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="flex-1 flex items-center justify-between min-w-0"
                          >
                            <span className="text-sm truncate">
                              {room.name}
                            </span>
                            {unread > 0 && (
                              <Badge
                                variant="default"
                                className="h-5 min-w-[20px] px-1.5 text-xs gradient-neon text-white"
                              >
                                {unread}
                              </Badge>
                            )}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.div>
                  </Link>
                );
              })}
            </div>
          </ScrollArea>
        </div>

        <Separator className="bg-glass-border" />

        {/* User Footer */}
        <div className="p-3">
          <div className="flex items-center gap-3 p-2 rounded-xl bg-secondary/30">
            <Avatar className="h-9 w-9 border border-glass-border">
              <AvatarImage src={user?.avatar_url || ""} />
              <AvatarFallback
                className="text-xs font-bold"
                style={{ backgroundColor: user?.neon_color || "#a855f7" }}
              >
                {user?.username?.slice(0, 2).toUpperCase() || "??"}
              </AvatarFallback>
            </Avatar>
            <AnimatePresence>
              {!collapsed && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex-1 min-w-0"
                >
                  <p
                    className="text-sm font-semibold truncate"
                    style={{ color: user?.neon_color || "#a855f7" }}
                  >
                    {user?.display_name || user?.username || "Guest"}
                  </p>
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <Coins className="w-3 h-3 text-yellow-400" />
                    {user?.coins?.toLocaleString() || 0}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
            <AnimatePresence>
              {!collapsed && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={handleSignOut}
                    className="h-8 w-8 text-muted-foreground hover:text-destructive"
                  >
                    <LogOut className="w-4 h-4" />
                  </Button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Collapse Toggle */}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="absolute -right-3 top-20 w-6 h-6 rounded-full bg-secondary border border-glass-border flex items-center justify-center text-muted-foreground hover:text-foreground z-30"
        >
          {collapsed ? (
            <ChevronRight className="w-3 h-3" />
          ) : (
            <ChevronLeft className="w-3 h-3" />
          )}
        </button>
      </motion.aside>

      <CreateRoomModal open={createRoomOpen} onOpenChange={setCreateRoomOpen} />
    </>
  );
}
