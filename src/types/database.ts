// ── Database Types ──────────────────────────────────────────────────
export type UserRole = "user" | "admin" | "guest";

export interface Profile {
  id: string;
  username: string;
  display_name: string | null;
  avatar_url: string | null;
  cover_url: string | null;
  bio: string | null;
  coins: number;
  neon_color: string;
  role: UserRole;
  is_banned: boolean;
  ban_reason: string | null;
  equipped_items: string[];
  unlocked_items: string[];
  created_at: string;
  updated_at: string;
}

export interface Room {
  id: string;
  name: string;
  description: string | null;
  owner_id: string;
  icon_url: string | null;
  is_public: boolean;
  is_locked: boolean;
  max_members: number;
  created_at: string;
  updated_at: string;
  // Joined fields
  owner?: Profile;
  member_count?: number;
}

export interface RoomMember {
  id: string;
  room_id: string;
  user_id: string;
  role: "owner" | "moderator" | "member";
  is_muted: boolean;
  is_banned: boolean;
  joined_at: string;
  // Joined
  profile?: Profile;
}

export interface Message {
  id: string;
  room_id: string;
  sender_id: string;
  content: string;
  type: "text" | "image" | "system";
  is_deleted: boolean;
  created_at: string;
  // Joined
  sender?: Profile;
}

export interface StoreItem {
  id: string;
  name: string;
  description: string;
  category: "badge" | "name_color" | "chat_bubble" | "profile_bg" | "neon_theme";
  price: number;
  preview_url: string | null;
  css_value: string | null;
  rarity: "common" | "rare" | "epic" | "legendary";
  is_available: boolean;
  created_at: string;
}

export interface Transaction {
  id: string;
  user_id: string;
  item_id: string | null;
  type: "purchase" | "admin_grant" | "admin_deduct" | "reward";
  amount: number;
  description: string | null;
  created_at: string;
}

export interface UserBan {
  id: string;
  user_id: string | null;
  ip_address: string | null;
  banned_by: string;
  reason: string;
  expires_at: string | null;
  created_at: string;
}

export interface TypingUser {
  user_id: string;
  username: string;
  room_id: string;
}
