"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3, Bell, ChevronDown, Compass, Download, Heart, Home, Library,
  LogOut, Moon, MoreHorizontal, Radio, Search, Shield, Sparkles, Sun,
  User, Wand2, WifiOff,
} from "lucide-react";
import { SonicWaveLogo } from "@/components/SonicWaveLogo";
import { GlobalAudioEngine } from "@/components/GlobalAudioEngine";
import { MiniPlayer } from "@/components/MiniPlayer";
import { FullScreenVisualizer } from "@/components/FullScreenVisualizer";
import { EqualizerModal } from "@/components/EqualizerModal";
import { QueueDrawer } from "@/components/QueueDrawer";
import { AuthModal, OnboardingModal, SmartPlaylistModal, ToastStack, UpgradeModal } from "@/components/AppModals";
import { getTrackById } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import { usePlayerStore } from "@/store/usePlayerStore";

const PRIMARY_NAV = [
  { href: "/", label: "Home", icon: Home },
  { href: "/search", label: "Search", icon: Search },
  { href: "/library", label: "Your Library", icon: Library },
  { href: "/liked", label: "Liked Songs", icon: Heart },
];

const SECONDARY_NAV = [
  { href: "/discover", label: "Discover", icon: Compass },
  { href: "/rooms", label: "Rooms", icon: Radio },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [scrolledPastHero, setScrolledPastHero] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [isOnline, setIsOnline] = useState(true);

  const currentTrackId = usePlayerStore((s) => s.currentTrackId);
  const theme = usePlayerStore((s) => s.theme);
  const user = usePlayerStore((s) => s.user);
  const notifications = usePlayerStore((s) => s.notifications);
  const setTheme = usePlayerStore((s) => s.setTheme);
  const setAuthModalOpen = usePlayerStore((s) => s.setAuthModalOpen);
  const setOnboardingOpen = usePlayerStore((s) => s.setOnboardingOpen);
  const setUpgradeModalOpen = usePlayerStore((s) => s.setUpgradeModalOpen);
  const setSmartPlaylistOpen = usePlayerStore((s) => s.setSmartPlaylistOpen);
  const setFullScreenOpen = usePlayerStore((s) => s.setFullScreenOpen);
  const markAllNotificationsRead = usePlayerStore((s) => s.markAllNotificationsRead);
  const logout = usePlayerStore((s) => s.logout);
  const exportUserData = usePlayerStore((s) => s.exportUserData);
  const pushToast = usePlayerStore((s) => s.pushToast);

  const track = getTrackById(currentTrackId);
  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    document.documentElement.classList.toggle("light", theme === "light");
    document.documentElement.classList.toggle("dark", theme !== "light");
  }, [theme]);

  useEffect(() => {
    const onScroll = () => setScrolledPastHero(window.scrollY > 420);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onOn = () => setIsOnline(true);
    const onOff = () => setIsOnline(false);
    setIsOnline(navigator.onLine);
    window.addEventListener("online", onOn);
    window.addEventListener("offline", onOff);
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
    return () => { window.removeEventListener("online", onOn); window.removeEventListener("offline", onOff); };
  }, []);

  const showMiniPlayer = pathname !== "/" || scrolledPastHero;

  const handleExport = () => {
    const blob = new Blob([exportUserData()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "sonicwave-my-data.json"; a.click();
    URL.revokeObjectURL(url);
    pushToast("Personal data exported (JSON)", "success");
    setProfileOpen(false);
  };

  return (
    <div className="relative min-h-screen w-full max-w-[100vw] overflow-x-hidden">
      <GlobalAudioEngine />

      {/* Dynamic Ambient Blurred Album-Art Backdrop */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#060e12]">
        {track && (
          <div
            className="absolute inset-0 scale-125 bg-cover bg-center opacity-50 blur-[85px] saturate-[1.35] transition-all duration-1000"
            style={{ backgroundImage: `url(${track.cover_url})` }}
          />
        )}
        <div
          className="absolute inset-0"
          style={{
            background: theme === "light"
              ? "linear-gradient(125deg, rgba(240,248,252,0.86) 0%, rgba(235,244,250,0.82) 55%, rgba(236,232,255,0.78) 100%)"
              : "radial-gradient(ellipse at 78% 22%, rgba(99, 60, 180, 0.28) 0%, transparent 52%), radial-gradient(ellipse at 20% 72%, rgba(16, 130, 128, 0.22) 0%, transparent 55%), linear-gradient(180deg, rgba(7, 15, 20, 0.56) 0%, rgba(6, 12, 16, 0.78) 65%, rgba(5, 10, 14, 0.94) 100%)",
          }}
        />
      </div>

      {/* Slim Left Vertical Icon Rail (Desktop) */}
      <aside className="glass-rail fixed bottom-0 left-0 top-0 z-40 hidden w-[92px] flex-col items-center justify-between py-6 md:flex">
        <div className="flex w-full flex-col items-center gap-6">
          <Link href="/" className="transition hover:scale-105" aria-label="SonicWave Home">
            <SonicWaveLogo size={40} />
          </Link>
          <nav className="flex w-full flex-col items-center gap-1.5 px-2" aria-label="Primary Navigation">
            {PRIMARY_NAV.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href} href={item.href}
                  className={cn(
                    "relative flex w-full flex-col items-center gap-1 rounded-2xl py-2.5 text-[10px] font-medium transition",
                    active ? "bg-white/[0.08] text-[#22e58b] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]" : "text-slate-300/80 hover:bg-white/[0.05] hover:text-white"
                  )}
                >
                  {active && <span className="absolute left-0 top-1/2 h-7 w-[3px] -translate-y-1/2 rounded-r-full bg-[#22e58b] shadow-[0_0_12px_#22e58b]" />}
                  <item.icon className={cn("h-5 w-5", active && "text-[#22e58b]")} />
                  <span className="whitespace-nowrap">{item.label}</span>
                </Link>
              );
            })}
            <div className="my-1.5 h-px w-8 bg-white/10" />
            {SECONDARY_NAV.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href} href={item.href}
                  className={cn(
                    "relative flex w-full flex-col items-center gap-1 rounded-2xl py-2 text-[10px] font-medium transition",
                    active ? "bg-white/[0.08] text-[#22e58b]" : "text-slate-400 hover:bg-white/[0.05] hover:text-white"
                  )}
                >
                  {active && <span className="absolute left-0 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-r-full bg-[#22e58b] shadow-[0_0_12px_#22e58b]" />}
                  <item.icon className="h-[18px] w-[18px]" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Bottom User Profile */}
        <div className="relative">
          <button onClick={() => { setProfileOpen((v) => !v); setNotifOpen(false); setMoreOpen(false); }} className="flex flex-col items-center gap-1 text-center transition hover:opacity-90" aria-label="Account menu">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={user.avatar_url} alt={user.name} className="h-10 w-10 rounded-full border border-white/25 object-cover shadow-lg" />
            <span className="max-w-[74px] truncate text-[11px] font-medium text-white">{user.name}</span>
            <ChevronDown className="h-3 w-3 text-slate-400" />
          </button>
          {profileOpen && (
            <div className="absolute bottom-2 left-[84px] z-50 w-56 rounded-2xl border border-white/15 bg-[#0a141b]/95 p-1.5 text-xs shadow-2xl backdrop-blur-2xl">
              <div className="border-b border-white/10 px-3 py-2">
                <p className="font-semibold text-white">{user.name}</p>
                <p className="truncate text-[11px] text-slate-400">{user.email} {user.is_guest ? "(Demo)" : ""}</p>
              </div>
              <button onClick={() => { setOnboardingOpen(true); setProfileOpen(false); }} className="mt-1 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-slate-200 hover:bg-white/10"><Sparkles className="h-3.5 w-3.5 text-[#22e58b]" /> Taste Preferences</button>
              <button onClick={() => { setSmartPlaylistOpen(true); setProfileOpen(false); }} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-slate-200 hover:bg-white/10"><Wand2 className="h-3.5 w-3.5 text-[#2dd4bf]" /> Smart Playlist</button>
              <Link href="/admin" onClick={() => setProfileOpen(false)} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-slate-200 hover:bg-white/10"><Shield className="h-3.5 w-3.5 text-violet-400" /> Admin Dashboard</Link>
              <button onClick={() => { setTheme(theme === "dark" ? "light" : "dark"); setProfileOpen(false); }} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-slate-200 hover:bg-white/10">{theme === "dark" ? <Sun className="h-3.5 w-3.5 text-amber-300" /> : <Moon className="h-3.5 w-3.5 text-indigo-300" />}{theme === "dark" ? "Light Theme" : "Dark Theme"}</button>
              <button onClick={handleExport} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-slate-200 hover:bg-white/10"><Download className="h-3.5 w-3.5 text-slate-400" /> Export My Data</button>
              <div className="my-1 border-t border-white/10" />
              {user.is_guest ? (
                <button onClick={() => { setAuthModalOpen(true); setProfileOpen(false); }} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 font-semibold text-[#4ade80] hover:bg-white/10"><User className="h-3.5 w-3.5" /> Sign In / Register</button>
              ) : (
                <button onClick={() => { logout(); setProfileOpen(false); }} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-rose-300 hover:bg-white/10"><LogOut className="h-3.5 w-3.5" /> Log Out</button>
              )}
            </div>
          )}
        </div>
      </aside>

      {/* Main Content Frame */}
      <div className="relative z-10 flex min-h-screen w-full max-w-full flex-col overflow-x-hidden md:pl-[92px]">
        <header className="sticky top-0 z-30 flex w-full items-center justify-between gap-2 px-3 py-3 sm:px-8 sm:py-4">
          <div className="flex items-center gap-2.5">
            <Link href="/" className="flex items-center gap-2 md:hidden"><SonicWaveLogo size={32} /><span className="text-sm font-bold text-white">SonicWave</span></Link>
            {!isOnline && <span className="flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-500/15 px-3 py-1 text-[11px] font-medium text-amber-200"><WifiOff className="h-3 w-3" /> Offline Shell</span>}
          </div>
          <div className="relative flex shrink-0 items-center gap-1 sm:gap-2.5">
            <button onClick={() => setUpgradeModalOpen(true)} className="glass-pill rounded-full px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-white transition hover:border-[#22e58b]/40 hover:bg-white/[0.12] sm:px-5 sm:py-2 sm:text-[11px]">UPGRADE</button>
            <button onClick={() => { setNotifOpen((v) => !v); setMoreOpen(false); setProfileOpen(false); }} aria-label="Notifications" className="relative flex h-10 w-10 items-center justify-center rounded-full text-white/90 transition hover:bg-white/10">
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#22e58b] shadow-[0_0_8px_#22e58b]" />}
            </button>
            <button onClick={() => { setMoreOpen((v) => !v); setNotifOpen(false); setProfileOpen(false); }} aria-label="More options" className="flex h-10 w-10 items-center justify-center rounded-full text-white/90 transition hover:bg-white/10">
              <MoreHorizontal className="h-5 w-5" />
            </button>
            {notifOpen && (
              <div className="absolute right-10 top-12 z-50 w-80 rounded-2xl border border-white/15 bg-[#0b151c]/95 p-3 shadow-2xl backdrop-blur-2xl">
                <div className="mb-2 flex items-center justify-between px-1"><span className="text-xs font-bold text-white">Notifications</span><button onClick={markAllNotificationsRead} className="text-[11px] text-[#22e58b] hover:underline">Mark all read</button></div>
                <div className="space-y-1.5">
                  {notifications.map((n) => (
                    <Link key={n.id} href={n.link || "/"} onClick={() => setNotifOpen(false)} className={cn("block rounded-xl p-2.5 text-xs transition hover:bg-white/10", n.read ? "bg-white/[0.02] text-slate-400" : "border border-[#22e58b]/20 bg-[#22e58b]/[0.06] text-slate-200")}>
                      <p className="font-semibold text-white">{n.title}</p><p className="mt-0.5 text-[11px] text-slate-300/80">{n.body}</p>
                    </Link>
                  ))}
                </div>
              </div>
            )}
            {moreOpen && (
              <div className="absolute right-0 top-12 z-50 w-52 rounded-2xl border border-white/15 bg-[#0b151c]/95 p-1.5 text-xs shadow-2xl backdrop-blur-2xl">
                <button onClick={() => { setFullScreenOpen(true); setMoreOpen(false); }} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-slate-200 hover:bg-white/10"><Sparkles className="h-3.5 w-3.5 text-[#22e58b]" /> Full-Screen Visualizer</button>
                <button onClick={() => { setSmartPlaylistOpen(true); setMoreOpen(false); }} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-slate-200 hover:bg-white/10"><Wand2 className="h-3.5 w-3.5 text-[#2dd4bf]" /> Smart Playlist</button>
                <Link href="/analytics" onClick={() => setMoreOpen(false)} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-slate-200 hover:bg-white/10"><BarChart3 className="h-3.5 w-3.5 text-cyan-300" /> SonicWave Replay</Link>
                <Link href="/admin" onClick={() => setMoreOpen(false)} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-slate-200 hover:bg-white/10"><Shield className="h-3.5 w-3.5 text-violet-400" /> Admin Console</Link>
                <Link href="/about" onClick={() => setMoreOpen(false)} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-slate-200 hover:bg-white/10"><Home className="h-3.5 w-3.5 text-slate-400" /> About & Licensing</Link>
              </div>
            )}
          </div>
        </header>
        <main className={cn("flex-1 px-4 pb-32 sm:px-8", showMiniPlayer && "pb-40")}>{children}</main>
      </div>

      <MiniPlayer visible={showMiniPlayer} />

      <nav aria-label="Mobile Navigation" className="glass-rail fixed bottom-0 left-0 right-0 z-40 flex h-[64px] items-center justify-around border-t border-white/10 md:hidden">
        {[
          { href: "/", label: "Home", icon: Home },
          { href: "/search", label: "Search", icon: Search },
          { href: "/discover", label: "Discover", icon: Compass },
          { href: "/library", label: "Library", icon: Library },
          { href: "/analytics", label: "Stats", icon: BarChart3 },
        ].map((item) => {
          const active = pathname === item.href;
          return (
            <Link key={item.href} href={item.href} className={cn("flex min-w-0 flex-1 flex-col items-center gap-0.5 text-[10px] font-medium", active ? "text-[#22e58b]" : "text-slate-400")}>
              <item.icon className="h-5 w-5" /><span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <FullScreenVisualizer />
      <EqualizerModal />
      <QueueDrawer />
      <SmartPlaylistModal />
      <AuthModal />
      <OnboardingModal />
      <UpgradeModal />
      <ToastStack />
    </div>
  );
}
