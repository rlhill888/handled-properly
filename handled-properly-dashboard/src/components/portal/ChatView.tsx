"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { sendMessage } from "@/lib/actions/conversations";
import { useSave } from "./save/useSave";
import styles from "@/styles/admin-shared.module.css";
import chatStyles from "./ChatView.module.css";

export type ChatMessage = {
  id: string;
  body: string;
  senderName: string;
  isAdmin: boolean;
  createdAt: string;
};

export default function ChatView({
  conversationId,
  basePath,
  initialMessages,
  participantNames,
}: {
  conversationId: string;
  basePath: string;
  initialMessages: ChatMessage[];
  participantNames: Record<string, string>;
}) {
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  // Sent-but-not-yet-confirmed messages, shown at once as "Sending…". The
  // real row arrives over the realtime channel; the pending copy goes away
  // once the save succeeds (or on Dismiss, which puts the text back).
  const [pending, setPending] = useState<{ tempId: string; body: string }[]>([]);
  const [draft, setDraft] = useState("");
  const nextTempId = useRef(0);
  const save = useSave();
  const bottomRef = useRef<HTMLDivElement>(null);
  const seenIds = useRef(new Set(initialMessages.map((m) => m.id)));

  useEffect(() => {
    const supabase = createClient();

    const channel = supabase
      .channel(`conversation:${conversationId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          const row = payload.new as {
            id: string;
            body: string;
            sender_admin_id: string | null;
            sender_event_staff_id: string | null;
            created_at: string;
          };

          if (seenIds.current.has(row.id)) return;
          seenIds.current.add(row.id);

          const isAdmin = Boolean(row.sender_admin_id);
          const senderName = isAdmin
            ? "Admin"
            : participantNames[row.sender_event_staff_id ?? ""] ?? "Staff";

          setMessages((current) => [
            ...current,
            { id: row.id, body: row.body, senderName, isAdmin, createdAt: row.created_at },
          ]);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [conversationId, participantNames]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, pending.length]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    const body = draft;
    if (!body.trim()) return;
    const tempId = `pending-${nextTempId.current++}`;
    setPending((current) => [...current, { tempId, body }]);
    setDraft("");

    void save(
      async () => {
        const result = await sendMessage(conversationId, basePath, body);
        if (!result?.error) setPending((current) => current.filter((p) => p.tempId !== tempId));
        return result;
      },
      {
        key: `message:${tempId}`,
        label: "Message",
        rollback: () => {
          setPending((current) => current.filter((p) => p.tempId !== tempId));
          setDraft((current) => (current.trim() ? `${body} ${current}` : body));
        },
      }
    );
  };

  return (
    <div className={chatStyles.chat}>
      <div className={chatStyles.messageList}>
        {messages.length === 0 && pending.length === 0 && <p className={styles.emptyState}>No messages yet.</p>}
        {messages.map((message) => (
          <div key={message.id} className={chatStyles.message}>
            <div className={chatStyles.messageMeta}>
              <span className={message.isAdmin ? styles.badge : styles.badgeMuted}>
                {message.senderName}
              </span>
              <span className={chatStyles.messageTime}>
                {new Date(message.createdAt).toLocaleTimeString()}
              </span>
            </div>
            <p className={chatStyles.messageBody}>{message.body}</p>
          </div>
        ))}
        {pending.map((message) => (
          <div key={message.tempId} className={chatStyles.message}>
            <div className={chatStyles.messageMeta}>
              <span className={styles.badgeMuted}>You</span>
              <span className={chatStyles.messageTime}>Sending…</span>
            </div>
            <p className={chatStyles.messageBody}>{message.body}</p>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={handleSend} className={chatStyles.composer}>
        <input
          className={styles.input}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Type a message…"
        />
        <button type="submit" className={styles.primaryButton} disabled={!draft.trim()}>
          Send
        </button>
      </form>
    </div>
  );
}
