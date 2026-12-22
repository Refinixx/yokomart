import type { Metadata } from "next";
import RequireAuth from "@/components/auth/RequireAuth";
import AccountView from "@/components/store/AccountView";

export const metadata: Metadata = {
  title: "My account",
};

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const params = await searchParams;
  return (
    <RequireAuth loginRole="customer" label="Checking your YokaMart account…">
      <AccountView initialTab={params.tab ?? "overview"} />
    </RequireAuth>
  );
}
