import type { WorkerKind } from "@/mocks/contracts";

/** The three kinds of people HRM keeps, with the address segment of each: /hrm/employees, /hrm/subcontractors, /hrm/students. */
export const KINDS: { kind: WorkerKind; slug: string }[] = [
  { kind: "employee", slug: "employees" },
  { kind: "subcontractor", slug: "subcontractors" },
  { kind: "student", slug: "students" },
];

export const slugOf = (kind: WorkerKind) => KINDS.find((k) => k.kind === kind)!.slug;
