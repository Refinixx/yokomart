import type { Metadata } from "next";
import EmailPreferencesView from "@/components/email/EmailPreferencesView";

export const metadata: Metadata = {
  title: "Email preferences",
  description: "Manage your YokaMart email subscriptions or unsubscribe from marketing emails in one click.",
};

export default async function EmailPreferencesPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string; unsubscribe?: string }>;
}) {
  const params = await searchParams;
  return (
    <EmailPreferencesView
      initialEmail={typeof params.email === "string" ? params.email : ""}
      initialUnsubscribe={params.unsubscribe === "1" || params.unsubscribe === "true"}
    />
  );
}
