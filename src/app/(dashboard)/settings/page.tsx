"use client";

import { useState } from "react";
import { localUser } from "@/lib/local-store";
import { useTheme } from "@/components/providers/ThemeProvider";
import { LanguageCard } from "@/components/settings/LanguageCard";
import { SyncCard } from "@/components/settings/SyncCard";
import { TelegramCard } from "@/components/settings/TelegramCard";
import { BackupCard } from "@/components/settings/BackupCard";
import { RemindersCard } from "@/components/settings/RemindersCard";
import Link from "next/link";
import { Settings, Sun, Moon, Monitor, User, Zap, BarChart2 } from "lucide-react";
import { cn } from "@/lib/utils";
import toast from "react-hot-toast";
import { useT } from "@/lib/i18n";

export default function SettingsPage() {
  const t = useT();
  const { theme, setTheme } = useTheme();
  const [name, setName] = useState(() => localUser.get()?.name ?? "");
  const [email, setEmail] = useState(() => localUser.get()?.email ?? "");

  function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    const u = localUser.get();
    if (!u) return;
    localUser.set({ ...u, name: name.trim(), email: email.trim() });
    toast.success(t("Profile saved!"));
  }

  const themeOptions = [
    { value: "light", label: "Light", icon: Sun },
    { value: "dark", label: "Dark", icon: Moon },
    { value: "system", label: "System", icon: Monitor },
  ] as const;

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-24 md:pb-8">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 bg-secondary rounded-xl flex items-center justify-center">
          <Settings className="w-5 h-5 text-secondary-fg" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-base-fg">{t("Settings")}</h1>
          <p className="text-sm text-secondary-fg">{t("Manage your profile and preferences")}</p>
        </div>
      </div>

      {/* Profile */}
      <div className="card p-5 space-y-4">
        <div className="flex items-center gap-2 mb-2">
          <User className="w-4 h-4 text-secondary-fg" />
          <h2 className="font-semibold text-base-fg">{t("Profile")}</h2>
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-base-fg mb-1.5">{t("Full Name")}</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input-base"
              placeholder={t("Your name")}
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-base-fg mb-1.5">
              {t("Email")} <span className="text-muted-fg font-normal">({t("optional")})</span>
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input-base"
              placeholder="you@example.com"
            />
          </div>

          <button type="submit" className="btn-primary">
            {t("Save Profile")}
          </button>
        </form>
      </div>

      {/* Appearance */}
      <div className="card p-5">
        <div className="flex items-center gap-2 mb-4">
          <Sun className="w-4 h-4 text-secondary-fg" />
          <h2 className="font-semibold text-base-fg">{t("Appearance")}</h2>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {themeOptions.map((opt) => {
            const Icon = opt.icon;
            return (
              <button
                key={opt.value}
                onClick={() => setTheme(opt.value)}
                className={cn(
                  "flex flex-col items-center gap-2 p-3 rounded-xl border-2 transition-all",
                  theme === opt.value ? "border-primary bg-accent" : "border-base hover:border-primary"
                )}
              >
                <Icon className={cn("w-5 h-5", theme === opt.value ? "text-primary" : "text-secondary-fg")} />
                <span className={cn("text-sm font-medium", theme === opt.value ? "text-primary" : "text-secondary-fg")}>
                  {t(opt.label)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <Link href="/capture/" className="card p-4 flex items-center gap-3 hover:bg-secondary transition-colors min-h-[56px]">
        <Zap className="w-5 h-5 text-primary flex-shrink-0" />
        <div className="min-w-0">
          <p className="font-semibold text-base-fg text-sm">{t("Add tasks from anywhere")}</p>
          <p className="text-xs text-secondary-fg">{t("Shortcuts, Siri, Notes and Telegram guides")}</p>
        </div>
      </Link>

      <Link href="/analytics/" className="card p-4 flex items-center gap-3 hover:bg-secondary transition-colors min-h-[56px] md:hidden">
        <BarChart2 className="w-5 h-5 text-primary flex-shrink-0" />
        <div className="min-w-0">
          <p className="font-semibold text-base-fg text-sm">{t("Analytics")}</p>
          <p className="text-xs text-secondary-fg">{t("Charts of your progress")}</p>
        </div>
      </Link>

      <LanguageCard />
      <SyncCard />
      <TelegramCard />
      <RemindersCard />
      <BackupCard />

      {/* About */}
      <div className="card p-5">
        <h2 className="font-semibold text-base-fg mb-1">{t("About TaskFlow")}</h2>
        <p className="text-sm text-secondary-fg">{t("Version {v} · Local-first mode", { v: "1.1.0" })}</p>
        <div className="mt-3 text-xs text-muted-fg space-y-1">
          <p>💾 {t("All data saved locally in your browser (encrypted)")}</p>
          <p>⚡ {t("Add tasks from Shortcuts, Notes, Telegram or any link")}</p>
          <p>📊 {t("Real-time analytics and habit tracking")}</p>
          <p>⏱️ {t("Integrated Pomodoro timer")}</p>
        </div>
      </div>
    </div>
  );
}
