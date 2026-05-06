"use client";

import { useState, useRef } from "react";
import { motion } from "framer-motion";
import { useAuthStore } from "@/stores/authStore";
import { getSupabase } from "@/lib/supabase/client";
import { profileUpdateSchema } from "@/lib/validations";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";
import {
  User,
  Camera,
  Edit3,
  Save,
  Coins,
  Calendar,
  Palette,
  Award,
  Loader2,
  X,
  ImageIcon,
} from "lucide-react";

const NEON_PRESETS = [
  "#a855f7",
  "#6366f1",
  "#ec4899",
  "#06b6d4",
  "#22d3ee",
  "#10b981",
  "#f43f5e",
  "#f59e0b",
  "#ef4444",
  "#8b5cf6",
  "#14b8a6",
  "#f97316",
];

export default function ProfilePage() {
  const { user, refreshProfile } = useAuthStore();
  const [editing, setEditing] = useState(false);
  const [displayName, setDisplayName] = useState(user?.display_name || "");
  const [bio, setBio] = useState(user?.bio || "");
  const [neonColor, setNeonColor] = useState(user?.neon_color || "#a855f7");
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  const handleSave = async () => {
    if (!user) return;
    const result = profileUpdateSchema.safeParse({
      display_name: displayName || undefined,
      bio: bio || undefined,
      neon_color: neonColor,
    });
    if (!result.success) {
      toast.error(result.error.issues[0].message);
      return;
    }

    setSaving(true);
    try {
      const supabase = getSupabase();
      const { error } = await supabase
        .from("profiles")
        .update({
          display_name: displayName || null,
          bio: bio || null,
          neon_color: neonColor,
        })
        .eq("id", user.id);

      if (error) throw error;
      await refreshProfile();
      toast.success("Profile updated!");
      setEditing(false);
    } catch {
      toast.error("Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  const handleFileUpload = async (
    file: File,
    type: "avatar" | "cover"
  ) => {
    if (!user) return;
    const setUploading =
      type === "avatar" ? setUploadingAvatar : setUploadingCover;
    setUploading(true);

    try {
      const supabase = getSupabase();
      const ext = file.name.split(".").pop();
      const path = `${user.id}/${type}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from("user-media")
        .upload(path, file, { upsert: true });

      if (uploadError) throw uploadError;

      const {
        data: { publicUrl },
      } = supabase.storage.from("user-media").getPublicUrl(path);

      const field = type === "avatar" ? "avatar_url" : "cover_url";
      await supabase
        .from("profiles")
        .update({ [field]: publicUrl })
        .eq("id", user.id);

      await refreshProfile();
      toast.success(
        `${type === "avatar" ? "Avatar" : "Cover"} updated!`
      );
    } catch {
      toast.error("Upload failed");
    } finally {
      setUploading(false);
    }
  };

  if (!user) return null;

  return (
    <ScrollArea className="h-full">
      <div className="max-w-2xl mx-auto pb-8">
        {/* Cover */}
        <div className="relative h-48 md:h-56 overflow-hidden">
          <div
            className="absolute inset-0"
            style={{
              background: user.cover_url
                ? `url(${user.cover_url}) center/cover`
                : `linear-gradient(135deg, ${neonColor}30, ${neonColor}05, #07080f)`,
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/30 to-transparent" />
          <Button
            size="sm"
            variant="outline"
            onClick={() => coverInputRef.current?.click()}
            disabled={uploadingCover}
            className="absolute top-4 right-4 glass border-glass-border text-xs"
          >
            {uploadingCover ? (
              <Loader2 className="w-3 h-3 animate-spin mr-1" />
            ) : (
              <ImageIcon className="w-3 h-3 mr-1" />
            )}
            Cover
          </Button>
          <input
            ref={coverInputRef}
            type="file"
            accept="image/*,.gif,.webp"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFileUpload(f, "cover");
            }}
          />
        </div>

        {/* Profile Info */}
        <div className="px-4 md:px-6 -mt-16 relative z-10">
          {/* Avatar */}
          <div className="relative inline-block">
            <Avatar
              className="h-28 w-28 border-4 ring-2 ring-background"
              style={{ borderColor: neonColor }}
            >
              <AvatarImage src={user.avatar_url || ""} />
              <AvatarFallback
                className="text-2xl font-bold text-white"
                style={{ backgroundColor: neonColor }}
              >
                {user.username?.slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <button
              onClick={() => avatarInputRef.current?.click()}
              disabled={uploadingAvatar}
              className="absolute bottom-1 right-1 w-8 h-8 rounded-full bg-neon flex items-center justify-center text-white shadow-lg hover:opacity-90"
            >
              {uploadingAvatar ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Camera className="w-3.5 h-3.5" />
              )}
            </button>
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/*,.gif,.webp"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFileUpload(f, "avatar");
              }}
            />
          </div>

          {/* Name & Info */}
          <div className="mt-4 mb-6">
            <div className="flex items-center gap-3 mb-1">
              <h1
                className="text-2xl font-bold"
                style={{ color: neonColor }}
              >
                {user.display_name || user.username}
              </h1>
              <Badge
                variant="outline"
                className="text-xs capitalize"
                style={{
                  borderColor: `${neonColor}40`,
                  color: neonColor,
                }}
              >
                {user.role}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              @{user.username}
            </p>
            {user.bio && (
              <p className="text-sm text-foreground/80 mt-2">{user.bio}</p>
            )}

            <div className="flex items-center gap-4 mt-3">
              <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <Coins className="w-4 h-4 text-yellow-400" />
                <span className="font-semibold text-yellow-400">
                  {user.coins.toLocaleString()}
                </span>
                <span>coins</span>
              </div>
              <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <Calendar className="w-4 h-4" />
                <span>
                  Joined{" "}
                  {new Date(user.created_at).toLocaleDateString("en-US", {
                    month: "short",
                    year: "numeric",
                  })}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <Award className="w-4 h-4" />
                <span>{user.unlocked_items?.length || 0} items</span>
              </div>
            </div>
          </div>

          <Separator className="bg-glass-border" />

          {/* Edit Section */}
          <div className="mt-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-neon" />
                Edit Profile
              </h2>
              {editing ? (
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setEditing(false)}
                    className="border-glass-border"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                  <Button
                    size="sm"
                    onClick={handleSave}
                    disabled={saving}
                    className="gradient-neon text-white"
                  >
                    {saving ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Save className="w-4 h-4" />
                    )}
                  </Button>
                </div>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setEditing(true)}
                  className="border-glass-border"
                >
                  <Edit3 className="w-4 h-4 mr-1" />
                  Edit
                </Button>
              )}
            </div>

            <motion.div
              animate={{ height: editing ? "auto" : 0, opacity: editing ? 1 : 0 }}
              className="overflow-hidden"
            >
              <div className="space-y-4 pb-4">
                <div className="space-y-2">
                  <Label className="text-sm text-muted-foreground">Display Name</Label>
                  <Input
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Your display name"
                    className="bg-secondary/50 border-glass-border focus:border-neon"
                  />
                </div>

                <div className="space-y-2">
                  <Label className="text-sm text-muted-foreground">Bio</Label>
                  <Input
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Tell us about yourself"
                    className="bg-secondary/50 border-glass-border focus:border-neon"
                  />
                </div>

                <div className="space-y-2">
                  <Label className="text-sm text-muted-foreground flex items-center gap-2">
                    <Palette className="w-4 h-4" />
                    Neon Color
                  </Label>
                  <div className="flex flex-wrap gap-2">
                    {NEON_PRESETS.map((color) => (
                      <motion.button
                        key={color}
                        whileHover={{ scale: 1.2 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={() => setNeonColor(color)}
                        className={`w-8 h-8 rounded-full border-2 transition-all ${
                          neonColor === color
                            ? "border-white scale-110 shadow-lg"
                            : "border-transparent"
                        }`}
                        style={{
                          backgroundColor: color,
                          boxShadow:
                            neonColor === color
                              ? `0 0 12px ${color}80`
                              : "none",
                        }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </ScrollArea>
  );
}
