/** Everything here comes from oakbarrelbar.com — no invented facts. */

export const SITE = {
  name: "The Oak Barrel",
  street: "166 Oak Street",
  city: "Wyandotte",
  region: "MI",
  country: "US",
  phone: "+1 313-456-9909",
  tel: "tel:+13134569909",
  /** Reservations have their own line. */
  reservePhone: "+1 313-312-4110",
  reserveTel: "tel:+13133124110",
  email: "theoakbarrelwyandotte@gmail.com",
  instagram: "https://www.instagram.com/oakbarrelwyandotte/",
  facebook: "https://www.facebook.com/profile.php?id=100066416667255",
  maps: "https://maps.google.com/?q=166+Oak+Street,+Wyandotte,+MI",
  coords: "42.2142° N — 83.1499° W",
};

/** 0 = Sunday. [openHour, closeHour] in local (America/Detroit) time; close may pass midnight. */
export const HOURS: Record<number, [number, number] | null> = {
  0: null,
  1: null,
  2: [17, 24],
  3: [17, 24],
  4: [17, 24],
  5: [17, 26],
  6: [17, 26],
};

/** One-off changes by Detroit date (YYYY-MM-DD). They apply on that date only; past entries are harmless. */
export const SPECIAL_HOURS: Record<string, [number, number] | null> = {
  "2026-12-02": [17, 24],
};

/** Hours for a calendar date, one-off changes included. */
export function hoursOn(d: Date) {
  const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  return key in SPECIAL_HOURS ? SPECIAL_HOURS[key] : HOURS[d.getDay()];
}

export const HOURS_LIST = [
  { days: "Tuesday — Thursday", time: "5 PM — 12 AM" },
  { days: "Friday — Saturday", time: "5 PM — 2 AM" },
  { days: "Sunday — Monday", time: "Closed" },
];

const DAY = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const fmt = (h: number) => {
  const hh = h % 24;
  if (hh === 0) return "midnight";
  const s = hh >= 12 ? "PM" : "AM";
  return `${hh % 12 || 12} ${s}`;
};

/** Today's hours as a line of text, only when they differ from the usual ones. */
export function specialToday(now = new Date()): string | null {
  const key = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Detroit", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  if (!(key in SPECIAL_HOURS)) return null;
  const h = SPECIAL_HOURS[key];
  return h ? `${fmt(h[0])} — ${h[1] === 24 ? "12 AM" : fmt(h[1])}` : "Closed";
}

/** Live open/closed line computed in Wyandotte's timezone. */
export function openStatus(now = new Date()): { open: boolean; text: string } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Detroit",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    hour12: false,
  }).formatToParts(now);
  const get = (t: string) => Number(parts.find((p) => p.type === t)!.value);
  const on = (offset: number) => new Date(get("year"), get("month") - 1, get("day") + offset);
  const hour = get("hour") % 24;
  const minute = get("minute");
  const h = hour + minute / 60;

  // still open from last night?
  const prev = hoursOn(on(-1));
  if (prev && prev[1] > 24 && h < prev[1] - 24) return { open: true, text: `Open now — until ${fmt(prev[1])}` };

  const today = hoursOn(on(0));
  if (today && h >= today[0] && h < today[1]) return { open: true, text: `Open now — until ${fmt(today[1])}` };
  if (today && h < today[0]) return { open: false, text: `Opens today at ${fmt(today[0])}` };

  for (let i = 1; i <= 7; i++) {
    const d = on(i).getDay();
    const hrs = hoursOn(on(i));
    if (hrs) return { open: false, text: `Opens ${i === 1 ? "tomorrow" : DAY[d]} at ${fmt(hrs[0])}` };
  }
  return { open: false, text: "" };
}

export const FEATURES = [
  {
    n: "01",
    eyebrow: "Signature cocktails",
    title: ["Cocktails", "with an attitude."],
    italic: 1,
    body: "Built to order behind a back bar that runs the length of the room. The smoked old fashioned arrives under its own drift of oak smoke.",
    detail: ["Stirred", "Shaken", "Smoked"],
  },
  {
    n: "02",
    eyebrow: "Exclusive distillates",
    title: ["The top shelf,", "poured properly."],
    italic: 1,
    body: "Exclusive distillates and fine wines for the whiskey devotee who knows exactly what they want — and the curious one who’s about to find out.",
    detail: ["Whiskey", "Wine", "Agave"],
  },
  {
    n: "03",
    eyebrow: "Live entertainment",
    title: ["The room has", "a soundtrack."],
    italic: 1,
    body: "DJ Donnie‑T every Friday, 9 to midnight. Pure Soul — 70s soul, R&B and Motown — every 2nd & 4th Wednesday, 6 to 8.",
    detail: ["Wednesday", "Thursday", "Friday", "Saturday"],
  },
  {
    n: "04",
    eyebrow: "Private events & bottle service",
    title: ["Your night,", "held for you."],
    italic: 1,
    body: "Private parties, premium bottle service and photo sessions — with a full menu from our sister restaurant, Prime 166.",
    detail: ["Events", "Bottles", "Dining"],
  },
];

