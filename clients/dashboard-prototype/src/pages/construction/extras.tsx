import { useMemo, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Check, FilePlus2, Pencil, Plus, Printer, Send, Trash2, Undo2, X } from "lucide-react";
import { Badge, Button, Input } from "@trislabcompany/framework-ui";
import { NativeSelect } from "@/components/controls";
import { GLink as Link } from "@/components/gated";
import { Crumbs, Fact, FieldError, FormPage, FormSection, SelectField, TextAreaField, TextField, useTried } from "@/components/form-kit";
import { EntityPageHeader } from "@/components/list";
import { DataList, DataRow, EmptyState, ListToolbar } from "@/components/list-kit";
import { NumberInput } from "@/components/number-input";
import type { SignKind } from "@/components/sign";
import { useSiteTrail } from "@/components/site-trail";
import { useCanOpen } from "@/hooks/use-can-open";
import { useFormat } from "@/hooks/use-format";
import { siteById, useConstruction } from "@/mocks/construction";
import {
  DECISION_CHANNELS,
  EXTRA_REQUESTERS,
  EXTRA_STATUSES,
  billExtra,
  decideExtra,
  deleteExtra,
  extraById,
  extraNet,
  finishExtra,
  reopenExtra,
  saveExtra,
  sendExtra,
  useExtras,
  type DecisionChannel,
  type ExtraLine,
  type ExtraRequester,
  type ExtraStatus,
  type ExtraWork,
} from "@/mocks/extras";
import { VAT } from "@/mocks/finance";
import { newId } from "@/mocks/util";
import { NotFoundPage } from "@/pages/not-found";
import { currentAccount, fullName } from "@/prototype/access";

// Extra works (dodatna dela) of the sites: what was not in the accepted quote. The firm writes it down and prices it, the
// investor approves or refuses it, and only then is it done and billed. The answer is kept with who gave it, when and how.

const SIGN: Partial<Record<ExtraStatus, SignKind>> = { sent: "watch", approved: "safe", rejected: "stop", done: "safe" };

function ExtraBadge({ status }: { status: ExtraStatus }) {
  const { t } = useTranslation("extras");
  return <Badge variant={status === "approved" || status === "done" || status === "invoiced" ? "success" : status === "sent" ? "brand" : "outline"}>{t(`status.${status}`)}</Badge>;
}

export function ExtrasPage() {
  const { t } = useTranslation("extras");
  const { t: tk } = useTranslation("construction");
  const { date, moneyOf } = useFormat();
  const money = moneyOf("construction.extras.amounts");
  const [params, setParams] = useSearchParams();
  const { extras } = useExtras();
  const { sites } = useConstruction();
  const site = params.get("site") ?? "all";
  const { trail, query: siteQuery } = useSiteTrail("extras");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | ExtraStatus>("all");
  const staff = currentAccount().kind === "staff";

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return extras
      .filter((x) => (site === "all" || x.siteId === site) && (filter === "all" || x.status === filter))
      .filter((x) => needle === "" || `${x.number} ${x.title} ${x.reason}`.toLowerCase().includes(needle))
      .sort((a, b) => b.createdOn.localeCompare(a.createdOn));
  }, [extras, site, filter, query]);

  const add = staff ? (
    <Button asChild className="min-h-[var(--control-h)] w-full sm:w-auto">
      <Link to={site === "all" ? "/construction/extras/new" : `/construction/extras/new?site=${site}`}>
        <Plus aria-hidden="true" />
        {t("new")}
      </Link>
    </Button>
  ) : undefined;

  return (
    <div className="space-y-6">
      {trail && <Crumbs items={trail} />}
      <EntityPageHeader icon={FilePlus2} title={t("title")} description={t("description")}>
        {add}
      </EntityPageHeader>
      <ListToolbar
        search={{ value: query, onChange: setQuery, label: t("search.label"), placeholder: t("search.placeholder") }}
        filter={{ value: filter, onChange: (v) => setFilter(v as "all" | ExtraStatus), label: t("filter"), options: [{ id: "all", label: t("all") }, ...EXTRA_STATUSES.map((s) => ({ id: s, label: t(`status.${s}`) }))] }}
      >
        <NativeSelect aria-label={tk("filter.site")} value={site} onChange={(e) => (e.target.value === "all" ? setParams({}) : setParams({ site: e.target.value }))} className="w-full sm:w-auto sm:max-w-72">
          <option value="all">{tk("filter.allSites")}</option>
          {sites.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </NativeSelect>
      </ListToolbar>
      {visible.length === 0 ? (
        <EmptyState title={t("empty.title")} hint={t("empty.hint")} action={add} />
      ) : (
        <DataList>
          {visible.map((x) => (
            <DataRow
              key={x.id}
              to={`/construction/extras/${x.id}${siteQuery}`}
              title={`${x.number} · ${x.title}`}
              sign={SIGN[x.status]}
              badge={<ExtraBadge status={x.status} />}
              meta={[date(x.createdOn), sites.find((s) => s.id === x.siteId)?.name, x.urgent ? t("urgent") : ""].filter(Boolean).join(" · ")}
              aside={<p className="font-display text-xl font-semibold">{money(extraNet(x))}</p>}
            />
          ))}
        </DataList>
      )}
    </div>
  );
}

