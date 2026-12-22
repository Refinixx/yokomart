import { Headphones, RotateCcw, ShieldCheck, Truck } from "lucide-react";

const ITEMS = [
  {
    icon: Truck,
    title: "Express delivery",
    copy: "Zone-based fees at checkout",
    tone: "bg-sky text-blue-600",
  },
  {
    icon: RotateCcw,
    title: "30-day easy returns",
    copy: "Changed your mind? No stress.",
    tone: "bg-peach text-orange-600",
  },
  {
    icon: ShieldCheck,
    title: "Secure checkout",
    copy: "Encrypted payments, always",
    tone: "bg-mint text-emerald-700",
  },
  {
    icon: Headphones,
    title: "Real human support",
    copy: "Here 7 days a week, 8am–10pm",
    tone: "bg-lilac text-brand-deep",
  },
];

export default function TrustStrip() {
  return (
    <section className="px-4 pt-4 pb-8 md:px-6 md:pt-6 md:pb-10 xl:px-8" aria-label="Why shop with YokaMart">
      <div className="grid grid-cols-2 gap-2.5 rounded-[28px] border border-line bg-white p-2.5 md:grid-cols-4 md:gap-3 md:p-3">
        {ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className="flex items-center gap-3 rounded-[20px] bg-paper p-3 md:p-4"
            >
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${item.tone}`}>
                <Icon className="h-[18px] w-[18px]" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-[12.5px] font-extrabold text-ink">{item.title}</p>
                <p className="mt-0.5 truncate text-[10.5px] font-medium text-muted">{item.copy}</p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
