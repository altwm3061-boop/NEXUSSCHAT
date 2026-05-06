"use client";

import { create } from "zustand";

interface UIState {
  sidebarOpen: boolean;
  mobileNavOpen: boolean;
  authModalOpen: boolean;
  authModalView: "login" | "register" | "guest";
  createRoomModalOpen: boolean;
  profileModalOpen: boolean;
  storeModalOpen: boolean;

  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
  setMobileNavOpen: (open: boolean) => void;
  setAuthModalOpen: (open: boolean) => void;
  setAuthModalView: (view: "login" | "register" | "guest") => void;
  setCreateRoomModalOpen: (open: boolean) => void;
  setProfileModalOpen: (open: boolean) => void;
  setStoreModalOpen: (open: boolean) => void;
}

export const useUIStore = create<UIState>((set) => ({
  sidebarOpen: true,
  mobileNavOpen: false,
  authModalOpen: false,
  authModalView: "login",
  createRoomModalOpen: false,
  profileModalOpen: false,
  storeModalOpen: false,

  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  setMobileNavOpen: (open) => set({ mobileNavOpen: open }),
  setAuthModalOpen: (open) => set({ authModalOpen: open }),
  setAuthModalView: (view) => set({ authModalView: view }),
  setCreateRoomModalOpen: (open) => set({ createRoomModalOpen: open }),
  setProfileModalOpen: (open) => set({ profileModalOpen: open }),
  setStoreModalOpen: (open) => set({ storeModalOpen: open }),
}));
