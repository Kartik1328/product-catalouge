/**
 * Sample catalogue for PREVIEW MODE only (NEXT_PUBLIC_DEMO_MODE=1). It stands in for the
 * database so the site can be shown without one. It's never used once a real database is
 * connected. IDs and dates are fixed, so every server instance holds identical data.
 */
import type { Database } from "@/lib/supabase/database.types";

type Tables = Database["public"]["Tables"];
export type DemoCategory = Tables["categories"]["Row"];
export type DemoProduct = Tables["products"]["Row"];
export type DemoImage = Tables["product_images"]["Row"];
export type DemoSettings = Tables["site_settings"]["Row"];

/** Shown on the admin login page in preview mode. Not a real account. */
export const DEMO_LOGIN = { email: "demo@example.com", password: "preview2026" } as const;

const uuid = (group: string, n: number) =>
  `d0000000-0000-4000-8${group}-${String(n).padStart(12, "0")}`;
const at = (hoursAfterStart: number) =>
  new Date(Date.UTC(2026, 11, 1, 9) + hoursAfterStart * 3_600_000).toISOString();

export const DEMO_CATEGORIES: DemoCategory[] = [
  { id: uuid("001", 1), name: "Home & Kitchen", slug: "home-kitchen", sort_order: 1 },
  { id: uuid("001", 2), name: "Hardware & Tools", slug: "hardware-tools", sort_order: 2 },
  { id: uuid("001", 3), name: "Electricals", slug: "electricals", sort_order: 3 },
].map((c) => ({ ...c, created_at: at(0), updated_at: at(0) }));

type Seed = {
  key: string; // photo file name in /public/demo/products
  name: string;
  price: number;
  category: 1 | 2 | 3;
  short: string;
  description: string;
  availability?: DemoProduct["availability"];
  featured?: boolean;
  hidden?: boolean;
};

const SEED: Seed[] = [
  {
    key: "pressure-cooker",
    name: "Aluminium Pressure Cooker, 3 Litre",
    price: 1450,
    category: 1,
    featured: true,
    short: "Classic inner-lid cooker for everyday dal, rice and sabzi.",
    description:
      "Hard-wearing aluminium body with a sturdy handle and pressure regulator.\n\nSuits families of 3–4. Works on gas stoves. Spare gaskets and safety valves available at the shop.",
  },
  {
    key: "tiffin",
    name: "3-Tier Stainless Steel Tiffin Box",
    price: 650,
    category: 1,
    featured: true,
    short: "Leak-resistant steel containers with a carry handle.",
    description:
      "Three stackable food-grade stainless steel containers held by a steel clip and handle. Easy to wash and rust-free.",
  },
  {
    key: "frying-pan",
    name: "Non-Stick Granite Frying Pan, 24 cm",
    price: 899,
    category: 1,
    short: "Granite-finish coating for low-oil cooking.",
    description:
      "Even heating base with a cool-touch handle. Suitable for gas stoves. Use wooden or silicone spatulas to protect the coating.",
  },
  {
    key: "knife-set",
    name: "Kitchen Knife Set with Steel Block (6 pcs)",
    price: 1299,
    category: 1,
    short: "Sharp stainless steel knives in a space-saving block.",
    description:
      "Includes chef's knife, bread knife, utility knife, paring knife and vegetable knife, with a stainless steel storage block.",
  },
  {
    key: "water-bottle",
    name: "Stainless Steel Water Bottle, 1 Litre",
    price: 425,
    category: 1,
    short: "Single-wall steel bottle with a screw cap.",
    description: "Rust-proof, light and easy to clean. Ideal for school, office and travel.",
  },
  {
    key: "mixer",
    name: "Mixer Grinder 500 W with 3 Jars",
    price: 2899,
    category: 1,
    featured: true,
    short: "For chutneys, masalas and batters, with 3 speed settings.",
    description:
      "500 W motor with overload protection. Comes with a large jar, a medium jar and a chutney jar, all stainless steel.",
  },
  {
    key: "hammer",
    name: "Claw Hammer, 500 g",
    price: 349,
    category: 2,
    short: "Forged steel head with a non-slip rubber grip.",
    description: "Drive and pull nails with ease. Shock-absorbing handle for comfortable use.",
  },
  {
    key: "drill",
    name: "Cordless Drill Driver 12 V",
    price: 3499,
    category: 2,
    featured: true,
    short: "Rechargeable drill with 2 speeds, charger included.",
    description:
      "Drills wood, metal and plastic, and drives screws. 18 torque settings, LED work light, battery and charger included.",
  },
  {
    key: "screwdrivers",
    name: "Precision Screwdriver Set (8 pcs)",
    price: 299,
    category: 2,
    short: "Small flat and Phillips screwdrivers in a case.",
    description: "For spectacles, mobiles, watches and electronics. Magnetic tips.",
  },
  {
    key: "tape",
    name: "Measuring Tape, 3 m",
    price: 149,
    category: 2,
    short: "Metric and inch markings with a belt clip and lock.",
    description: "Durable steel blade with an auto-return case.",
  },
  {
    key: "wrench",
    name: 'Adjustable Wrench Set, 8" and 12"',
    price: 549,
    category: 2,
    short: "Two adjustable spanners for plumbing and fittings.",
    description: "Chrome-plated steel with a smooth adjusting screw and clear size markings.",
  },
  {
    key: "pliers",
    name: "Cutting Pliers, 8 inch",
    price: 275,
    category: 2,
    short: "Hardened jaws for cutting wire, with cushioned grips.",
    description: "Ideal for binding wire, small nails and general workshop use.",
  },
  {
    key: "wire",
    name: "GI Binding Wire Reel, 25 kg",
    price: 2150,
    category: 2,
    availability: "not_specified",
    short: "Galvanised iron wire for construction and fencing.",
    description: "Rust-resistant galvanised wire on a reel. Loose quantities also available.",
  },
  {
    key: "led-bulb",
    name: "LED Bulb 9 W, Cool Day Light",
    price: 99,
    category: 3,
    short: "Bright, energy-saving B22 bulb.",
    description: "Replaces a 60 W bulb. Long life and instant start. B22 (pin) base.",
  },
  {
    key: "power-strip",
    name: "Extension Board, 4 Sockets with Switch",
    price: 449,
    category: 3,
    short: "Surge-protected board with a 2 m cable.",
    description: "Four universal sockets, master switch with indicator, and fuse protection.",
  },
  {
    key: "ceiling-fan",
    name: "Ceiling Fan 1200 mm (48 inch)",
    price: 1899,
    category: 3,
    short: "High-speed fan with 3 blades for rooms up to 12×12 ft.",
    description:
      "Powerful motor with good air delivery. Downrod and installation hardware included.",
  },
  {
    key: "desk-lamp",
    name: "Table Lamp with Fabric Shade",
    price: 1150,
    category: 3,
    availability: "out_of_stock",
    short: "Ceramic base with a cream fabric shade.",
    description: "Warm bedside light. Uses one E27 bulb (not included).",
  },
  {
    key: "iron",
    name: "Steam Iron 1250 W",
    price: 1299,
    category: 3,
    hidden: true,
    short: "Steam and dry iron with a non-stick soleplate.",
    description:
      "Adjustable temperature and steam control, with a spray and burst-of-steam function.",
  },
];

