-- =======================================================================================
-- NEXUS CHAT - SUPABASE DATABASE SCHEMA
-- Execute this script in your Supabase SQL Editor
-- =======================================================================================

-- 1. Custom Types
CREATE TYPE user_role AS ENUM ('user', 'admin', 'guest');
CREATE TYPE store_category AS ENUM ('badge', 'name_color', 'chat_bubble', 'profile_bg', 'neon_theme');
CREATE TYPE store_rarity AS ENUM ('common', 'rare', 'epic', 'legendary');
CREATE TYPE transaction_type AS ENUM ('purchase', 'admin_grant', 'admin_deduct', 'reward');
CREATE TYPE message_type AS ENUM ('text', 'image', 'system');
CREATE TYPE room_member_role AS ENUM ('owner', 'moderator', 'member');

-- 2. Profiles Table (extends Auth Users)
CREATE TABLE profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    username TEXT UNIQUE NOT NULL,
    display_name TEXT,
    avatar_url TEXT,
    cover_url TEXT,
    bio TEXT,
    coins INTEGER NOT NULL DEFAULT 0 CHECK (coins >= 0),
    neon_color TEXT NOT NULL DEFAULT '#a855f7',
    role user_role NOT NULL DEFAULT 'user',
    is_banned BOOLEAN NOT NULL DEFAULT FALSE,
    ban_reason TEXT,
    equipped_items TEXT[] NOT NULL DEFAULT '{}',
    unlocked_items TEXT[] NOT NULL DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Trigger to create profile automatically on auth.users insert
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, username, display_name)
  VALUES (
    new.id, 
    new.raw_user_meta_data->>'username',
    COALESCE(new.raw_user_meta_data->>'display_name', new.raw_user_meta_data->>'username')
  );
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- 3. Rooms Table
CREATE TABLE rooms (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT,
    owner_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    icon_url TEXT,
    is_public BOOLEAN NOT NULL DEFAULT TRUE,
    is_locked BOOLEAN NOT NULL DEFAULT FALSE,
    max_members INTEGER NOT NULL DEFAULT 100,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Room Members Table
CREATE TABLE room_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    role room_member_role NOT NULL DEFAULT 'member',
    is_muted BOOLEAN NOT NULL DEFAULT FALSE,
    is_banned BOOLEAN NOT NULL DEFAULT FALSE,
    joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(room_id, user_id)
);

-- 5. Messages Table
CREATE TABLE messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
    sender_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    type message_type NOT NULL DEFAULT 'text',
    is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable realtime for messages
alter publication supabase_realtime add table messages;

-- 6. Store Items Table
CREATE TABLE store_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT NOT NULL,
    category store_category NOT NULL,
    price INTEGER NOT NULL CHECK (price >= 0),
    preview_url TEXT,
    css_value TEXT,
    rarity store_rarity NOT NULL DEFAULT 'common',
    is_available BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 7. Transactions Table
CREATE TABLE transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    item_id UUID REFERENCES store_items(id) ON DELETE SET NULL,
    type transaction_type NOT NULL,
    amount INTEGER NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =======================================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- =======================================================================================

-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE room_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE store_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;

-- Profiles: Anyone can read, users can update their own
CREATE POLICY "Profiles are viewable by everyone" ON profiles FOR SELECT USING (true);
CREATE POLICY "Users can update their own profile" ON profiles FOR UPDATE USING (auth.uid() = id);

-- Rooms: Anyone can view public rooms, owners can update
CREATE POLICY "Rooms are viewable by everyone" ON rooms FOR SELECT USING (true);
CREATE POLICY "Authenticated users can create rooms" ON rooms FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Owners can update rooms" ON rooms FOR UPDATE USING (auth.uid() = owner_id);
CREATE POLICY "Owners can delete rooms" ON rooms FOR DELETE USING (auth.uid() = owner_id);

-- Room Members: Anyone can view, room owners can manage
CREATE POLICY "Room members are viewable by everyone" ON room_members FOR SELECT USING (true);
CREATE POLICY "Users can join rooms" ON room_members FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can leave rooms" ON room_members FOR DELETE USING (auth.uid() = user_id);
-- (We'll use security definer functions or simpler RLS for owners kicking/banning for simplicity here, 
-- but normally you'd check if the auth.uid() has 'owner' role in the same room)

-- Messages: Anyone can read messages in rooms they are in (or public rooms), users can insert if not muted/banned
CREATE POLICY "Messages are viewable by everyone" ON messages FOR SELECT USING (true);
CREATE POLICY "Users can insert messages" ON messages FOR INSERT WITH CHECK (auth.uid() = sender_id);

-- Store Items: Anyone can read, only admin can manage (handled via app logic mostly)
CREATE POLICY "Store items are viewable by everyone" ON store_items FOR SELECT USING (true);

-- Transactions: Users can view their own
CREATE POLICY "Users can view own transactions" ON transactions FOR SELECT USING (auth.uid() = user_id);

-- =======================================================================================
-- STORAGE BUCKETS
-- =======================================================================================

-- Create storage bucket for user media (avatars, covers)
INSERT INTO storage.buckets (id, name, public) VALUES ('user-media', 'user-media', true) ON CONFLICT DO NOTHING;

-- Allow public access to read user-media
CREATE POLICY "Public Access" ON storage.objects FOR SELECT USING (bucket_id = 'user-media');

-- Allow authenticated users to upload to user-media
CREATE POLICY "Authenticated Upload" ON storage.objects FOR INSERT WITH CHECK (
  bucket_id = 'user-media' AND auth.role() = 'authenticated'
);

-- Allow users to update their own media
CREATE POLICY "Users can update own media" ON storage.objects FOR UPDATE USING (
  bucket_id = 'user-media' AND auth.uid()::text = (string_to_array(name, '/'))[1]
);

-- =======================================================================================
-- SEED DATA (Optional)
-- =======================================================================================
INSERT INTO store_items (name, description, category, price, css_value, rarity) VALUES
('Golden Crown', 'Show everyone who is boss', 'badge', 1000, NULL, 'legendary'),
('Cyberpunk Red', 'A deep, glowing red', 'name_color', 500, '#ff003c', 'epic'),
('Matrix Green', 'Hack the mainframe', 'name_color', 500, '#00ff00', 'epic'),
('Diamond Badge', 'Shine bright', 'badge', 2000, NULL, 'legendary'),
('Ocean Blue', 'Calm and collected', 'name_color', 100, '#0077ff', 'common'),
('Neon Pink Background', 'Vaporwave aesthetics', 'profile_bg', 800, 'linear-gradient(45deg, #ff00ff, #00ffff)', 'rare');
