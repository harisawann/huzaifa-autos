export type Brand = { id: string; slug: string; name: string; name_ur: string | null; logo_path: string | null };
export type Category = { id: string; slug: string; name: string; name_ur: string | null; description: string | null; image_path: string | null };
export type BusinessSettings = {
  business_name: string; city: string; country: string;
  shop_address: string | null; phone: string | null; whatsapp_number: string | null;
  email: string | null; opening_hours: string | null;
  announcement_en: string | null; announcement_ur: string | null;
};
export type ProductCardData = {
  id: string; slug: string; sku: string; name_en: string; name_ur: string | null;
  price_pkr: number; regular_price_pkr: number | null; condition: "new" | "used" | "refurbished";
  brand_name: string | null; brand_name_ur: string | null;
  image_path: string | null; image_alt: string | null;
  quantity: number;
};

export type VehicleModel = { id: string; slug: string; name: string; name_ur: string | null; brand_slug: string; brand_name: string };
export type ProductDetail = {
  id: string; slug: string; sku: string; name_en: string; name_ur: string | null;
  description_en: string | null; description_ur: string | null;
  specifications: Record<string, string | number | boolean>;
  price_pkr: number; regular_price_pkr: number | null; condition: "new" | "used" | "refurbished";
  brand: { name: string; name_ur: string | null; slug: string } | null;
  category: { name: string; name_ur: string | null; slug: string } | null;
  images: { storage_path: string; alt_text: string | null }[];
  part_numbers: { part_number: string; kind: "oem" | "aftermarket" | "other" }[];
  compatibility: { model_name: string; model_name_ur: string | null; brand_name: string; brand_name_ur: string | null; year_from: number | null; year_to: number | null; notes: string | null }[];
  quantity: number;
};