const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export const DEMO_PRODUCTS: DemoProduct[] = SEED.map((s, i) => ({
  id: uuid("002", i + 1),
  name: s.name,
  slug: slugify(s.name),
  price: s.price,
  short_description: s.short,
  description: s.description,
  category_id: DEMO_CATEGORIES[s.category - 1].id,
  sku: `TE-${String(i + 1).padStart(3, "0")}`,
  availability: s.availability ?? "in_stock",
  is_published: !s.hidden,
  is_featured: Boolean(s.featured),
  // Later items are "newer", so "Newest first" shows the end of the list first.
  created_at: at(i + 1),
  updated_at: at(i + 1),
}));

export const DEMO_IMAGES: DemoImage[] = SEED.map((s, i) => ({
  id: uuid("003", i + 1),
  product_id: DEMO_PRODUCTS[i].id,
  url: `/demo/products/${s.key}.jpg`,
  storage_path: null,
  sort_order: 0,
  created_at: at(i + 1),
}));

export const DEMO_SETTINGS: DemoSettings = {
  id: true,
  business_name: "Thakur Enterprises",
  tagline: "Hardware, electricals & kitchenware at honest prices",
  welcome_message:
    "Browse our range of kitchenware, tools and electricals with up-to-date prices. Visit the shop or call us for any enquiry.",
  about_text:
    "Thakur Enterprises is a family-run shop serving local homes, contractors and workshops.\n\nWe stock trusted everyday products, from pressure cookers and tiffins to power tools, fans and wiring, and we're always happy to help you choose the right item.\n\n(Sample text for this preview.)",
  logo_url: null,
  phone: "+91 98765 43210",
  email: "hello@example.com",
  address: "Shop No. 12, Main Market (sample address)",
  map_embed_url: null,
  show_phone: true,
  show_email: true,
  show_address: true,
  show_map: false,
  seo_title: null,
  seo_description: null,
  share_image_url: null,
  updated_at: at(0),
};
