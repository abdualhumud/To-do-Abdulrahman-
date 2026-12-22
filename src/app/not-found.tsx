"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Compass } from "lucide-react";
import { useT } from "@/lib/i18n";

export default function NotFound() {
  const t = useT();
  const title = t("Page not found");
  useEffect(() => {
    document.title = `${title} · TaskFlow`;
  }, [title]);
  return (
    <main className="min-h-screen bg-base flex items-center justify-center p-6">
      <div className="card max-w-md w-full p-8 text-center space-y-4">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-accent flex items-center justify-center">
          <Compass className="w-7 h-7 text-primary" />
        </div>
        <h1 className="text-xl font-bold text-base-fg">{title}</h1>
        <p className="text-sm text-secondary-fg">{t("This page doesn't exist or was moved.")}</p>
        <Link href="/dashboard" className="btn-primary justify-center w-full min-h-11">
          {t("Back to TaskFlow")}
        </Link>
      </div>
    </main>
  );
}
