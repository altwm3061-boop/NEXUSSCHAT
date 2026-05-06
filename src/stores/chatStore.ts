"use client";

import { create } from "zustand";
import { getSupabase } from "@/lib/supabase/client";
import type { Room, Message, RoomMember, TypingUser } from "@/types/database";
import type { RealtimeChannel } from "@supabase/supabase-js";

interface ChatState {
  rooms: Room[];
  currentRoom: Room | null;
  messages: Message[];
  members: RoomMember[];
  typingUsers: TypingUser[];
  unreadCounts: Record<string, number>;
  isLoadingRooms: boolean;
  isLoadingMessages: boolean;
  channel: RealtimeChannel | null;

  // Actions
  fetchRooms: () => Promise<void>;
  fetchMessages: (roomId: string) => Promise<void>;
  fetchMembers: (roomId: string) => Promise<void>;
  setCurrentRoom: (room: Room | null) => void;
  sendMessage: (roomId: string, content: string, senderId: string) => Promise<void>;
  subscribeToRoom: (roomId: string, userId: string, username: string) => void;
  unsubscribeFromRoom: () => void;
  createRoom: (name: string, description: string, ownerId: string, isPublic: boolean) => Promise<Room | null>;
  joinRoom: (roomId: string, userId: string) => Promise<boolean>;
  leaveRoom: (roomId: string, userId: string) => Promise<void>;
  setTyping: (roomId: string, userId: string, username: string, isTyping: boolean) => void;
  incrementUnread: (roomId: string) => void;
  clearUnread: (roomId: string) => void;
  addMessage: (message: Message) => void;
}

export const useChatStore = create<ChatState>((set, get) => ({
  rooms: [],
  currentRoom: null,
  messages: [],
  members: [],
  typingUsers: [],
  unreadCounts: {},
  isLoadingRooms: false,
  isLoadingMessages: false,
  channel: null,

  fetchRooms: async () => {
    set({ isLoadingRooms: true });
    const supabase = getSupabase();
    const { data } = await supabase
      .from("rooms")
      .select("*, owner:profiles!rooms_owner_id_fkey(id, username, avatar_url, neon_color)")
      .eq("is_locked", false)
      .order("created_at", { ascending: false });

    if (data) {
      set({ rooms: data as unknown as Room[] });
    }
    set({ isLoadingRooms: false });
  },

  fetchMessages: async (roomId: string) => {
    set({ isLoadingMessages: true });
    const supabase = getSupabase();
    const { data } = await supabase
      .from("messages")
      .select("*, sender:profiles!messages_sender_id_fkey(id, username, display_name, avatar_url, neon_color, equipped_items)")
      .eq("room_id", roomId)
      .eq("is_deleted", false)
      .order("created_at", { ascending: true })
      .limit(100);

    if (data) {
      set({ messages: data as unknown as Message[] });
    }
    set({ isLoadingMessages: false });
  },

  fetchMembers: async (roomId: string) => {
    const supabase = getSupabase();
    const { data } = await supabase
      .from("room_members")
      .select("*, profile:profiles!room_members_user_id_fkey(id, username, display_name, avatar_url, neon_color)")
      .eq("room_id", roomId)
      .eq("is_banned", false);

    if (data) {
      set({ members: data as unknown as RoomMember[] });
    }
  },

  setCurrentRoom: (room) => set({ currentRoom: room, messages: [], typingUsers: [] }),

  sendMessage: async (roomId, content, senderId) => {
    const supabase = getSupabase();
    await supabase.from("messages").insert({
      room_id: roomId,
      sender_id: senderId,
      content,
      type: "text",
    });
  },

  addMessage: (message) => {
    set((state) => ({
      messages: [...state.messages, message],
    }));
  },

  subscribeToRoom: (roomId, userId, username) => {
    const supabase = getSupabase();
    const existingChannel = get().channel;
    if (existingChannel) {
      supabase.removeChannel(existingChannel);
    }

    const channel = supabase
      .channel(`room:${roomId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `room_id=eq.${roomId}`,
        },
        async (payload) => {
          const { data } = await supabase
            .from("messages")
            .select("*, sender:profiles!messages_sender_id_fkey(id, username, display_name, avatar_url, neon_color, equipped_items)")
            .eq("id", payload.new.id)
            .single();

          if (data) {
            const state = get();
            const isDuplicate = state.messages.some((m) => m.id === data.id);
            if (!isDuplicate) {
              set((state) => ({
                messages: [...state.messages, data as unknown as Message],
              }));
            }
          }
        }
      )
      .on("presence", { event: "sync" }, () => {
        const presenceState = channel.presenceState();
        const typing: TypingUser[] = [];
        Object.values(presenceState).forEach((presences) => {
          (presences as unknown as Array<{ user_id: string; username: string; is_typing: boolean; room_id: string }>).forEach((p) => {
            if (p.is_typing && p.user_id !== userId) {
              typing.push({
                user_id: p.user_id,
                username: p.username,
                room_id: p.room_id,
              });
            }
          });
        });
        set({ typingUsers: typing });
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await channel.track({
            user_id: userId,
            username,
            is_typing: false,
            room_id: roomId,
            online_at: new Date().toISOString(),
          });
        }
      });

    set({ channel });
  },

  unsubscribeFromRoom: () => {
    const { channel } = get();
    if (channel) {
      const supabase = getSupabase();
      supabase.removeChannel(channel);
      set({ channel: null, typingUsers: [] });
    }
  },

  createRoom: async (name, description, ownerId, isPublic) => {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("rooms")
      .insert({ name, description, owner_id: ownerId, is_public: isPublic })
      .select()
      .single();

    if (error || !data) return null;

    // Auto-join as owner
    await supabase.from("room_members").insert({
      room_id: data.id,
      user_id: ownerId,
      role: "owner",
    });

    const room = data as Room;
    set((state) => ({ rooms: [room, ...state.rooms] }));
    return room;
  },

  joinRoom: async (roomId, userId) => {
    const supabase = getSupabase();
    const { error } = await supabase.from("room_members").upsert(
      { room_id: roomId, user_id: userId, role: "member" },
      { onConflict: "room_id,user_id" }
    );
    return !error;
  },

  leaveRoom: async (roomId, userId) => {
    const supabase = getSupabase();
    await supabase
      .from("room_members")
      .delete()
      .eq("room_id", roomId)
      .eq("user_id", userId);
  },

  setTyping: (roomId, userId, username, isTyping) => {
    const { channel } = get();
    if (channel) {
      channel.track({
        user_id: userId,
        username,
        is_typing: isTyping,
        room_id: roomId,
        online_at: new Date().toISOString(),
      });
    }
  },

  incrementUnread: (roomId) => {
    set((state) => ({
      unreadCounts: {
        ...state.unreadCounts,
        [roomId]: (state.unreadCounts[roomId] || 0) + 1,
      },
    }));
  },

  clearUnread: (roomId) => {
    set((state) => ({
      unreadCounts: { ...state.unreadCounts, [roomId]: 0 },
    }));
  },
}));
