import type { Metadata } from "next";
import ContactView from "@/components/store/ContactView";

export const metadata: Metadata = {
  title: "Contact us",
  description:
    "Questions about an order, a product or a partnership? Talk to the YokaMart team — average reply under 2 hours, 7 days a week.",
};

export default function ContactPage() {
  return <ContactView />;
}
