import type { Metadata } from "next";
import FavoritesView from "@/components/store/FavoritesView";

export const metadata: Metadata = {
  title: "Favourites",
};

export default function FavoritesPage() {
  return <FavoritesView />;
}
