import {
  BadgePercent,
  Cpu,
  Footprints,
  Headphones,
  Lamp,
  LayoutGrid,
  Leaf,
  Shirt,
  Sparkles,
  Watch,
  type LucideIcon,
} from "lucide-react";

export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  all: LayoutGrid,
  new: Sparkles,
  tech: Cpu,
  audio: Headphones,
  fashion: Shirt,
  footwear: Footprints,
  accessories: Watch,
  home: Lamp,
  wellness: Leaf,
  deals: BadgePercent,
};

export function CategoryIcon({ id, className }: { id: string; className?: string }) {
  const Icon = CATEGORY_ICONS[id] ?? LayoutGrid;
  return <Icon className={className} />;
}
