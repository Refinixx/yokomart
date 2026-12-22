"use client";

import {
  BadgePercent,
  Clock,
  CreditCard,
  Gift,
  Globe,
  Headphones,
  Heart,
  MapPin,
  Package,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Store,
  Tag,
  Truck,
  Zap,
  type LucideIcon,
} from "lucide-react";

export const MARQUEE_ICON_OPTIONS: { id: string; label: string; icon: LucideIcon }[] = [
  { id: "Sparkles", label: "Sparkles", icon: Sparkles },
  { id: "Star", label: "Star", icon: Star },
  { id: "Heart", label: "Heart", icon: Heart },
  { id: "Truck", label: "Delivery truck", icon: Truck },
  { id: "RotateCcw", label: "Returns", icon: RotateCcw },
  { id: "Tag", label: "Price tag", icon: Tag },
  { id: "Gift", label: "Gift", icon: Gift },
  { id: "Zap", label: "Lightning", icon: Zap },
  { id: "BadgePercent", label: "Discount", icon: BadgePercent },
  { id: "ShieldCheck", label: "Shield check", icon: ShieldCheck },
  { id: "Package", label: "Package", icon: Package },
  { id: "Store", label: "Store", icon: Store },
  { id: "ShoppingBag", label: "Shopping bag", icon: ShoppingBag },
  { id: "Headphones", label: "Headphones", icon: Headphones },
  { id: "CreditCard", label: "Card", icon: CreditCard },
  { id: "Globe", label: "Globe", icon: Globe },
  { id: "MapPin", label: "Location pin", icon: MapPin },
  { id: "Clock", label: "Clock", icon: Clock },
];

export const MARQUEE_SEPARATOR_OPTIONS: { id: string; label: string }[] = [
  { id: "star", label: "Star (default)" },
  { id: "Sparkles", label: "Sparkles" },
  { id: "Heart", label: "Heart" },
  { id: "Zap", label: "Lightning" },
  { id: "Gift", label: "Gift" },
];

export default function MarqueeIcon({ name, className }: { name?: string; className?: string }) {
  if (!name) return null;
  const option = MARQUEE_ICON_OPTIONS.find((item) => item.id === name);
  if (!option) return null;
  const Icon = option.icon;
  return <Icon className={className} aria-hidden="true" />;
}
