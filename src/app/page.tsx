"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuthStore } from "@/stores/authStore";
import { AuthModal } from "@/components/auth/AuthModal";
import {
  Sparkles,
  MessageCircle,
  ShoppingBag,
  Shield,
  Zap,
  Users,
  ArrowRight,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";

const features = [
  {
    icon: MessageCircle,
    title: "Real-time Chat",
    desc: "Instant messaging with zero latency powered by Supabase Realtime.",
    color: "#a855f7",
  },
  {
    icon: ShoppingBag,
    title: "Virtual Economy",
    desc: "Earn coins, unlock badges, animated colors, and exclusive items.",
    color: "#06b6d4",
  },
  {
    icon: Users,
    title: "Community Rooms",
    desc: "Create and manage your own rooms with full moderation tools.",
    color: "#f43f5e",
  },
  {
    icon: Shield,
    title: "Iron-Clad Security",
    desc: "Row-level security, data validation, and zero vulnerability design.",
    color: "#22d3ee",
  },
];

export default function LandingPage() {
  const [authOpen, setAuthOpen] = useState(false);
  const { isAuthenticated, isLoading } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    if (isAuthenticated && !isLoading) {
      router.push("/chat");
    }
  }, [isAuthenticated, isLoading, router]);

  if (isLoading) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-background">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
        >
          <Loader2 className="w-8 h-8 text-neon" />
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh flex flex-col relative overflow-hidden">
      {/* Background Effects */}
      <div className="fixed inset-0 bg-grid pointer-events-none" />
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-[800px] h-[600px] rounded-full bg-neon/5 blur-[120px] pointer-events-none" />
      <div className="fixed bottom-0 right-0 w-[400px] h-[400px] rounded-full bg-purple-600/5 blur-[100px] pointer-events-none" />

      {/* Nav */}
      <motion.nav
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="relative z-10 flex items-center justify-between px-6 py-4 glass border-b border-glass-border"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl gradient-neon flex items-center justify-center neon-glow">
            <Zap className="w-5 h-5 text-white" />
          </div>
          <span className="text-xl font-bold gradient-neon-text">
            NexusChat
          </span>
        </div>
        <Button
          onClick={() => setAuthOpen(true)}
          className="gradient-neon text-white font-semibold neon-glow hover:opacity-90 transition-all"
        >
          Get Started <ArrowRight className="w-4 h-4 ml-2" />
        </Button>
      </motion.nav>

      {/* Hero */}
      <main className="flex-1 flex flex-col items-center justify-center px-6 py-16 relative z-10">
        <motion.div
          initial={{ y: 40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2, type: "spring", stiffness: 100 }}
          className="text-center max-w-3xl mx-auto"
        >
          <motion.div
            animate={{ y: [0, -12, 0] }}
            transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
            className="inline-flex items-center justify-center w-24 h-24 rounded-3xl gradient-neon mb-8 neon-glow-strong"
          >
            <Sparkles className="w-12 h-12 text-white" />
          </motion.div>

          <h1 className="text-5xl md:text-7xl font-black tracking-tight mb-6">
            <span className="gradient-neon-text">Chat.</span>{" "}
            <span className="text-foreground">Collect.</span>{" "}
            <span className="gradient-neon-text">Conquer.</span>
          </h1>

          <p className="text-lg md:text-xl text-muted-foreground max-w-xl mx-auto mb-10 leading-relaxed">
            The ultimate real-time community platform. Create rooms, earn coins,
            unlock legendary items, and connect with your tribe.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button
              size="lg"
              onClick={() => setAuthOpen(true)}
              className="gradient-neon text-white font-bold text-lg h-14 px-10 neon-glow-strong hover:opacity-90 transition-all"
            >
              <Sparkles className="w-5 h-5 mr-2" />
              Enter NexusChat
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={() => setAuthOpen(true)}
              className="border-glass-border text-foreground h-14 px-10 hover:bg-secondary/50 font-semibold"
            >
              Continue as Guest
            </Button>
          </div>
        </motion.div>

        {/* Feature Grid */}
        <motion.div
          initial={{ y: 60, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.5, type: "spring", stiffness: 80 }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-20 max-w-5xl w-full"
        >
          {features.map((feature, i) => (
            <motion.div
              key={feature.title}
              initial={{ y: 30, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.6 + i * 0.1 }}
              whileHover={{ y: -5, scale: 1.02 }}
              className="glass rounded-2xl p-6 cursor-default group"
            >
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center mb-4 transition-transform group-hover:scale-110"
                style={{ backgroundColor: `${feature.color}20` }}
              >
                <feature.icon
                  className="w-6 h-6"
                  style={{ color: feature.color }}
                />
              </div>
              <h3 className="font-semibold text-lg mb-2">{feature.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {feature.desc}
              </p>
            </motion.div>
          ))}
        </motion.div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 text-center py-6 text-sm text-muted-foreground border-t border-glass-border">
        Built with Next.js, Supabase & Framer Motion — © 2026 NexusChat
      </footer>

      <AnimatePresence>
        <AuthModal open={authOpen} onOpenChange={setAuthOpen} />
      </AnimatePresence>
    </div>
  );
}
