import type { Metadata } from "next";
import AuthScreen from "@/components/auth/AuthScreen";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to your YokaMart customer account or Merchant Studio store admin.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string; next?: string }>;
}) {
  const params = await searchParams;
  const role = params.role === "owner" ? "owner" : "customer";
  const next = typeof params.next === "string" ? params.next : null;
  return <AuthScreen mode="login" initialRole={role} initialNext={next} />;
}
