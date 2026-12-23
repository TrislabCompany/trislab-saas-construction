// Where things are, roughly: enough to say how far a warehouse is from a site. A real product asks a map service for the
// route; the prototype knows the towns of the example story and computes the straight line, then a road factor.

export type Place = { lat: number; lng: number };

/** The towns the example data uses (and a few more), by the name an address ends with. */
const TOWNS: Record<string, Place> = {
  vipava: { lat: 45.8459, lng: 13.9625 },
  "šempeter": { lat: 45.9267, lng: 13.6403 },
  "renče": { lat: 45.8953, lng: 13.6372 },
  idrija: { lat: 46.0029, lng: 14.0295 },
  "ajdovščina": { lat: 45.8867, lng: 13.9094 },
  "nova gorica": { lat: 45.9561, lng: 13.6486 },
  postojna: { lat: 45.7744, lng: 14.2136 },
  ljubljana: { lat: 46.0569, lng: 14.5058 },
  koper: { lat: 45.5481, lng: 13.7302 },
  kranj: { lat: 46.2389, lng: 14.3556 },
  bled: { lat: 46.3683, lng: 14.1146 },
  maribor: { lat: 46.5547, lng: 15.6459 },
  celje: { lat: 46.2364, lng: 15.2677 },
  "sežana": { lat: 45.7089, lng: 13.8723 },
  tolmin: { lat: 46.1832, lng: 13.7316 },
};

const fold = (text: string) => text.toLowerCase();

/** The place an address is in: the first known town its text names (after the street), or null when it names none. */
export function locate(address: string): Place | null {
  const text = fold(address);
  let best: { at: number; place: Place } | null = null;
  for (const [town, place] of Object.entries(TOWNS)) {
    const at = text.lastIndexOf(town);
    if (at >= 0 && (best === null || at > best.at)) best = { at, place };
  }
  return best?.place ?? null;
}

const rad = (deg: number) => (deg * Math.PI) / 180;

/** Kilometres by road, roughly: the straight line between two places, times 1.3. One decimal. */
export function roadKm(a: Place, b: Place): number {
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  const line = 2 * 6371 * Math.asin(Math.sqrt(h));
  return Math.max(0.5, Math.round(line * 1.3 * 10) / 10);
}

/** Minutes of driving at an average of 50 km/h (roads of the area, a loaded van). */
export const driveMinutes = (km: number) => Math.round((km / 50) * 60);

/** The road distance between a warehouse and an address, or null when the address is not one of the known towns. */
export function kmToAddress(from: Place, address: string): number | null {
  const to = locate(address);
  return to ? roadKm(from, to) : null;
}
