"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { AppUser } from "@/types";

export default function Navbar({ user }: { user: AppUser }) {
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
        <Link
          href="/dashboard"
          className="text-lg font-semibold text-indigo-600"
        >
          BookingApp
        </Link>
        <nav className="flex items-center gap-4">
          <Link
            href="/dashboard"
            className="text-sm text-slate-600 hover:text-slate-900"
          >
            Dashboard
          </Link>
          <Link
            href="/appointments/new"
            className="rounded-md bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-700"
          >
            + New Appointment
          </Link>
          <span className="text-sm text-slate-500">{user.name}</span>
          <button
            onClick={handleLogout}
            className="text-sm text-slate-500 hover:text-slate-900"
          >
            Logout
          </button>
        </nav>
      </div>
    </header>
  );
}
