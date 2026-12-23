import { useId, useState } from "react";
import { Link, Navigate, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { ArrowLeft, CircleCheck, CircleX, Download, Eye, ListPlus, PencilLine, Plus, Save, Send, Trash2 } from "lucide-react";
import { Badge, Button, Input } from "@trislabcompany/framework-ui";
import { NativeSelect, Textarea } from "@/components/controls";
import { NumberInput } from "@/components/number-input";
import { StatusBadge } from "@/components/status-badge";
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field } from "@/components/list";
import { useFormat } from "@/hooks/use-format";
import {
  VAT_RATE,
  answerQuote,
  newId,
  projectOf,
  quoteExclVat,
  quoteMargin,
  quoteNet,
  quoteTotal,
  quoteVat,
  reviseQuote,
  sendQuote,
  updateQuote,
  useDb,
  type Project,
  type Quote,
  type QuoteLine,
} from "@/mocks/store";
import { NotFoundPage } from "@/pages/not-found";

const UNITS = ["m²", "m", "m³", "kos", "h", "pavšal"];

export function QuotePage() {
  const { t } = useTranslation("quote");
  const { price: money, seesPrices, number, date } = useFormat();
  const { projectId } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const project = projectOf(useDb(), projectId);
  const [adding, setAdding] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [sending, setSending] = useState(false);

  if (!project) return <NotFoundPage />;
  const wanted = Number(params.get("version"));
  const quote = project.quotes.find((q) => q.version === wanted) ?? project.quotes.at(-1);
  if (!quote) return <Navigate to={`/quotes/projects/${project.id}`} replace />;

  const draft = quote.status === "draft";
  const isLatest = quote.id === project.quotes.at(-1)?.id;
  const change = (next: (quote: Quote) => Quote) => updateQuote(project.id, quote.id, next);
  const setLine = (lineId: string, patch: Partial<QuoteLine>) =>
    change((q) => ({ ...q, lines: q.lines.map((line) => (line.id === lineId ? { ...line, ...patch } : line)) }));

  return (
    <div className="space-y-8">
      <div className="space-y-3">
        <Link
          to={`/quotes/projects/${project.id}`}
          className="inline-flex min-h-11 items-center gap-2 text-base font-medium text-primary-text hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <ArrowLeft className="size-5" aria-hidden="true" />
          {t("back")}
        </Link>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <h1 className="font-display text-4xl font-semibold tracking-tight">{t("title", { number: quote.version })}</h1>
          <Badge variant={quote.status === "accepted" ? "success" : quote.status === "sent" ? "info" : "outline"} className="text-sm">
            {t(`status.${quote.status}`)}
          </Badge>
        </div>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-base text-muted-foreground">
          {project.name} · {project.client}
          <StatusBadge status={project.status} />
        </p>
        {quote.sentOn && <p className="text-base text-muted-foreground">{t("sentOn", { date: date(quote.sentOn), to: quote.sentTo })}</p>}
      </div>

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <section aria-labelledby="lines" className="min-w-0 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h2 id="lines" className="font-display text-2xl font-semibold">
              {t("lines.title")}
            </h2>
            {draft && (
              <Button variant="outline" className="min-h-11" onClick={() => setAdding(true)}>
                <Plus aria-hidden="true" />
                {t("lines.add")}
              </Button>
            )}
          </div>
          {quote.lines.length === 0 ? (
            <p className="rounded-md border border-dashed border-border-strong px-4 py-8 text-center text-muted-foreground">{t("lines.empty")}</p>
          ) : (
            <ul className="border-t border-border">
              {quote.lines.map((line) => (
                <li key={line.id} className="space-y-2 border-b border-border px-1 py-3 lg:px-2">
                  <div className="flex items-start gap-3">
                    <span className="w-9 shrink-0 pt-0.5 font-display text-lg font-semibold tabular-nums text-muted-foreground">{line.number}</span>
                    <p className="min-w-0 flex-1 text-base leading-snug">{line.description}</p>
                    {draft && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-11 shrink-0"
                        aria-label={t("lines.remove", { number: line.number })}
                        onClick={() => {
                          change((q) => ({ ...q, lines: q.lines.filter((l) => l.id !== line.id) }));
                          toast(t("lines.removed", { number: line.number }));
                        }}
                      >
                        <Trash2 aria-hidden="true" />
                      </Button>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 pl-12">
                    {draft ? (
                      <div className="flex flex-wrap items-start gap-2">
                        <div className="w-28">
                          <NumberInput value={line.quantity} label={t("lines.quantity", { number: line.number })} onCommit={(quantity) => setLine(line.id, { quantity })} />
                        </div>
                        <span className="pt-2.5 text-base text-muted-foreground">{line.unit} ×</span>
                        {seesPrices && (
                          <div className="w-32">
                            <NumberInput value={line.unitPrice} label={t("lines.price", { number: line.number })} onCommit={(unitPrice) => setLine(line.id, { unitPrice })} />
                          </div>
                        )}
                      </div>
                    ) : (
                      <p className="text-base text-muted-foreground tabular-nums">
                        {number(line.quantity)} {line.unit} × {money(line.unitPrice)}
                      </p>
                    )}
                    <p className="font-display text-xl font-semibold tabular-nums">{money(line.quantity * line.unitPrice)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <aside className="space-y-6 lg:sticky lg:top-6">
          <section aria-labelledby="terms" className="space-y-4 rounded-md border border-border-strong bg-card p-4">
            <h2 id="terms" className="font-display text-xl font-semibold">
              {t("terms.title")}
            </h2>
            <TermsFields quote={quote} disabled={!draft} onChange={change} />
          </section>

          <section aria-labelledby="totals" className="space-y-2 rounded-md border border-border-strong bg-card p-4">
            <h2 id="totals" className="font-display text-xl font-semibold">
              {t("totals.title")}
            </h2>
            <Totals quote={quote} />
          </section>

          <div className="flex flex-wrap gap-3">
            {draft && (
              <>
                <Button size="lg" className="min-h-11 flex-1" disabled={quote.lines.length === 0} onClick={() => setSending(true)}>
                  <Send aria-hidden="true" />
                  {t("action.send")}
                </Button>
                <Button size="lg" variant="outline" className="min-h-11" onClick={() => toast.success(t("toast.saved"))}>
                  <Save aria-hidden="true" />
                  {t("action.save")}
                </Button>
              </>
            )}
            {quote.status === "sent" && isLatest && (
              <>
                <Button
                  size="lg"
                  className="min-h-11 flex-1"
                  onClick={() => {
                    answerQuote(project.id, quote.id, "accepted");
                    toast.success(t("toast.accepted", { client: project.client }));
                  }}
                >
                  <CircleCheck aria-hidden="true" />
                  {t("action.accepted")}
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  className="min-h-11"
                  onClick={() => {
                    answerQuote(project.id, quote.id, "declined");
                    toast(t("toast.declined", { client: project.client }));
                  }}
                >
                  <CircleX aria-hidden="true" />
                  {t("action.declined")}
                </Button>
              </>
            )}
            {!draft && isLatest && (
              <Button
                size="lg"
                variant="outline"
                className="min-h-11"
                onClick={() => {
                  reviseQuote(project.id, quote.id);
                  toast.success(t("toast.revised"));
                  void navigate(`/quotes/projects/${project.id}/quote`);
                }}
              >
                <PencilLine aria-hidden="true" />
                {t("action.revise")}
              </Button>
            )}
            <Button size="lg" variant="outline" className="min-h-11" onClick={() => setPreviewing(true)}>
              <Eye aria-hidden="true" />
              {t("action.preview")}
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="min-h-11"
              onClick={() => {
                download(project, quote, {
                  sheet: t("preview.sheet"),
                  exclVat: t("totals.exclVat"),
                  vat: t("totals.vat", { percent: Math.round(VAT_RATE * 100) }),
                  total: t("totals.total"),
                  money,
                });
                toast.success(t("toast.downloaded"));
              }}
            >
              <Download aria-hidden="true" />
              {t("action.download")}
            </Button>
          </div>
        </aside>
      </div>

      <AddLineDialog open={adding} onOpenChange={setAdding} quote={quote} onAdd={(line) => change((q) => ({ ...q, lines: [...q.lines, line] }))} />
      <PreviewDialog open={previewing} onOpenChange={setPreviewing} project={project} quote={quote} />
      <SendDialog
        key={quote.id}
        open={sending}
        onOpenChange={setSending}
        project={project}
        onSend={(to) => {
          sendQuote(project.id, quote.id, to);
          toast.success(t("toast.sent", { client: project.client }));
          void navigate(`/quotes/projects/${project.id}`);
        }}
      />
    </div>
  );
}

function TermsFields({ quote, disabled, onChange }: { quote: Quote; disabled: boolean; onChange: (next: (quote: Quote) => Quote) => void }) {
  const { t } = useTranslation("quote");
  const uid = useId();
  return (
    <>
      <Field id={`${uid}-margin`} label={t("terms.margin")} hint={t("terms.marginHint")}>
        <NumberInput value={quote.marginPct} label={t("terms.margin")} disabled={disabled} onCommit={(marginPct) => onChange((q) => ({ ...q, marginPct }))} className="text-left" />
      </Field>
      <Field id={`${uid}-valid`} label={t("terms.valid")}>
        <NativeSelect id={`${uid}-valid`} value={quote.validDays} disabled={disabled} onChange={(event) => onChange((q) => ({ ...q, validDays: Number(event.target.value) }))}>
          {[14, 30, 60, 90].map((days) => (
            <option key={days} value={days}>
              {t("terms.days", { count: days })}
            </option>
          ))}
        </NativeSelect>
      </Field>
      <Field id={`${uid}-note`} label={t("terms.note")} hint={t("terms.noteHint")}>
        <Textarea id={`${uid}-note`} value={quote.note} disabled={disabled} onChange={(event) => onChange((q) => ({ ...q, note: event.target.value }))} />
      </Field>
    </>
  );
}

function Totals({ quote }: { quote: Quote }) {
  const { t } = useTranslation("quote");
  const { price: money } = useFormat();
  const row = "flex items-baseline justify-between gap-4 text-base tabular-nums";
  return (
    <dl className="space-y-2">
      <div className={row}>
        <dt className="text-muted-foreground">{t("totals.lines")}</dt>
        <dd>{money(quoteNet(quote))}</dd>
      </div>
      {quote.marginPct > 0 && (
        <div className={row}>
          <dt className="text-muted-foreground">{t("totals.margin", { percent: quote.marginPct })}</dt>
          <dd>{money(quoteMargin(quote))}</dd>
        </div>
      )}
      <div className={`${row} border-t border-border pt-2 font-medium`}>
        <dt>{t("totals.exclVat")}</dt>
        <dd>{money(quoteExclVat(quote))}</dd>
      </div>
      <div className={row}>
        <dt className="text-muted-foreground">{t("totals.vat", { percent: Math.round(VAT_RATE * 100) })}</dt>
        <dd>{money(quoteVat(quote))}</dd>
      </div>
      <div className={`${row} border-t-2 border-foreground pt-2`}>
        <dt className="font-medium">{t("totals.total")}</dt>
        <dd className="font-display text-2xl font-semibold">{money(quoteTotal(quote))}</dd>
      </div>
    </dl>
  );
}

function AddLineDialog({ open, onOpenChange, quote, onAdd }: { open: boolean; onOpenChange: (open: boolean) => void; quote: Quote; onAdd: (line: QuoteLine) => void }) {
  const { t } = useTranslation("quote");
  const uid = useId();
  const [form, setForm] = useState({ description: "", unit: UNITS[0] as string, quantity: 1, unitPrice: 0 });
  const [tried, setTried] = useState(false);
  const { seesPrices } = useFormat();
  // A person who may not see prices adds the line without one; the person who prices the quote fills it in.
  const missing = form.description.trim() === "" || (seesPrices && form.unitPrice <= 0);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setTried(true);
    if (missing) return;
    const number = `${Math.floor(quote.lines.length / 2) + 1}.${(quote.lines.length % 2) + 1}`;
    onAdd({ id: newId("ql"), number, description: form.description.trim(), unit: form.unit, quantity: form.quantity, unitPrice: form.unitPrice });
    toast.success(t("lines.added", { number }));
    setForm({ description: "", unit: UNITS[0] as string, quantity: 1, unitPrice: 0 });
    setTried(false);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={submit} noValidate>
          <DialogHeader icon={ListPlus}>
            <DialogTitle>{t("lines.dialog.title")}</DialogTitle>
            <DialogDescription>{t("lines.dialog.hint")}</DialogDescription>
          </DialogHeader>
          <DialogBody>
          <Field id={`${uid}-d`} label={t("lines.dialog.description")} required>
            <Input id={`${uid}-d`} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="h-11 text-base" aria-invalid={tried && form.description.trim() === ""} autoFocus />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field id={`${uid}-q`} label={t("lines.dialog.quantity")}>
              <NumberInput value={form.quantity} label={t("lines.dialog.quantity")} min={0.01} onCommit={(quantity) => setForm((f) => ({ ...f, quantity }))} className="text-left" />
            </Field>
            <Field id={`${uid}-u`} label={t("lines.dialog.unit")}>
              <NativeSelect id={`${uid}-u`} value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })}>
                {UNITS.map((unit) => (
                  <option key={unit}>{unit}</option>
                ))}
              </NativeSelect>
            </Field>
          </div>
          {seesPrices && (
            <Field id={`${uid}-p`} label={t("lines.dialog.price")} required>
              <NumberInput value={form.unitPrice} label={t("lines.dialog.price")} min={0} onCommit={(unitPrice) => setForm((f) => ({ ...f, unitPrice }))} className="text-left" />
              {tried && form.unitPrice <= 0 && <p className="text-sm font-medium text-destructive">{t("lines.dialog.priceRequired")}</p>}
            </Field>
          )}
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="outline" className="min-h-11" onClick={() => onOpenChange(false)}>
              {t("action.cancel")}
            </Button>
            <Button type="submit" className="min-h-11">
              {t("lines.dialog.add")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function PreviewDialog({ open, onOpenChange, project, quote }: { open: boolean; onOpenChange: (open: boolean) => void; project: Project; quote: Quote }) {
  const { t } = useTranslation("quote");
  const { price: money, number } = useFormat();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader icon={Eye}>
          <DialogTitle>{t("preview.title")}</DialogTitle>
          <DialogDescription>{t("preview.hint")}</DialogDescription>
        </DialogHeader>
        <DialogBody>
        <div className="space-y-4 rounded-sm border border-border-strong bg-card p-5 text-sm">
          <div className="flex flex-wrap justify-between gap-2 border-b border-border pb-3">
            <div>
              <p className="font-display text-xl font-semibold">
                {t("preview.sheet")} {quote.version}
              </p>
              <p className="text-muted-foreground">{project.name}</p>
            </div>
            <p className="text-right text-muted-foreground">
              {project.client}
              <br />
              {project.address}
            </p>
          </div>
          <table className="w-full text-left">
            <caption className="sr-only">{t("lines.title")}</caption>
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                <th scope="col" className="py-1 pr-2 font-medium">
                  {t("preview.col.description")}
                </th>
                <th scope="col" className="py-1 pr-2 text-right font-medium">
                  {t("preview.col.quantity")}
                </th>
                <th scope="col" className="py-1 text-right font-medium">
                  {t("preview.col.amount")}
                </th>
              </tr>
            </thead>
            <tbody className="zebra">
              {quote.lines.map((line) => (
                <tr key={line.id} className="border-b border-border/60 align-top">
                  <td className="py-1.5 pr-2">
                    {line.number} {line.description}
                  </td>
                  <td className="whitespace-nowrap py-1.5 pr-2 text-right tabular-nums">
                    {number(line.quantity)} {line.unit}
                  </td>
                  <td className="whitespace-nowrap py-1.5 text-right tabular-nums">{money(line.quantity * line.unitPrice * (1 + quote.marginPct / 100))}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="ml-auto w-full max-w-xs">
            <Totals quote={quote} />
          </div>
          <p className="text-muted-foreground">{t("preview.valid", { count: quote.validDays })}</p>
          {quote.note && <p className="whitespace-pre-line">{quote.note}</p>}
        </div>
        </DialogBody>
        <DialogFooter>
          <Button className="min-h-11" onClick={() => onOpenChange(false)}>
            {t("action.close")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function SendDialog({ open, onOpenChange, project, onSend }: { open: boolean; onOpenChange: (open: boolean) => void; project: Project; onSend: (to: string) => void }) {
  const { t } = useTranslation("quote");
  const uid = useId();
  const [to, setTo] = useState(project.clientEmail);
  const [message, setMessage] = useState("");
  const [tried, setTried] = useState(false);
  const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to.trim());

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            setTried(true);
            if (valid) onSend(to.trim());
          }}
        >
          <DialogHeader icon={Send}>
            <DialogTitle>{t("send.title", { client: project.client })}</DialogTitle>
            <DialogDescription>{t("send.hint")}</DialogDescription>
          </DialogHeader>
          <DialogBody>
          <Field id={`${uid}-to`} label={t("send.to")} required>
            <Input id={`${uid}-to`} type="email" value={to} onChange={(e) => setTo(e.target.value)} className="h-11 text-base" aria-invalid={tried && !valid} autoFocus />
            {tried && !valid && <p className="text-sm font-medium text-destructive">{t("send.invalid")}</p>}
          </Field>
          <Field id={`${uid}-m`} label={t("send.message")} hint={t("send.messageHint")}>
            <Textarea id={`${uid}-m`} value={message} onChange={(e) => setMessage(e.target.value)} />
          </Field>
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="outline" className="min-h-11" onClick={() => onOpenChange(false)}>
              {t("action.cancel")}
            </Button>
            <Button type="submit" className="min-h-11">
              <Send aria-hidden="true" />
              {t("send.confirm")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const escapeHtml = (text: string) => text.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] ?? c);

// The quote as a file the person can keep: a plain page, which any browser opens and prints. The real product makes a PDF.
function download(
  project: Project,
  quote: Quote,
  words: { sheet: string; exclVat: string; vat: string; total: string; money: (value: number) => string },
) {
  const { money } = words;
  const rows = quote.lines
    .map((l) => `<tr><td>${l.number} ${escapeHtml(l.description)}</td><td>${l.quantity} ${escapeHtml(l.unit)}</td><td>${escapeHtml(money(l.quantity * l.unitPrice * (1 + quote.marginPct / 100)))}</td></tr>`)
    .join("");
  const html = `<!doctype html><meta charset="utf-8"><title>${escapeHtml(project.name)}</title><h1>${escapeHtml(words.sheet)} ${quote.version}</h1><p>${escapeHtml(project.name)}<br>${escapeHtml(project.client)}</p><table border="1" cellpadding="6" cellspacing="0">${rows}</table><p>${escapeHtml(words.exclVat)}: ${escapeHtml(money(quoteExclVat(quote)))}<br>${escapeHtml(words.vat)}: ${escapeHtml(money(quoteVat(quote)))}<br><b>${escapeHtml(words.total)}: ${escapeHtml(money(quoteTotal(quote)))}</b></p>`;
  const url = URL.createObjectURL(new Blob([html], { type: "text/html" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `${project.id}-v${quote.version}.html`;
  link.click();
  URL.revokeObjectURL(url);
}
