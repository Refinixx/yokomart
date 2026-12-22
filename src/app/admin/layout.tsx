import AdminShell from "@/components/admin/AdminShell";

export const metadata = {
  title: {
    default: "Merchant Studio",
    template: "%s · YokaMart Merchant Studio",
  },
  description: "YokaMart Merchant Studio — manage products, orders, customers and Yoka Store.",
};

export default function AdminLayout() {
  return <AdminShell />;
}
