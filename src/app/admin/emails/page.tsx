import type { Metadata } from "next";
import EmailStudioView from "@/components/admin/EmailStudioView";

export const metadata: Metadata = {
  title: "Emails",
  description: "Email studio — preview every YokaMart email template and monitor the demo outbox.",
};

export default function AdminEmailsPage() {
  return <EmailStudioView />;
}
