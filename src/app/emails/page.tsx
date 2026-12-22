import type { Metadata } from "next";
import EmailStudio from "@/components/email/EmailStudio";
import { getEmailPreviews } from "@/lib/email/templates";

export const metadata: Metadata = {
  title: "Email preview",
  description: "Preview every YokaMart transactional and lifecycle email — account, seller, orders, payments, marketing and support.",
};

export default function EmailsPreviewPage() {
  const previews = getEmailPreviews();
  return <EmailStudio previews={previews} mode="public" />;
}
