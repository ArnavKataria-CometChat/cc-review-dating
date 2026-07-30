"use client";

// Client-side route guard. Real auth is enforced by the backend on every
// request (JWT + role dependencies); this guard mirrors it in the UI so users
// only ever see screens their role is allowed to load, and are redirected to
// their own home screen otherwise.

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";

import { useAuth } from "@/lib/auth-context";
import { ROLE_HOME, type Role } from "@/lib/types";
import AppShell from "./AppShell";
import { Spinner } from "./ui";

export default function RequireRole({
  allow,
  children,
}: {
  allow: Role[];
  children: ReactNode;
}) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace("/login");
    } else if (!allow.includes(user.role)) {
      router.replace(ROLE_HOME[user.role]);
    }
  }, [loading, user, allow, router]);

  if (loading || !user || !allow.includes(user.role)) {
    return <Spinner />;
  }

  return <AppShell>{children}</AppShell>;
}
