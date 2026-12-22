import type { Metadata } from "next";
import CheckoutFlow from "@/components/store/CheckoutFlow";

export const metadata: Metadata = {
  title: "Secure checkout",
};

export default function CheckoutPage() {
  return <CheckoutFlow />;
}
