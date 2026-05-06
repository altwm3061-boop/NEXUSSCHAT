"use client";

import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { getSupabase } from "@/lib/supabase/client";
import { useAuthStore } from "@/stores/authStore";
import { loginSchema, registerSchema } from "@/lib/validations";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  Ghost,
  Sparkles,
  ArrowRight,
  Loader2,
} from "lucide-react";

type AuthView = "login" | "register" | "guest";

interface AuthModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const slideVariants = {
  enter: (direction: number) => ({
    x: direction > 0 ? 300 : -300,
    opacity: 0,
    scale: 0.95,
  }),
  center: {
    x: 0,
    opacity: 1,
    scale: 1,
  },
  exit: (direction: number) => ({
    x: direction < 0 ? 300 : -300,
    opacity: 0,
    scale: 0.95,
  }),
};

export function AuthModal({ open, onOpenChange }: AuthModalProps) {
  const [view, setView] = useState<AuthView>("login");
  const [direction, setDirection] = useState(0);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const refreshProfile = useAuthStore((s) => s.refreshProfile);

  const switchView = useCallback(
    (newView: AuthView) => {
      const order: AuthView[] = ["login", "register", "guest"];
      const dir =
        order.indexOf(newView) > order.indexOf(view) ? 1 : -1;
      setDirection(dir);
      setView(newView);
    },
    [view]
  );

  const handleEmailLogin = async () => {
    const result = loginSchema.safeParse({ email, password });
    if (!result.success) {
      toast.error(result.error.issues[0].message);
      return;
    }
    setLoading(true);
    try {
      const supabase = getSupabase();
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) throw error;
      await refreshProfile();
      toast.success("Welcome back!");
      onOpenChange(false);
    } catch (err: unknown) {
      toast.error((err as Error).message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    const result = registerSchema.safeParse({ email, password, username });
    if (!result.success) {
      toast.error(result.error.issues[0].message);
      return;
    }
    setLoading(true);
    try {
      const supabase = getSupabase();
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { username, display_name: username },
        },
      });
      if (error) throw error;
      // Wait a bit for the trigger to create the profile
      await new Promise((r) => setTimeout(r, 1500));
      await refreshProfile();
      toast.success("Account created! Welcome to NexusChat!");
      onOpenChange(false);
    } catch (err: unknown) {
      toast.error((err as Error).message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    try {
      const supabase = getSupabase();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (error) throw error;
    } catch (err: unknown) {
      toast.error((err as Error).message || "Google login failed");
      setLoading(false);
    }
  };

  const handleGuestLogin = async () => {
    setLoading(true);
    try {
      const supabase = getSupabase();
      const { error } = await supabase.auth.signInAnonymously();
      if (error) throw error;
      await new Promise((r) => setTimeout(r, 1500));
      await refreshProfile();
      toast.success("Welcome, Guest! You can upgrade anytime.");
      onOpenChange(false);
    } catch (err: unknown) {
      toast.error((err as Error).message || "Guest login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[440px] p-0 gap-0 glass-strong border-glass-border overflow-hidden bg-transparent">
        <DialogTitle className="sr-only">Authentication</DialogTitle>

        {/* Header */}
        <div className="relative px-6 pt-8 pb-4 text-center">
          <div className="absolute inset-0 bg-gradient-to-b from-neon/5 to-transparent" />
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 200 }}
            className="relative"
          >
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl gradient-neon mb-4 neon-glow-strong">
              <Sparkles className="w-8 h-8 text-white" />
            </div>
            <h2 className="text-2xl font-bold gradient-neon-text">
              NexusChat
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              Enter the community
            </p>
          </motion.div>
        </div>

        {/* Tab Buttons */}
        <div className="flex mx-6 mb-4 p-1 rounded-xl bg-secondary/50 border border-glass-border">
          {(
            [
              { key: "login", icon: Mail, label: "Login" },
              { key: "register", icon: User, label: "Register" },
              { key: "guest", icon: Ghost, label: "Guest" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              onClick={() => switchView(tab.key)}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg text-sm font-medium transition-all duration-300 ${
                view === tab.key
                  ? "bg-neon text-white shadow-lg shadow-neon/25"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="px-6 pb-8 min-h-[280px] relative overflow-hidden">
          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={view}
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
            >
              {view === "login" && (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="login-email" className="text-sm text-muted-foreground">
                      Email
                    </Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input
                        id="login-email"
                        type="email"
                        placeholder="your@email.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="pl-10 bg-secondary/50 border-glass-border focus:border-neon focus:ring-neon/20"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="login-password" className="text-sm text-muted-foreground">
                      Password
                    </Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input
                        id="login-password"
                        type={showPassword ? "text" : "password"}
                        placeholder="••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && handleEmailLogin()}
                        className="pl-10 pr-10 bg-secondary/50 border-glass-border focus:border-neon focus:ring-neon/20"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  <Button
                    onClick={handleEmailLogin}
                    disabled={loading}
                    className="w-full gradient-neon text-white font-semibold h-11 neon-glow hover:opacity-90 transition-all"
                  >
                    {loading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        Sign In <ArrowRight className="w-4 h-4 ml-2" />
                      </>
                    )}
                  </Button>
                  <div className="relative my-4">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-glass-border" />
                    </div>
                    <div className="relative flex justify-center text-xs">
                      <span className="px-2 bg-card text-muted-foreground">or</span>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    onClick={handleGoogleLogin}
                    disabled={loading}
                    className="w-full border-glass-border hover:bg-secondary/50 h-11"
                  >
                    Continue with Google
                  </Button>
                </div>
              )}

              {view === "register" && (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="register-username" className="text-sm text-muted-foreground">
                      Username
                    </Label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input
                        id="register-username"
                        placeholder="cooluser123"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        className="pl-10 bg-secondary/50 border-glass-border focus:border-neon focus:ring-neon/20"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="register-email" className="text-sm text-muted-foreground">
                      Email
                    </Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input
                        id="register-email"
                        type="email"
                        placeholder="your@email.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="pl-10 bg-secondary/50 border-glass-border focus:border-neon focus:ring-neon/20"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="register-password" className="text-sm text-muted-foreground">
                      Password
                    </Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input
                        id="register-password"
                        type={showPassword ? "text" : "password"}
                        placeholder="Min 6 characters"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && handleRegister()}
                        className="pl-10 pr-10 bg-secondary/50 border-glass-border focus:border-neon focus:ring-neon/20"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  <Button
                    onClick={handleRegister}
                    disabled={loading}
                    className="w-full gradient-neon text-white font-semibold h-11 neon-glow hover:opacity-90 transition-all"
                  >
                    {loading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        Create Account <Sparkles className="w-4 h-4 ml-2" />
                      </>
                    )}
                  </Button>
                </div>
              )}

              {view === "guest" && (
                <div className="space-y-6 text-center py-4">
                  <motion.div
                    animate={{ y: [0, -8, 0] }}
                    transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}
                  >
                    <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-secondary/50 border border-glass-border">
                      <Ghost className="w-10 h-10 text-neon" />
                    </div>
                  </motion.div>
                  <div>
                    <h3 className="text-lg font-semibold mb-2">Jump Right In</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      Explore chat rooms instantly. No sign-up needed.
                      <br />
                      You can create an account later to save your progress.
                    </p>
                  </div>
                  <Button
                    onClick={handleGuestLogin}
                    disabled={loading}
                    className="w-full bg-secondary hover:bg-secondary/80 text-foreground font-semibold h-12 border border-glass-border"
                  >
                    {loading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <Ghost className="w-4 h-4 mr-2" />
                        Continue as Guest
                      </>
                    )}
                  </Button>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </DialogContent>
    </Dialog>
  );
}
