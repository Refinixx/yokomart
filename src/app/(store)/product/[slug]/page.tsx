import type { Metadata } from "next";
import ProductRoute from "@/components/store/ProductRoute";
import { PRODUCTS, getProduct, getRelated } from "@/lib/products";

export function generateStaticParams() {
  return PRODUCTS.map((product) => ({ slug: product.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = getProduct(slug);
  if (!product) return { title: "Product" };
  return {
    title: product.name,
    description: product.tagline,
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = getProduct(slug) ?? null;
  const related = product ? getRelated(slug, 4) : [];

  return <ProductRoute slug={slug} initialProduct={product} initialRelated={related} />;
}
