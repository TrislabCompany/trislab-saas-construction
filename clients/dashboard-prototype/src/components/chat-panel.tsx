import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Send } from "lucide-react";
import { Button, cn } from "@trislabcompany/framework-ui";
import { NativeSelect } from "@/components/controls";
import { messagesOf, send, useChat, type Author } from "@/mocks/chat";

// One conversation: the messages, newest at the bottom, and a box to write in. The person who writes is `me`; in a channel
// with another side (the investor, the architect) the prototype can also write as that side, so both ends of the talk can be
// seen. It is a block of a page, not a dialog.
export function ChatPanel({ channel, me, others = [], title }: { channel: string; me: Author; others?: Author[]; title: string }) {
  const { t, i18n } = useTranslation("chat");
  const state = useChat();
  const list = messagesOf(state, channel);
  const [text, setText] = useState("");
  const [as, setAs] = useState(me.id);
  const end = useRef<HTMLLIElement>(null);
  const time = new Intl.DateTimeFormat(i18n.language, { weekday: "short", hour: "2-digit", minute: "2-digit" });
  const author = [me, ...others].find((a) => a.id === as) ?? me;

  useEffect(() => {
    end.current?.scrollIntoView?.({ block: "end" });
  }, [list.length]);

  return (
    <section aria-label={title} className="flex min-h-80 flex-col rounded-md border border-border bg-card">
      <ol className="max-h-[28rem] flex-1 space-y-3 overflow-y-auto p-3" aria-live="polite" aria-label={t("messages", { name: title })}>
        {list.length === 0 && <li className="text-base text-muted-foreground">{t("empty")}</li>}
        {list.map((m) => {
          const mine = m.author.id === me.id;
          return (
            <li key={m.id} className={cn("flex flex-col", mine ? "items-end" : "items-start")}>
              <p className="text-xs text-muted-foreground">
                {mine ? t("you") : m.author.name} · {time.format(new Date(m.at))}
              </p>
              <p className={cn("max-w-[85%] whitespace-pre-wrap rounded-lg px-3 py-2 text-base", mine ? "bg-primary text-primary-foreground" : "bg-surface-4 text-foreground")}>{m.text}</p>
            </li>
          );
        })}
        <li ref={end} aria-hidden="true" />
      </ol>
      <form
        className="space-y-2 border-t border-border p-3"
        onSubmit={(e) => {
          e.preventDefault();
          send(channel, author, text);
          setText("");
        }}
      >
        {others.length > 0 && (
          <label className="flex items-center gap-2 text-sm font-medium">
            {t("writeAs")}
            <NativeSelect value={as} onChange={(e) => setAs(e.target.value)} className="max-w-64">
              <option value={me.id}>{t("you")}</option>
              {others.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </NativeSelect>
          </label>
        )}
        <div className="flex gap-2">
          <label className="min-w-0 flex-1">
            <span className="sr-only">{t("write")}</span>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  e.currentTarget.form?.requestSubmit();
                }
              }}
              rows={2}
              placeholder={t("placeholder")}
              className="block min-h-[var(--control-h)] w-full resize-y rounded-md border border-input bg-background px-3 py-2 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            />
          </label>
          <Button type="submit" className="min-h-[var(--control-h)] self-end" disabled={text.trim() === ""}>
            <Send aria-hidden="true" />
            {t("send")}
          </Button>
        </div>
      </form>
    </section>
  );
}
