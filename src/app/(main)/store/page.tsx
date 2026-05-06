"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuthStore } from "@/stores/authStore";
import { getSupabase } from "@/lib/supabase/client";
import type { StoreItem } from "@/types/database";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import {
  ShoppingBag,
  Search,
  Coins,
  Sparkles,
  Star,
  Palette,
  MessageSquare,
  Image,
  Award,
  Check,
  Loader2,
  Filter,
} from "lucide-react";

const categories = [
  { key: "all", label: "All", icon: Sparkles },
  { key: "badge", label: "Badges", icon: Award },
  { key: "name_color", label: "Name Colors", icon: Palette },
  { key: "chat_bubble", label: "Chat Bubbles", icon: MessageSquare },
  { key: "profile_bg", label: "Backgrounds", icon: Image },
  { key: "neon_theme", label: "Neon Themes", icon: Star },
];

const rarityConfig = {
  common: { color: "#9ca3af", label: "Common" },
  rare: { color: "#3b82f6", label: "Rare" },
  epic: { color: "#a855f7", label: "Epic" },
  legendary: { color: "#f59e0b", label: "Legendary" },
};

export default function StorePage() {
  const { user, refreshProfile } = useAuthStore();
  const [items, setItems] = useState<StoreItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [buying, setBuying] = useState<string | null>(null);
  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetchItems();
  }, []);

  const fetchItems = async () => {
    const supabase = getSupabase();
    const { data } = await supabase
      .from("store_items")
      .select("*")
      .eq("is_available", true)
      .order("rarity", { ascending: false });

    if (data) setItems(data as StoreItem[]);
    setLoading(false);
  };

  const handlePurchase = async (item: StoreItem) => {
    if (!user) return;
    if (user.unlocked_items?.includes(item.id)) {
      toast.error("You already own this item!");
      return;
    }
    if (user.coins < item.price) {
      toast.error("Not enough coins!");
      return;
    }

    setBuying(item.id);
    try {
      const supabase = getSupabase();

      // Deduct coins
      const { error: coinError } = await supabase
        .from("profiles")
        .update({
          coins: user.coins - item.price,
          unlocked_items: [...(user.unlocked_items || []), item.id],
        })
        .eq("id", user.id);

      if (coinError) throw coinError;

      // Record transaction
      await supabase.from("transactions").insert({
        user_id: user.id,
        item_id: item.id,
        type: "purchase",
        amount: -item.price,
        description: `Purchased ${item.name}`,
      });

      await refreshProfile();
      toast.success(`${item.name} purchased!`, {
        description: `${item.price} coins deducted`,
      });
    } catch {
      toast.error("Purchase failed");
    } finally {
      setBuying(null);
    }
  };

  const filteredItems = items.filter((item) => {
    const matchesCategory =
      category === "all" || item.category === category;
    const matchesSearch = item.name
      .toLowerCase()
      .includes(search.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="px-4 md:px-6 py-4 glass-strong border-b border-glass-border">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-neon" />
            <h1 className="text-lg font-bold">Marketplace</h1>
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-yellow-500/10 border border-yellow-500/20">
            <Coins className="w-4 h-4 text-yellow-400" />
            <span className="text-sm font-bold text-yellow-400">
              {user?.coins?.toLocaleString() || 0}
            </span>
          </div>
        </div>

        <div className="relative mb-3">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search items..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 bg-secondary/50 border-glass-border focus:border-neon h-9"
          />
        </div>

        {/* Category Tabs */}
        <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-hide">
          {categories.map((cat) => (
            <button
              key={cat.key}
              onClick={() => setCategory(cat.key)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
                category === cat.key
                  ? "bg-neon/10 text-neon border border-neon/30"
                  : "text-muted-foreground hover:text-foreground bg-secondary/30"
              }`}
            >
              <cat.icon className="w-3.5 h-3.5" />
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Items Grid */}
      <ScrollArea className="flex-1">
        <div className="p-4 md:p-6">
          {loading ? (
            <div className="flex justify-center py-20">
              <Loader2 className="w-6 h-6 text-neon animate-spin" />
            </div>
          ) : filteredItems.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-20"
            >
              <ShoppingBag className="w-12 h-12 text-neon/20 mx-auto mb-3" />
              <h3 className="font-semibold mb-1">No items found</h3>
              <p className="text-sm text-muted-foreground">
                Check back later for new items!
              </p>
            </motion.div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
              <AnimatePresence mode="popLayout">
                {filteredItems.map((item, i) => {
                  const owned = user?.unlocked_items?.includes(item.id);
                  const rarity = rarityConfig[item.rarity];
                  return (
                    <motion.div
                      key={item.id}
                      layout
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      transition={{ delay: i * 0.03 }}
                      whileHover={{ y: -4, scale: 1.02 }}
                      className="group glass rounded-xl border border-glass-border overflow-hidden"
                    >
                      {/* Preview */}
                      <div
                        className="aspect-square flex items-center justify-center relative overflow-hidden"
                        style={{
                          background: item.css_value
                            ? item.css_value
                            : `linear-gradient(135deg, ${rarity.color}15, ${rarity.color}05)`,
                        }}
                      >
                        <div
                          className="text-4xl"
                          style={{
                            filter: `drop-shadow(0 0 8px ${rarity.color}40)`,
                          }}
                        >
                          {item.category === "badge"
                            ? "🏅"
                            : item.category === "name_color"
                            ? "🎨"
                            : item.category === "chat_bubble"
                            ? "💬"
                            : item.category === "profile_bg"
                            ? "🖼️"
                            : "✨"}
                        </div>
                        <div className="absolute top-2 right-2">
                          <Badge
                            className="text-[10px] px-1.5 py-0"
                            style={{
                              backgroundColor: `${rarity.color}20`,
                              color: rarity.color,
                              borderColor: `${rarity.color}30`,
                            }}
                          >
                            {rarity.label}
                          </Badge>
                        </div>
                        {owned && (
                          <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                            <div className="bg-green-500 rounded-full p-2">
                              <Check className="w-5 h-5 text-white" />
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Info */}
                      <div className="p-3">
                        <h3 className="text-sm font-semibold truncate mb-1">
                          {item.name}
                        </h3>
                        <p className="text-xs text-muted-foreground line-clamp-2 mb-2 min-h-[2rem]">
                          {item.description}
                        </p>

                        {owned ? (
                          <Button
                            size="sm"
                            variant="outline"
                            className="w-full text-green-400 border-green-500/30 h-8 text-xs"
                            disabled
                          >
                            <Check className="w-3 h-3 mr-1" />
                            Owned
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            onClick={() => handlePurchase(item)}
                            disabled={
                              buying === item.id ||
                              (user?.coins || 0) < item.price
                            }
                            className="w-full gradient-neon text-white h-8 text-xs font-semibold"
                          >
                            {buying === item.id ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                              <>
                                <Coins className="w-3 h-3 mr-1" />
                                {item.price.toLocaleString()}
                              </>
                            )}
                          </Button>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
