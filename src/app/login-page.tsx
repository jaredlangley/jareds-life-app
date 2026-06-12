"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabaseClient";

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const supabase = createClient();

  const [isLoading, setIsLoading] = useState(false);
  const error = searchParams.get("error");

  useEffect(() => {
    async function redirectIfLoggedIn() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const allowedEmail = process.env.NEXT_PUBLIC_ALLOWED_EMAIL;

      if (user && (!allowedEmail || user.email === allowedEmail)) {
        router.replace("/");
      }
    }

    redirectIfLoggedIn();
  }, [router, supabase]);

  async function loginWithGoogle() {
    setIsLoading(true);

    const redirectTo = `${window.location.origin}/`;

    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo,
        queryParams: {
          access_type: "offline",
          prompt: "consent",
        },
      },
    });

    if (error) {
      alert(error.message);
      setIsLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-neutral-950 p-4 text-white">
      <section className="w-full max-w-md rounded-3xl bg-neutral-900 p-8 shadow-xl">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold">Jared&apos;s App</h1>
          <p className="mt-2 text-neutral-400">
            Life • Church • Bible
          </p>
        </div>

        {error === "unauthorized" && (
          <div className="mb-4 rounded-xl bg-red-500/20 p-3 text-sm text-red-200">
            This Google account is not allowed to access this app.
          </div>
        )}

        <button
          onClick={loginWithGoogle}
          disabled={isLoading}
          className="w-full rounded-xl bg-white px-4 py-3 font-semibold text-black disabled:opacity-50"
        >
          {isLoading ? "Opening Google..." : "Continue with Google"}
        </button>

        <p className="mt-4 text-center text-sm text-neutral-500">
          You only need to login once. The app will remember you on this device.
        </p>
      </section>
    </main>
  );
}
