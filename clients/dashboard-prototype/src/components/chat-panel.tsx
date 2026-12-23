import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Send } from "lucide-react";
import { Button, cn } from "@trislabcompany/framework-ui";
import { messagesOf, send, useChat, type Author } from "@/mocks/chat";

// One conversation: the messages, newest at the bottom, and a box to write in. A person writes only in their own name
// (`me`, the one who is signed in). It is a block of a page, not a dialog.
export function ChatPanel({ channel, me, title }: { channel: string; me: Author; title: string }) {
  const { t, i18n } = useTranslation("chat");
  const state = useChat();
  const list = messagesOf(state, channel);
  const [text, setText] = useState("");
  const messages = useRef<HTMLOListElement>(null);
  const time = new Intl.DateTimeFormat(i18n.language, { weekday: "short", hour: "2-digit", minute: "2-digit" });

  // Only the list of messages scrolls to the newest: the page stays where the person is.
  useEffect(() => {
    if (messages.current) messages.current.scrollTop = messages.current.scrollHeight;
  }, [list.length]);

  return (
    <section aria-label={title} className="overflow-hidden rounded-[var(--radius)] border border-border">
      {/* A list that scrolls must be reachable by the keyboard (WCAG 2.1.1). */}
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
      <ol ref={messages} tabIndex={0} className="max-h-[28rem] min-h-40 space-y-3 overflow-y-auto p-3 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring" aria-live="polite" aria-label={t("messages", { name: title })}>
        {list.length === 0 && <li className="text-base text-muted-foreground">{t("empty")}</li>}
        {list.map((m) => {
          const mine = m.author.id === me.id;
          return (
            <li key={m.id} className={cn("flex flex-col", mine ? "items-end" : "items-start")}>
              <p className="text-xs text-muted-foreground">
                {mine ? t("you") : m.author.name}, {time.format(new Date(m.at))}
              </p>
              <p className={cn("max-w-[85%] whitespace-pre-wrap rounded-lg px-3 py-2 text-base [overflow-wrap:anywhere]", mine ? "bg-primary text-primary-foreground" : "bg-surface-4 text-foreground")}>{m.text}</p>
            </li>
          );
        })}
      </ol>
      <form
        className="flex items-end gap-2 border-t border-border p-2"
        onSubmit={(e) => {
          e.preventDefault();
          send(channel, me, text);
          setText("");
        }}
      >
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
            rows={1}
            placeholder={t("placeholder")}
            className="block min-h-[var(--control-h)] w-full resize-y rounded-md border border-input bg-background px-3 py-2.5 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          />
        </label>
        {/* On a phone the button is the sign alone, so the message has the width; its name is still "Send". */}
        <Button type="submit" className="min-h-[var(--control-h)] min-w-[var(--control-h)]" disabled={text.trim() === ""}>
          <Send aria-hidden="true" />
          <span className="max-sm:sr-only">{t("send")}</span>
        </Button>
      </form>
    </section>
  );
}
