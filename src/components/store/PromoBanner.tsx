"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check, Copy } from "lucide-react";
import { useState } from "react";
import { useStore } from "@/components/providers/StoreProvider";

export default function PromoBanner() {
  const { pushToast } = useStore();
  const [copied, setCopied] = useState(false);

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText("WELCOME15");
    } catch {
      // Clipboard can be blocked in some browsers; the toast still confirms the code.
    }
    setCopied(true);
    pushToast("Code copied", "Use WELCOME15 at checkout for 15% off.", "success");
    window.setTimeout(() => setCopied(false), 2400);
  };

  return (
    <section className="px-4 pt-4 md:hidden" aria-label="First order offer">
      <div className="promo-gradient relative overflow-hidden rounded-[26px] p-5 text-white shadow-[0_22px_44px_-22px_rgba(70,70,235,0.75)]">
        <div className="absolute -top-10 -right-8 h-40 w-40 rounded-full border border-white/15" />
        <div className="absolute -right-16 -bottom-16 h-48 w-48 rounded-full border border-white/10" />
        <div className="relative flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <span className="inline-flex items-center rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-bold tracking-wide uppercase">
              Limited time
            </span>
            <h2 className="mt-2.5 text-[21px] leading-[1.08] font-extrabold tracking-[-0.03em]">
              Get 15% off your first order
            </h2>
            <p className="mt-1.5 text-[11.5px] leading-relaxed text-white/78">
              Fresh finds, fair prices. Use code{" "}
              <button
                type="button"
                onClick={copyCode}
                className="inline-flex items-center gap-1 rounded-md bg-white/15 px-1.5 py-0.5 align-middle font-bold text-butter"
              >
                WELCOME15
                {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
              </button>
            </p>
            <Link
              href="/shop?category=deals"
              className="mt-3.5 inline-flex items-center gap-2 rounded-full bg-butter px-4 py-2.5 text-xs font-extrabold text-ink shadow-[0_10px_24px_-10px_rgba(0,0,0,0.5)] transition active:scale-95"
            >
              Shop now
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="relative h-[136px] w-[104px] shrink-0 rotate-3 overflow-hidden rounded-[22px] border-2 border-white/30 shadow-2xl">
            <Image
              src="/products/pulse-headphones.jpg"
              alt="Pulse Studio Headphones"
              fill
              sizes="110px"
              className="object-cover"
            />
            <span className="absolute -bottom-0 left-1.5 rounded-t-lg bg-white px-2 py-1 text-[9px] font-extrabold text-ink">
              Save 18%
            </span>
          </div>
        </div>
        <div className="relative mt-4 flex items-center justify-center gap-1.5">
          <span className="h-1.5 w-5 rounded-full bg-white" />
          <span className="h-1.5 w-1.5 rounded-full bg-white/45" />
          <span className="h-1.5 w-1.5 rounded-full bg-white/45" />
          <span className="h-1.5 w-1.5 rounded-full bg-white/45" />
        </div>
      </div>
    </section>
  );
}
