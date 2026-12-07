import { Suspense } from "react";
import type { Metadata } from "next";
import LoginCard from "@/components/LoginCard";

export const metadata: Metadata = { title: "Sign in to OG" };

export default function Login() {
  return (
    <main className="grid min-h-screen place-items-center bg-neutral-50 px-6 py-12">
      <Suspense><LoginCard /></Suspense>
    </main>
  );
}
