import type { Metadata } from "next";
import AuthScreen from "@/components/auth/AuthScreen";

export const metadata: Metadata = {
  title: "Create account",
  description: "Create a YokaMart customer account or sign up as a store owner.",
};

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string; next?: string }>;
}) {
  const params = await searchParams;
  const role = params.role === "owner" ? "owner" : "customer";
  const next = typeof params.next === "string" ? params.next : null;
  return <AuthScreen mode="signup" initialRole={role} initialNext={next} />;
}
