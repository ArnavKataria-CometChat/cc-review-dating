"use client";

// Landing: route the visitor to their role home, or to /login if signed out.

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { useAuth } from "@/lib/auth-context";
import { ROLE_HOME } from "@/lib/types";
import { Spinner } from "@/components/ui";

export default function Home() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    router.replace(user ? ROLE_HOME[user.role] : "/login");
  }, [loading, user, router]);

  return <Spinner />;
}
