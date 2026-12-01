import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const site = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/", "/en/cart", "/ur/cart", "/en/checkout", "/ur/checkout", "/en/order/", "/ur/order/", "/en/search", "/ur/search"] },
    sitemap: `${site}/sitemap.xml`,
  };
}
