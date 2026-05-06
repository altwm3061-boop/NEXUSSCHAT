"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/authStore";
import { getSupabase } from "@/lib/supabase/client";
import type { Profile, Room } from "@/types/database";
import { coinTransactionSchema } from "@/lib/validations";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import {
  Shield,
  Users,
  MessageCircle,
  Coins,
  Ban,
  Search,
  Plus,
  Minus,
  Loader2,
  Lock,
  Unlock,
  Trash2,
  AlertTriangle,
  Activity,
  TrendingUp,
  ShoppingBag,
  Crown,
} from "lucide-react";

export default function AdminPanel() {
  const { user } = useAuthStore();
  const router = useRouter();
  const [allUsers, setAllUsers] = useState<Profile[]>([]);
  const [allRooms, setAllRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchUsers, setSearchUsers] = useState("");
  const [searchRooms, setSearchRooms] = useState("");
  const [coinModalOpen, setCoinModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<Profile | null>(null);
  const [coinAmount, setCoinAmount] = useState("");
  const [coinAction, setCoinAction] = useState<"grant" | "deduct">("grant");
  const [processing, setProcessing] = useState(false);

  // Stats
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalRooms: 0,
    totalMessages: 0,
    totalCoinsInCirculation: 0,
  });

  useEffect(() => {
    if (!user || user.role !== "admin") {
      router.push("/chat");
      return;
    }
    fetchData();
  }, [user, router]);

  const fetchData = async () => {
    const supabase = getSupabase();

    const [usersRes, roomsRes, messagesCount] = await Promise.all([
      supabase.from("profiles").select("*").order("created_at", { ascending: false }),
      supabase.from("rooms").select("*").order("created_at", { ascending: false }),
      supabase.from("messages").select("id", { count: "exact", head: true }),
    ]);

    const users = (usersRes.data || []) as Profile[];
    const rooms = (roomsRes.data || []) as Room[];

    setAllUsers(users);
    setAllRooms(rooms);
    setStats({
      totalUsers: users.length,
      totalRooms: rooms.length,
      totalMessages: messagesCount.count || 0,
      totalCoinsInCirculation: users.reduce((sum, u) => sum + (u.coins || 0), 0),
    });
    setLoading(false);
  };

  const handleCoinTransaction = async () => {
    if (!selectedUser || !coinAmount) return;
    const amount = parseInt(coinAmount);
    const result = coinTransactionSchema.safeParse({
      user_id: selectedUser.id,
      amount,
      type: coinAction === "grant" ? "admin_grant" : "admin_deduct",
    });
    if (!result.success) {
      toast.error(result.error.issues[0].message);
      return;
    }

    setProcessing(true);
    try {
      const supabase = getSupabase();
      const newCoins =
        coinAction === "grant"
          ? selectedUser.coins + amount
          : Math.max(0, selectedUser.coins - amount);

      await supabase
        .from("profiles")
        .update({ coins: newCoins })
        .eq("id", selectedUser.id);

      await supabase.from("transactions").insert({
        user_id: selectedUser.id,
        type: coinAction === "grant" ? "admin_grant" : "admin_deduct",
        amount: coinAction === "grant" ? amount : -amount,
        description: `Admin ${coinAction}: ${amount} coins`,
      });

      toast.success(
        `${coinAction === "grant" ? "Granted" : "Deducted"} ${amount} coins ${
          coinAction === "grant" ? "to" : "from"
        } ${selectedUser.username}`
      );
      setCoinModalOpen(false);
      setCoinAmount("");
      fetchData();
    } catch {
      toast.error("Transaction failed");
    } finally {
      setProcessing(false);
    }
  };

  const handleBanUser = async (userId: string, currentBan: boolean) => {
    const supabase = getSupabase();
    await supabase
      .from("profiles")
      .update({ is_banned: !currentBan })
      .eq("id", userId);

    toast.success(currentBan ? "User unbanned" : "User banned");
    fetchData();
  };

  const handleLockRoom = async (roomId: string, currentLock: boolean) => {
    const supabase = getSupabase();
    await supabase
      .from("rooms")
      .update({ is_locked: !currentLock })
      .eq("id", roomId);

    toast.success(currentLock ? "Room unlocked" : "Room locked");
    fetchData();
  };

  const handleDeleteRoom = async (roomId: string) => {
    const supabase = getSupabase();
    await supabase.from("messages").delete().eq("room_id", roomId);
    await supabase.from("room_members").delete().eq("room_id", roomId);
    await supabase.from("rooms").delete().eq("id", roomId);
    toast.success("Room deleted");
    fetchData();
  };

  if (user?.role !== "admin") return null;

  const filteredUsers = allUsers.filter(
    (u) =>
      u.username?.toLowerCase().includes(searchUsers.toLowerCase()) ||
      u.display_name?.toLowerCase().includes(searchUsers.toLowerCase())
  );

  const filteredRooms = allRooms.filter((r) =>
    r.name.toLowerCase().includes(searchRooms.toLowerCase())
  );

  const statCards = [
    { label: "Total Users", value: stats.totalUsers, icon: Users, color: "#a855f7" },
    { label: "Active Rooms", value: stats.totalRooms, icon: MessageCircle, color: "#06b6d4" },
    { label: "Messages Sent", value: stats.totalMessages, icon: Activity, color: "#22d3ee" },
    { label: "Coins in Circulation", value: stats.totalCoinsInCirculation, icon: Coins, color: "#f59e0b" },
  ];

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="px-4 md:px-6 py-4 glass-strong border-b border-glass-border">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-xl bg-red-500/10 flex items-center justify-center">
            <Shield className="w-5 h-5 text-red-400" />
          </div>
          <div>
            <h1 className="text-lg font-bold">Admin Dashboard</h1>
            <p className="text-xs text-muted-foreground">Master Control Panel</p>
          </div>
        </div>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-4 md:p-6 space-y-6">
          {loading ? (
            <div className="flex justify-center py-20">
              <Loader2 className="w-6 h-6 text-neon animate-spin" />
            </div>
          ) : (
            <>
              {/* Stats Grid */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                {statCards.map((stat, i) => (
                  <motion.div
                    key={stat.label}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.1 }}
                    className="glass rounded-xl p-4 border border-glass-border"
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <stat.icon className="w-4 h-4" style={{ color: stat.color }} />
                      <span className="text-xs text-muted-foreground">{stat.label}</span>
                    </div>
                    <p className="text-2xl font-bold" style={{ color: stat.color }}>
                      {stat.value.toLocaleString()}
                    </p>
                  </motion.div>
                ))}
              </div>

              {/* Tabs */}
              <Tabs defaultValue="users" className="w-full">
                <TabsList className="w-full bg-secondary/50 border border-glass-border">
                  <TabsTrigger value="users" className="flex-1 data-[state=active]:bg-neon/10 data-[state=active]:text-neon">
                    <Users className="w-4 h-4 mr-1.5" />
                    Users
                  </TabsTrigger>
                  <TabsTrigger value="rooms" className="flex-1 data-[state=active]:bg-neon/10 data-[state=active]:text-neon">
                    <MessageCircle className="w-4 h-4 mr-1.5" />
                    Rooms
                  </TabsTrigger>
                </TabsList>

                {/* Users Tab */}
                <TabsContent value="users" className="mt-4">
                  <div className="relative mb-3">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      placeholder="Search users..."
                      value={searchUsers}
                      onChange={(e) => setSearchUsers(e.target.value)}
                      className="pl-10 bg-secondary/50 border-glass-border h-9"
                    />
                  </div>
                  <div className="space-y-2">
                    {filteredUsers.map((u) => (
                      <motion.div
                        key={u.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="flex items-center gap-3 p-3 rounded-xl glass border border-glass-border"
                      >
                        <div
                          className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold text-white"
                          style={{ backgroundColor: u.neon_color || "#a855f7" }}
                        >
                          {u.username?.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              className="text-sm font-semibold truncate"
                              style={{ color: u.neon_color }}
                            >
                              {u.display_name || u.username}
                            </span>
                            {u.role === "admin" && (
                              <Crown className="w-3.5 h-3.5 text-yellow-400" />
                            )}
                            {u.is_banned && (
                              <Badge variant="destructive" className="text-[10px] px-1 py-0">
                                Banned
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground">
                            @{u.username} · {u.coins} coins
                          </p>
                        </div>
                        <div className="flex gap-1.5">
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => {
                              setSelectedUser(u);
                              setCoinModalOpen(true);
                            }}
                            className="h-7 w-7 text-yellow-400 hover:text-yellow-300"
                          >
                            <Coins className="w-3.5 h-3.5" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => handleBanUser(u.id, u.is_banned)}
                            className={`h-7 w-7 ${
                              u.is_banned ? "text-green-400" : "text-red-400"
                            }`}
                          >
                            {u.is_banned ? (
                              <Unlock className="w-3.5 h-3.5" />
                            ) : (
                              <Ban className="w-3.5 h-3.5" />
                            )}
                          </Button>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </TabsContent>

                {/* Rooms Tab */}
                <TabsContent value="rooms" className="mt-4">
                  <div className="relative mb-3">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      placeholder="Search rooms..."
                      value={searchRooms}
                      onChange={(e) => setSearchRooms(e.target.value)}
                      className="pl-10 bg-secondary/50 border-glass-border h-9"
                    />
                  </div>
                  <div className="space-y-2">
                    {filteredRooms.map((room) => (
                      <motion.div
                        key={room.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="flex items-center gap-3 p-3 rounded-xl glass border border-glass-border"
                      >
                        <div className="w-9 h-9 rounded-lg bg-neon/10 flex items-center justify-center">
                          <MessageCircle className="w-4 h-4 text-neon" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold truncate">
                              {room.name}
                            </span>
                            {room.is_locked && (
                              <Badge variant="outline" className="text-[10px] px-1 py-0 text-yellow-400 border-yellow-500/30">
                                Locked
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground truncate">
                            {room.description || "No description"}
                          </p>
                        </div>
                        <div className="flex gap-1.5">
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() =>
                              handleLockRoom(room.id, room.is_locked)
                            }
                            className={`h-7 w-7 ${
                              room.is_locked ? "text-green-400" : "text-yellow-400"
                            }`}
                          >
                            {room.is_locked ? (
                              <Unlock className="w-3.5 h-3.5" />
                            ) : (
                              <Lock className="w-3.5 h-3.5" />
                            )}
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => handleDeleteRoom(room.id)}
                            className="h-7 w-7 text-red-400"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </TabsContent>
              </Tabs>
            </>
          )}
        </div>
      </ScrollArea>

      {/* Coin Modal */}
      <Dialog open={coinModalOpen} onOpenChange={setCoinModalOpen}>
        <DialogContent className="sm:max-w-[380px] glass-strong border-glass-border bg-transparent">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">
              Manage Coins — {selectedUser?.username}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Current balance:{" "}
              <span className="text-yellow-400 font-bold">
                {selectedUser?.coins?.toLocaleString()} coins
              </span>
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setCoinAction("grant")}
                className={`flex-1 flex items-center justify-center gap-2 p-3 rounded-xl border transition-all ${
                  coinAction === "grant"
                    ? "border-green-500 bg-green-500/10 text-green-400"
                    : "border-glass-border text-muted-foreground"
                }`}
              >
                <Plus className="w-4 h-4" />
                Grant
              </button>
              <button
                onClick={() => setCoinAction("deduct")}
                className={`flex-1 flex items-center justify-center gap-2 p-3 rounded-xl border transition-all ${
                  coinAction === "deduct"
                    ? "border-red-500 bg-red-500/10 text-red-400"
                    : "border-glass-border text-muted-foreground"
                }`}
              >
                <Minus className="w-4 h-4" />
                Deduct
              </button>
            </div>
            <div className="space-y-2">
              <Label className="text-sm text-muted-foreground">Amount</Label>
              <Input
                type="number"
                placeholder="100"
                value={coinAmount}
                onChange={(e) => setCoinAmount(e.target.value)}
                className="bg-secondary/50 border-glass-border"
              />
            </div>
            <Button
              onClick={handleCoinTransaction}
              disabled={processing || !coinAmount}
              className={`w-full font-semibold h-11 ${
                coinAction === "grant"
                  ? "bg-green-600 hover:bg-green-700"
                  : "bg-red-600 hover:bg-red-700"
              } text-white`}
            >
              {processing ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <Coins className="w-4 h-4 mr-2" />
                  {coinAction === "grant" ? "Grant" : "Deduct"} Coins
                </>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
