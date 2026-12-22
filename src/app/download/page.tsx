import type { Metadata } from "next";
import DownloadView from "@/components/pwa/DownloadView";

export const metadata: Metadata = {
  title: "Download the app",
  description: "Install the YokaMart Progressive Web App on desktop or mobile and keep browsing offline when localhost is stopped.",
};

export default function DownloadPage() {
  return <DownloadView />;
}
