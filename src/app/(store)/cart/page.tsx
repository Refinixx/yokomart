import type { Metadata } from "next";
import CartPageView from "@/components/store/CartPageView";

export const metadata: Metadata = {
  title: "Your bag",
};

export default function CartPage() {
  return <CartPageView />;
}
