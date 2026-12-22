import CartDrawer from "@/components/store/CartDrawer";
import FloatingCart from "@/components/store/FloatingCart";
import MobileChrome from "@/components/store/MobileChrome";
import QuickViewModal from "@/components/store/QuickViewModal";
import StoreFooter from "@/components/store/StoreFooter";
import StoreHeader from "@/components/store/StoreHeader";
import StoreTrackingProvider from "@/components/providers/StoreTrackingProvider";

export default function StoreLayout({ children }: { children: React.ReactNode }) {
  return (
    <StoreTrackingProvider>
      <div className="min-h-screen overflow-x-clip bg-paper">
        <StoreHeader />
        <main className="pb-24 md:pb-0">
          <div className="mx-auto w-full max-w-[1640px]">{children}</div>
        </main>
        <StoreFooter />
        <CartDrawer />
        <QuickViewModal />
        <FloatingCart />
        <MobileChrome />
      </div>
    </StoreTrackingProvider>
  );
}
