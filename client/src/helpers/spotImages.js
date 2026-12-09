/**
 * spotImages — local illustration mapping per Skate Spot.
 *
 * These are skateboard illustrations (not photos of the actual locations),
 * stored locally under public/images/spots so they ship with the Vite build.
 * Keyed by spot name; falls back to SpotPlaceholder when absent or on error.
 */
export const SPOT_IMAGES = {
  "GBK Skatepark Senayan": "/images/spots/gbk-senayan.jpg",
  "Monas Plaza": "/images/spots/monas-plaza.jpg",
  "Sirkuit Ancol Skatepark": "/images/spots/sirkuit-ancol.jpg",
  "Kota Tua Fatahillah": "/images/spots/kota-tua.jpg",
  "Arena Vert GBK": "/images/spots/arena-vert.jpg",
  "Malioboro Street": "/images/spots/malioboro.jpg",
  "Taman Pintu Yogyakarta": "/images/spots/taman-pintu.jpg",
  "Trans Studio Bandung": "/images/spots/trans-studio.jpg",
  "Asia Afrika": "/images/spots/asia-afrika.jpg",
  "Kuta Beach Skatepark": "/images/spots/kuta-beach.jpg",
};

export function spotImageFor(name) {
  return SPOT_IMAGES[name] || null;
}
