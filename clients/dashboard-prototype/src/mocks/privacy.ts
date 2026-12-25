// Data protection (GDPR) of the firm: the requests of the people the firm holds data about (to get their data, to have it
// erased), who in the firm may read personal data, and the export of one person's data. The requests and the export are
// written to the event log (src/prototype/audit.ts) like every other action. Example data: invented people.
import { accounts, effectivePermissions, fullName } from "@/prototype/access";
import { record } from "@/prototype/audit";
import { listCustomerRefs } from "@/mocks/crm";
import { LEAVES, TREE, permissionName } from "@/lib/permissions";
import { createStore } from "@/mocks/util";

export type SubjectKind = "employee" | "customer";
export type RequestKind = "export" | "erase";
export type DataRequest = {
  id: string;
  kind: RequestKind;
  subjectKind: SubjectKind;
  subject: string;
  at: string;
  /** The day the firm must answer by: one month after the request (GDPR, Article 12). */
  due: string;
  status: "open" | "done";
  closedAt?: string;
};

const day = (offset: number) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);

const store = createStore<DataRequest[]>([
  { id: "dr-1", kind: "export", subjectKind: "employee", subject: "Nika Šinkovec", at: day(-40), due: day(-10), status: "done", closedAt: day(-33) },
  { id: "dr-2", kind: "erase", subjectKind: "customer", subject: "Novak d.o.o.", at: day(-6), due: day(24), status: "open" },
]);

export const useDataRequests = () => store.use();

export type Subject = { id: string; name: string; kind: SubjectKind };

/** The people the firm holds data about and can answer a request for: its own people and its customers. */
export const subjects = (): Subject[] => [
  ...accounts().map((a) => ({ id: a.id, name: fullName(a), kind: "employee" as const })),
  ...listCustomerRefs().map((c) => ({ id: c.id, name: c.name, kind: "customer" as const })),
];

export function openRequest(kind: RequestKind, subject: Subject) {
  const request: DataRequest = {
    id: `dr-${Date.now().toString(36)}`,
    kind,
    subjectKind: subject.kind,
    subject: subject.name,
    at: day(0),
    due: day(30),
    status: "open",
  };
  store.set([request, ...store.get()]);
  record({ action: kind === "export" ? "exportRequested" : "erasureRequested", module: "business", feature: "gdpr", target: subject.name, personal: true });
}

export function closeRequest(id: string) {
  const request = store.get().find((r) => r.id === id);
  if (!request || request.status === "done") return;
  store.set(store.get().map((r) => (r.id === id ? { ...r, status: "done", closedAt: day(0) } : r)));
  record({ action: request.kind === "export" ? "exportDone" : "erasureDone", module: "business", feature: "gdpr", target: request.subject, personal: true });
}

/** The data held about one person, as the file the firm hands over. */
export function exportSubject(subject: Subject): string {
  const base = { exportedAt: new Date().toISOString(), subject: subject.name, kind: subject.kind };
  const data =
    subject.kind === "employee"
      ? (() => {
          const a = accounts().find((x) => x.id === subject.id);
          return a ? { name: fullName(a), email: a.email, phone: a.phoneNumber, job: a.job, locale: a.locale, account: { active: a.isActive, emailConfirmed: a.emailConfirmed, twoFactor: a.twoFactorEnabled } } : {};
        })()
      : (() => {
          const c = listCustomerRefs().find((x) => x.id === subject.id);
          return c ? { name: c.name, email: c.email, address: c.address } : {};
        })();
  record({ action: "dataExported", module: "business", feature: "gdpr", target: subject.name, personal: true });
  return JSON.stringify({ ...base, data }, null, 2);
}

/** The features that show personal data and the people who may read them, from the roles each person holds. */
export function personalDataAccess(): { module: string; feature: string; people: string[] }[] {
  return TREE.flatMap((m) =>
    m.features
      .filter((f) => f.personal)
      .map((f) => {
        const read = permissionName(m.id, f.id, "read") ?? LEAVES.find((l) => l.module === m.id && l.feature === f.id)?.name ?? "";
        return {
          module: m.id,
          feature: f.id,
          people: accounts()
            .filter((a) => a.isActive && effectivePermissions(a.id).includes(read))
            .map((a) => fullName(a)),
        };
      }),
  );
}