export function ExtraFormPage() {
  const { t } = useTranslation("extras");
  const { t: tk } = useTranslation("construction");
  const { t: tc } = useTranslation("common");
  const { moneyOf, canSee } = useFormat();
  const money = moneyOf("construction.extras.amounts");
  const { extraId } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const state = useExtras();
  const { sites } = useConstruction();
  const existing = extraById(state, extraId);
  const { tried, attempt } = useTried();
  const prices = canSee("construction.extras.amounts");
  const [form, setForm] = useState({
    siteId: existing?.siteId ?? params.get("site") ?? sites.find((s) => s.status === "inProgress")?.id ?? sites[0]?.id ?? "",
    title: existing?.title ?? "",
    reason: existing?.reason ?? "",
    requestedBy: existing?.requestedBy ?? ("investor" as ExtraRequester),
    extraDays: existing?.extraDays ?? 0,
    urgent: existing?.urgent ?? false,
    lines: existing?.lines ?? ([{ id: newId("xl"), description: "", quantity: 1, unit: "kos", unitPrice: 0 }] as ExtraLine[]),
  });
  const { trail, list, query } = useSiteTrail("extras", existing ? t("form.titleEdit", { number: existing.number }) : t("form.titleNew"));
  if (currentAccount().kind !== "staff" || (extraId && existing?.status !== "draft")) return <NotFoundPage />;

  const missing = { title: form.title.trim() === "", reason: form.reason.trim() === "", lines: form.lines.every((l) => l.description.trim() === "") };
  const change = (id: string, patch: Partial<ExtraLine>) => setForm((f) => ({ ...f, lines: f.lines.map((l) => (l.id === id ? { ...l, ...patch } : l)) }));

  return (
    <FormPage
      title={existing ? t("form.titleEdit", { number: existing.number }) : t("form.titleNew")}
      description={t("form.hint")}
      backTo={list}
      backLabel={t("title")}
      trail={trail}
      submitLabel={t("form.save")}
      onSubmit={() => {
        attempt();
        if (missing.title || missing.reason || missing.lines || form.siteId === "") return false;
        const id = saveExtra({ ...form, id: existing?.id, title: form.title.trim(), reason: form.reason.trim(), lines: form.lines.filter((l) => l.description.trim() !== "") }, fullName(currentAccount()));
        toast.success(t("form.saved"));
        void navigate(`/construction/extras/${id}${query || `?site=${form.siteId}`}`);
      }}
    >
      <SelectField label={tk("filter.site")} required value={form.siteId} onChange={(siteId) => setForm({ ...form, siteId })} options={sites.map((s) => ({ id: s.id, label: s.name }))} />
      <TextField label={t("form.title")} required value={form.title} onChange={(title) => setForm({ ...form, title })} error={tried && missing.title && tc("form.required")} />
      <TextAreaField label={t("form.reason")} hint={t("form.reasonHint")} required value={form.reason} onChange={(reason) => setForm({ ...form, reason })} error={tried && missing.reason && tc("form.required")} />
      <SelectField label={t("form.requestedBy")} value={form.requestedBy} onChange={(v) => setForm({ ...form, requestedBy: v as ExtraRequester })} options={EXTRA_REQUESTERS.map((r) => ({ id: r, label: t(`requester.${r}`) }))} />

      <FormSection title={t("form.lines")}>
        {!prices && <p className="text-base text-muted-foreground">{t("form.noPrices")}</p>}
        <ul className="space-y-4 sm:space-y-2">
          {form.lines.map((line, index) => (
            <li key={line.id} className={`grid grid-cols-[1fr_1fr_1fr_auto] gap-2 ${prices ? "sm:grid-cols-[1fr_6rem_5rem_7rem_auto]" : "sm:grid-cols-[1fr_6rem_5rem_auto]"}`}>
              <div className="max-sm:col-span-4">
                <Input value={line.description} aria-label={t("form.lineDescription", { n: index + 1 })} placeholder={t("form.lineDescription", { n: index + 1 })} aria-invalid={tried && missing.lines && index === 0} onChange={(e) => change(line.id, { description: e.target.value })} />
              </div>
              <div>
                <NumberInput value={line.quantity} label={t("form.lineQuantity", { n: index + 1 })} onCommit={(quantity) => change(line.id, { quantity })} />
              </div>
              <Input value={line.unit} aria-label={t("form.lineUnit", { n: index + 1 })} onChange={(e) => change(line.id, { unit: e.target.value })} />
              {prices ? (
                <div>
                  <NumberInput value={line.unitPrice} label={t("form.linePrice", { n: index + 1 })} onCommit={(unitPrice) => change(line.id, { unitPrice })} />
                </div>
              ) : (
                <span className="sm:hidden" />
              )}
              <Button type="button" variant="ghost" size="icon" aria-label={t("form.removeLine", { n: index + 1 })} disabled={form.lines.length === 1} onClick={() => setForm({ ...form, lines: form.lines.filter((l) => l.id !== line.id) })}>
                <Trash2 aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
        {tried && missing.lines && <FieldError>{t("form.linesRequired")}</FieldError>}
        <Button type="button" variant="outline" onClick={() => setForm({ ...form, lines: [...form.lines, { id: newId("xl"), description: "", quantity: 1, unit: "kos", unitPrice: 0 }] })}>
          <Plus aria-hidden="true" />
          {t("form.addLine")}
        </Button>
        {prices && (
          <p className="text-base font-bold" aria-live="polite">
            {t("form.total", { amount: money(extraNet(form)) })}
          </p>
        )}
      </FormSection>

      <div className="space-y-1">
        <p className="text-sm font-medium">{t("form.extraDays")}</p>
        <NumberInput value={form.extraDays} label={t("form.extraDays")} onCommit={(extraDays) => setForm({ ...form, extraDays: Math.round(extraDays) })} className="text-left sm:max-w-32" />
        <p className="text-sm text-muted-foreground">{t("form.extraDaysHint")}</p>
      </div>
      <label className="flex min-h-[var(--control-h)] items-center gap-3 text-base font-medium">
        <input type="checkbox" checked={form.urgent} onChange={(e) => setForm({ ...form, urgent: e.target.checked })} className="size-5 accent-primary" />
        {t("form.urgent")}
      </label>
      <p className="text-sm text-muted-foreground">{t("form.urgentHint")}</p>
    </FormPage>
  );
}

const STEPS = ["draft", "sent", "approved", "done", "invoiced"] as const;

/** Where the extra work stands on its way from the proposal to the bill. A refused one stays at the investor. */
function Steps({ status }: { status: ExtraStatus }) {
  const { t } = useTranslation("extras");
  const at = status === "rejected" ? 1 : STEPS.indexOf(status);
  return (
    <ol className="flex flex-wrap gap-x-5 gap-y-1 text-sm print:hidden" aria-label={t("steps.label")}>
      {STEPS.map((step, index) => (
        <li key={step} aria-current={index === at ? "step" : undefined} className={index === at ? "font-bold" : "text-muted-foreground"}>
          {index + 1}. {t(`steps.${step}`)}
          {index < at && <Check className="ml-1 inline size-4" aria-hidden="true" />}
        </li>
      ))}
    </ol>
  );
}

/** The investor's answer: given by the investor in the app, or recorded by the firm with the way it arrived. */
function Decision({ extra, investor, customerName }: { extra: ExtraWork; investor: boolean; customerName: string }) {
  const { t } = useTranslation("extras");
  const { t: tc } = useTranslation("common");
  const [name, setName] = useState(investor ? fullName(currentAccount()) : customerName);
  const [channel, setChannel] = useState<DecisionChannel>(investor ? "app" : "signature");
  const [note, setNote] = useState("");
  const [missing, setMissing] = useState<"name" | "note" | null>(null);
  const answer = (decision: "approved" | "rejected") => {
    if (name.trim() === "") return setMissing("name");
    if (decision === "rejected" && note.trim() === "") return setMissing("note");
    decideExtra(extra.id, decision, { name: name.trim(), channel, note: note.trim() });
    toast.success(t(`decision.${decision}`));
  };
  return (
    <section aria-labelledby="x-decision" className="space-y-4 border-y border-border py-5 print:hidden">
      <div>
        <h2 id="x-decision" className="font-display text-xl font-bold">
          {investor ? t("decision.titleInvestor") : t("decision.titleStaff")}
        </h2>
        <p className="text-base text-muted-foreground">{investor ? t("decision.hintInvestor") : t("decision.hintStaff")}</p>
      </div>
      {!investor && (
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label={t("decision.name")} required value={name} onChange={setName} error={missing === "name" && tc("form.required")} />
          <SelectField label={t("decision.channel")} value={channel} onChange={(v) => setChannel(v as DecisionChannel)} options={DECISION_CHANNELS.map((c) => ({ id: c, label: t(`channel.${c}`) }))} />
        </div>
      )}
      <TextAreaField label={t("decision.note")} hint={t("decision.noteHint")} value={note} onChange={setNote} error={missing === "note" && t("decision.noteRequired")} />
      <div className="flex flex-wrap gap-3">
        <Button type="button" className="min-h-[var(--control-h)]" onClick={() => answer("approved")}>
          <Check aria-hidden="true" />
          {t("decision.approve")}
        </Button>
        <Button type="button" variant="outline" className="min-h-[var(--control-h)] text-destructive" onClick={() => answer("rejected")}>
          <X aria-hidden="true" />
          {t("decision.reject")}
        </Button>
      </div>
    </section>
  );
}

export function ExtraPage() {
  const { t } = useTranslation("extras");
  const { date, number, moneyOf, canSee } = useFormat();
  const money = moneyOf("construction.extras.amounts");
  const can = useCanOpen();
  const { extraId } = useParams();
  const navigate = useNavigate();
  const state = useExtras();
  const construction = useConstruction();
  const extra = extraById(state, extraId);
  const { trail, list, query } = useSiteTrail("extras", extra?.number ?? "");
  if (!extra) return <NotFoundPage />;

  const site = siteById(construction, extra.siteId);
  const account = currentAccount();
  const staff = account.kind === "staff";
  const investor = account.kind === "investor";
  const prices = canSee("construction.extras.amounts");
  const net = extraNet(extra);
  const action = "min-h-[var(--control-h)]";

  return (
    <article className="max-w-4xl space-y-6">
      <div className="space-y-2">
        <div className="print:hidden">{trail ? <Crumbs items={trail} /> : <Crumbs items={[{ label: t("title"), to: list }, { label: extra.number }]} />}</div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <h1 className="font-display text-3xl font-bold">{extra.title}</h1>
          <ExtraBadge status={extra.status} />
        </div>
        <p className="text-base text-muted-foreground">
          {extra.number} · {site?.name}
        </p>
      </div>
      <Steps status={extra.status} />
      {extra.urgent && (
        <p className="mark-stroke rounded-sm py-2 pl-4 pr-2 text-base font-medium">{extra.doneOn && extra.status !== "done" && extra.status !== "invoiced" ? t("urgentDone", { date: date(extra.doneOn) }) : t("urgentNote")}</p>
      )}

      <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Fact label={t("form.requestedBy")}>{t(`requester.${extra.requestedBy}`)}</Fact>
        <Fact label={t("form.extraDays")}>{number(extra.extraDays)}</Fact>
        <Fact label={t("createdBy")}>
          {extra.createdBy}, {date(extra.createdOn)}
        </Fact>
        {extra.sentOn && <Fact label={t("sentOn")}>{date(extra.sentOn)}</Fact>}
      </dl>
      <div className="space-y-1">
        <h2 className="font-display text-xl font-bold">{t("form.reason")}</h2>
        <p className="whitespace-pre-line text-base">{extra.reason}</p>
      </div>

      <div className="space-y-1">
        <h2 className="font-display text-xl font-bold">{t("form.lines")}</h2>
        <ul className="divide-y divide-border border-y border-border">
          {extra.lines.map((l) => (
            <li key={l.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-[var(--list-row-py)]">
              <span className="min-w-0 flex-[1_1_14rem] text-base">{l.description}</span>
              <span className="text-base tabular-nums text-muted-foreground">
                {number(l.quantity)} {l.unit} × {money(l.unitPrice)}
              </span>
              <span className="min-w-24 text-right text-base font-semibold tabular-nums">{money(l.quantity * l.unitPrice)}</span>
            </li>
          ))}
        </ul>
        <dl className="ml-auto grid w-full max-w-xs grid-cols-[1fr_auto] gap-x-4 gap-y-1 pt-2 text-base tabular-nums">
          <dt>{t("totals.net")}</dt>
          <dd className="text-right">{money(net)}</dd>
          <dt>{t("totals.vat")}</dt>
          <dd className="text-right">{money(net * VAT)}</dd>
          <dt className="font-bold">{t("totals.gross")}</dt>
          <dd className="text-right font-bold">{money(net * (1 + VAT))}</dd>
        </dl>
      </div>

      {extra.decidedOn && extra.channel && (
        <div className="space-y-1 border-y border-border py-4">
          <p className="text-base font-bold">{t(extra.status === "rejected" ? "decided.rejected" : "decided.approved", { name: extra.decidedBy, date: date(extra.decidedOn), channel: t(`channel.${extra.channel}`) })}</p>
          {extra.decisionNote && <p className="text-base">{extra.decisionNote}</p>}
        </div>
      )}

      {extra.status === "sent" && (investor || (staff && prices)) && <Decision extra={extra} investor={investor} customerName={site?.customer?.name ?? ""} />}

      {/* The paper for a signature on the site: the lines for both, only on the printout. */}
      <div className="hidden grid-cols-2 gap-12 pt-12 print:grid">
        <p className="border-t border-foreground pt-1 text-sm">{t("sign.contractor")}</p>
        <p className="border-t border-foreground pt-1 text-sm">{t("sign.investor")}</p>
      </div>

      <div className="flex flex-wrap gap-3 print:hidden">
        {staff && extra.status === "draft" && (
          <>
            {prices && (
              <Button
                type="button"
                className={action}
                disabled={net <= 0}
                onClick={() => {
                  sendExtra(extra.id);
                  toast.success(t("sent", { name: site?.customer?.name ?? "" }));
                }}
              >
                <Send aria-hidden="true" />
                {t("actions.send")}
              </Button>
            )}
            <Button asChild variant="outline" className={action}>
              <Link to={`/construction/extras/${extra.id}/edit${query}`}>
                <Pencil aria-hidden="true" />
                {t("actions.edit")}
              </Link>
            </Button>
            <Button
              type="button"
              variant="outline"
              className={`${action} text-destructive`}
              onClick={() => {
                void navigate(list);
                deleteExtra(extra.id);
                toast(t("deleted"));
              }}
            >
              <Trash2 aria-hidden="true" />
              {t("actions.delete")}
            </Button>
          </>
        )}
        {staff && (extra.status === "sent" || extra.status === "rejected") && (
          <Button type="button" variant="outline" className={action} onClick={() => reopenExtra(extra.id)}>
            <Undo2 aria-hidden="true" />
            {extra.status === "sent" ? t("actions.withdraw") : t("actions.rework")}
          </Button>
        )}
        {staff && (extra.status === "approved" || (extra.urgent && !extra.doneOn && (extra.status === "draft" || extra.status === "sent"))) && (
          <Button
            type="button"
            variant={extra.status === "approved" ? "default" : "outline"}
            className={action}
            onClick={() => {
              finishExtra(extra.id);
              toast.success(t("finished"));
            }}
          >
            <Check aria-hidden="true" />
            {t("actions.finish")}
          </Button>
        )}
        {staff && extra.status === "done" && site && can("/finance/invoices") && (
          <Button
            type="button"
            className={action}
            onClick={() => {
              billExtra(extra.id, site.projectId ?? site.id, site.name, site.customer);
              toast.success(t("billed"));
            }}
          >
            {t("actions.bill")}
          </Button>
        )}
        {extra.invoiceId && (
          <Link to={`/finance/invoices/${extra.invoiceId}`} className="text-link">
            {t("actions.openInvoice")}
          </Link>
        )}
        {net > 0 && prices && (
          <Button type="button" variant="outline" className={action} onClick={() => window.print()}>
            <Printer aria-hidden="true" />
            {t("actions.print")}
          </Button>
        )}
      </div>
    </article>
  );
}