/** The bar's own photography. `pos` is the object-position used when a frame crops the photo. */
export const GALLERY = [
  { src: "/img/bar-setup.jpg", w: 1320, h: 1277, caption: "Behind the bar", note: "Bitters, strainers, jiggers, ready", shape: "wide", pos: "50% 72%" },
  { src: "/img/peel-and-cherry.jpg", w: 1320, h: 1318, caption: "Peel & cherry", note: "Garnished by hand", shape: "tall", pos: "50% 50%" },
  { src: "/img/stirred.jpg", w: 1320, h: 1318, caption: "Stirred, not rushed", note: "Big ice, slow spoon", shape: "tall", pos: "50% 50%" },
  { src: "/img/espresso-martini.jpg", w: 1320, h: 1306, caption: "Espresso Martini", note: "Vodka, espresso, coffee liqueur", shape: "tall", pos: "60% 50%" },
] as const;

export const STATS = [
  { value: 166, prefix: "", suffix: "", label: "Oak Street, Wyandotte — our address and our name." },
  { value: 4, prefix: "", suffix: "", label: "Nights of live music, every week. Wednesday through Saturday." },
  { value: 2, prefix: "", suffix: " AM", label: "Last call on Fridays & Saturdays." },
  { value: 7, prefix: "$", suffix: "", label: "Martinis at Girls Dinner — Wednesdays, after 5." },
];

/** Prefix a /public path with the deploy base path (GitHub Pages serves from /oak-barrel). */
export const asset = (path: string) => `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}${path}`;


/** Transcribed from the bar's printed menu (Classic Cocktails + Fall Features). */
export type MenuItem = { name: string; price: number; desc: string; note?: string; tag?: string };

export const MENU: { classics: MenuItem[]; fall: MenuItem[] } = {
  classics: [
    { name: "Classic Mojito", price: 12, desc: "White rum, fresh lime, simple syrup, fresh mint." },
    { name: "Old Fashioned", price: 13, desc: "Bourbon, aromatic bitters, sugar, orange twist.", note: "Smoked +$1" },
    { name: "Manhattan", price: 13, desc: "Rye whiskey, sweet vermouth, aromatic bitters." },
    { name: "New York Sour", price: 13, desc: "Bourbon, fresh lemon, simple syrup, Cabernet Sauvignon float." },
    { name: "Moscow Mule", price: 10, desc: "Vodka, fresh lime, ginger beer." },
    { name: "Dirty Martini", price: 13, desc: "Gin or vodka, olive brine." },
    { name: "Espresso Martini", price: 13, desc: "Vodka, espresso, coffee liqueur, vanilla." },
    { name: "Negroni", price: 12, desc: "Gin, Campari, sweet vermouth, orange twist." },
    { name: "Bourbon Smash", price: 12, desc: "Bourbon, fresh lemon, strawberry purée, simple syrup." },
    { name: "Margarita", price: 11, desc: "Tequila, fresh lime, agave, orange liqueur." },
    { name: "Paloma", price: 11, desc: "Tequila, fresh lime, grapefruit juice, soda water." },
    { name: "Aperol Spritz", price: 11, desc: "Aperol, prosecco, soda water, orange slice." },
    { name: "Bee’s Knees", price: 13, desc: "Gin, honey syrup, fresh lemon." },
    { name: "Oak Revolver", price: 14, desc: "Bourbon, espresso, coffee liqueur, orange bitters, orange slice." },
  ],
  fall: [
    { name: "The Saturn", price: 14, desc: "Gin, passion fruit, fresh lemon, orgeat, falernum.", tag: "Nitro-infused · On tap" },
    { name: "Suffering Bastard", price: 14, desc: "Gin, brandy, fresh lime, aromatic bitters, ginger syrup, soda water." },
    { name: "Cider Paloma", price: 14, desc: "Tequila, apple cider, fresh lime, grapefruit juice, soda water." },
    { name: "Pumpkin Spiced Espresso Martini", price: 15, desc: "Vodka, espresso, coffee liqueur, pumpkin spice syrup." },
    { name: "Peach Bourbon Smash", price: 16, desc: "Brown butter-washed house bourbon blend, peach, fresh lemon, mint." },
  ],
};
