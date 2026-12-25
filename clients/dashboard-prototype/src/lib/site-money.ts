import { siteBalance, type Site, type useConstruction } from "@/mocks/construction";
import { extraNet, extrasOfSite, isAgreed, type useExtras } from "@/mocks/extras";
import { hoursOfSite, type useHrm } from "@/mocks/hrm";
import type { useLeave } from "@/mocks/leave";
import { tripCost, tripsOfSite, type useTrips } from "@/mocks/trips";
import { today } from "@/mocks/util";

// The money of one site, put together from the modules that hold its parts (the page composes, the modules do not call
// each other). Expected: the accepted quote and the approved extra works. Costs count as soon as they are written down, paid
// or not: delivery notes (material), trip orders (transport) and recorded hours times the hourly rate (labour). A
// subcontractor has no rate: their work comes in as a delivery note of theirs.

type Sources = {
  construction: ReturnType<typeof useConstruction>;
  extras: ReturnType<typeof useExtras>;
  trips: ReturnType<typeof useTrips>;
  hrm: ReturnType<typeof useHrm>;
  leave: ReturnType<typeof useLeave>;
};

const cents = (amount: number) => Math.round(amount * 100) / 100;

export function siteMoney(site: Site, { construction, extras, trips, hrm, leave }: Sources) {
  const contract = construction.contracts[site.projectId ?? site.id] ?? 0;
  const extra = cents(extrasOfSite(extras, site.id).filter(isAgreed).reduce((sum, x) => sum + extraNet(x), 0));
  const notes = construction.deliveries.filter((d) => d.siteId === site.id);
  const material = cents(notes.reduce((sum, d) => sum + d.amount, 0));
  const unpaid = cents(notes.filter((d) => !d.paidOn).reduce((sum, d) => sum + d.amount, 0));
  const transport = cents(tripsOfSite(trips, site.id).reduce((sum, x) => sum + tripCost(x), 0));
  const labour = cents(
    hoursOfSite(hrm, site.id)
      .filter((h) => h.date <= today())
      .reduce((sum, h) => sum + h.hours * (leave.rates[h.workerId] ?? 0), 0),
  );
  const expected = cents(contract + extra);
  const spent = cents(material + transport + labour);
  const received = siteBalance(construction, site).incomeTotal;
  return { contract, extra, expected, received, open: cents(expected - received), material, unpaid, transport, labour, spent, margin: cents(expected - spent) };
}
