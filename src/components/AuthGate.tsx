"use client";

import { ReactNode, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabaseClient";

export default function AuthGate({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const supabase = createClient();

  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);

  const allowedEmail = process.env.NEXT_PUBLIC_ALLOWED_EMAIL;

  useEffect(() => {
    let isMounted = true;

    async function checkUser() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!isMounted) return;

      setUser(user);
      setIsLoading(false);

      if (pathname === "/login") return;

      if (!user) {
        router.replace("/login");
        return;
      }

      if (allowedEmail && user.email !== allowedEmail) {
        await supabase.auth.signOut();
        router.replace("/login?error=unauthorized");
      }
    }

    checkUser();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const nextUser = session?.user ?? null;
      setUser(nextUser);

      if (pathname !== "/login" && !nextUser) {
        router.replace("/login");
      }

      if (
        pathname !== "/login" &&
        nextUser &&
        allowedEmail &&
        nextUser.email !== allowedEmail
      ) {
        supabase.auth.signOut();
        router.replace("/login?error=unauthorized");
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [pathname, router, supabase, allowedEmail]);

  if (pathname === "/login") {
    return <>{children}</>;
  }

  if (isLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-neutral-950 text-white">
        <div className="rounded-2xl bg-neutral-900 p-6 text-center">
          <h1 className="text-2xl font-bold">Loading Jared&apos;s App...</h1>
          <p className="mt-2 text-neutral-400">Checking your login session</p>
        </div>
      </main>
    );
  }

  if (!user) {
    return null;
  }

  if (allowedEmail && user.email !== allowedEmail) {
    return null;
  }

  return <>{children}</>;
}
