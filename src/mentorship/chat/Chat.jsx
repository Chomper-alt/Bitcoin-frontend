// src/mentorship/chat/Chat.jsx
// Messages between a mentor and their student, in the mentorship panel. One chat per program.
// New messages arrive by checking every few seconds while the chat is open. Each person picks
// their chat language; messages in another language get a free on-device Translate button
// where the device has one (see translate.js).
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, NavLink, useOutletContext, useParams } from "react-router-dom";
import { ArrowLeft, Crown, Languages, Lock, MessageSquare, Send, ShieldCheck } from "lucide-react";
import api from "../../utils/axiosInstance";
import AppLoader from "../../components/AppLoader";
import { errText } from "../format";
import { fetchSummary } from "../summary";
import { canTranslate, deviceLanguage, translateText } from "./translate";
import "./chat.css";

const MAX = 2000;
const POLL_CHAT = 4000;
const POLL_LIST = 15000;

const initials = (name = "") => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "?";
const timeOf = (d) => new Date(d).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
const dayOf = (d) => {
  const x = new Date(d);
  const today = new Date();
  const y = new Date(Date.now() - 86400000);
  if (x.toDateString() === today.toDateString()) return "Today";
  if (x.toDateString() === y.toDateString()) return "Yesterday";
  return x.toLocaleDateString([], { weekday: "long", day: "numeric", month: "long", year: x.getFullYear() === today.getFullYear() ? undefined : "numeric" });
};
const listTime = (d) => {
  if (!d) return "";
  const x = new Date(d);
  return x.toDateString() === new Date().toDateString() ? timeOf(x) : x.toLocaleDateString([], { day: "numeric", month: "short" });
};

/** Runs `fn` every `ms` while the page is visible. */
function usePoll(fn, ms, active = true) {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => {
    if (!active) return undefined;
    const tick = () => document.visibilityState === "visible" && ref.current();
    const t = setInterval(tick, ms);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [ms, active]);
}

function Avatar({ name, photo, moderator }) {
  if (moderator) return <span className="mc-avatar mod" aria-hidden="true"><ShieldCheck size={18} /></span>;
  return photo ? <img className="mc-avatar" src={photo} alt="" /> : <span className="mc-avatar" aria-hidden="true">{initials(name)}</span>;
}

export function SafetyNote({ compact = false }) {
  return (
    <div className={`mc-safety ${compact ? "compact" : ""}`} role="note">
      <ShieldCheck size={16} aria-hidden="true" />
      <p>
        Keep all contact and payments on MetaTrader X. Never share phone numbers or other apps, send money or crypto, or
        share logins. Messages like that are reviewed by a MetaTrader X moderator.
      </p>
    </div>
  );
}

// ---------- One conversation ----------
function Conversation({ id, myLang, languages, onActivity }) {
  const [chat, setChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [error, setError] = useState("");
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const [translated, setTranslated] = useState({});
  const listRef = useRef(null);
  const nearBottom = useRef(true);
  const translator = useMemo(() => canTranslate(), []);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get(`/api/mentorship/chat/${id}`);
      setChat(data.chat);
      setMessages(data.messages);
      setError("");
      nearBottom.current = true;
    } catch (err) {
      setError(errText(err, "Couldn't open this chat."));
    }
  }, [id]);

  useEffect(() => {
    setChat(null);
    setMessages([]);
    setTranslated({});
    setText("");
    load();
  }, [load]);

  const last = messages.at(-1)?.at;
  usePoll(async () => {
    try {
      // A second of overlap so nothing sent in the same instant is missed; duplicates are dropped.
      const after = last ? new Date(new Date(last).getTime() - 1000).toISOString() : "";
      const { data } = await api.get(`/api/mentorship/chat/${id}${after ? `?after=${encodeURIComponent(after)}` : ""}`);
      setChat(data.chat);
      if (data.messages.length) {
        setMessages((old) => {
          const seen = new Set(old.map((m) => String(m.id)));
          const fresh = data.messages.filter((m) => !seen.has(String(m.id)));
          return fresh.length ? [...old, ...fresh] : old;
        });
        onActivity?.();
      }
    } catch {
      /* try again on the next tick */
    }
  }, POLL_CHAT, Boolean(chat));

  // Keep the newest message in view, unless the reader has scrolled up.
  useEffect(() => {
    const el = listRef.current;
    if (el && nearBottom.current) el.scrollTop = el.scrollHeight;
  }, [messages, translated]);
  const onScroll = () => {
    const el = listRef.current;
    nearBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  };

  const send = async (e) => {
    e?.preventDefault();
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    setSendError("");
    try {
      const { data } = await api.post(`/api/mentorship/chat/${id}`, { text: body, lang: myLang });
      setMessages((old) => [...old, data.message]);
      setText("");
      nearBottom.current = true;
      onActivity?.();
    } catch (err) {
      setSendError(errText(err, "Your message wasn't sent. Try again."));
    } finally {
      setSending(false);
    }
  };

  const onKey = (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) send(e);
  };

  const translate = async (m) => {
    const cur = translated[m.id];
    if (cur?.text) {
      setTranslated((t) => ({ ...t, [m.id]: { ...cur, shown: !cur.shown } }));
      return;
    }
    setTranslated((t) => ({ ...t, [m.id]: { loading: true } }));
    try {
      const out = await translateText(m.text, m.lang, myLang);
      setTranslated((t) => ({ ...t, [m.id]: { text: out, shown: true } }));
    } catch (err) {
      setTranslated((t) => ({ ...t, [m.id]: { error: err?.message || "Couldn't translate this message." } }));
    }
  };

  if (error) {
    return (
      <div className="mc-empty">
        <p className="mt-error" role="alert">{error}</p>
        <button type="button" className="mx-btn mx-btn-secondary" onClick={load}>Try again</button>
      </div>
    );
  }
  if (!chat) return <AppLoader label="Opening chat..." compact />;

  let lastDay = "";
  return (
    <>
      <header className="mc-head">
        <Link to="/mentorship/messages" className="mc-back" aria-label="All chats"><ArrowLeft size={20} aria-hidden="true" /></Link>
        <Avatar name={chat.other?.name} photo={chat.other?.photo} />
        <div className="mc-head-text">
          <strong>{chat.other?.name}</strong>
          <span>
            {chat.other?.role} · {chat.kind === "hpdm" ? <span className="mc-hpdm"><Crown size={12} aria-hidden="true" /> HPDM</span> : chat.program}
          </span>
        </div>
        {!chat.canWrite && <span className="mc-closed"><Lock size={13} aria-hidden="true" /> Closed</span>}
      </header>

      <div className="mc-messages" ref={listRef} onScroll={onScroll} aria-live="polite">
        <SafetyNote compact />
        {!messages.length && (
          <p className="mc-start">
            {chat.kind === "family" ? "This is the start of your family group chat. Everyone in the family and your mentor can read it." : `This is the start of your chat with ${chat.other?.name}.`} {chat.me === "student" ? "Ask about your plan, your classes or anything you're studying." : "Say hello and agree how you'll work together."}
          </p>
        )}
        {messages.map((m) => {
          const day = dayOf(m.at);
          const divider = day !== lastDay;
          lastDay = day;
          const tr = translated[m.id];
          const foreign = !m.mine && m.role !== "moderator" && m.lang && m.lang !== myLang;
          return (
            <React.Fragment key={m.id}>
              {divider && <div className="mc-day"><span>{day}</span></div>}
              {m.role === "moderator" ? (
                <div className="mc-mod">
                  <Avatar moderator />
                  <div>
                    <strong>MetaTrader X moderator</strong>
                    <p>{m.text}</p>
                    <time dateTime={m.at}>{timeOf(m.at)}</time>
                  </div>
                </div>
              ) : (
                <div className={`mc-msg ${m.mine ? "mine" : ""}`}>
                  <div className="mc-bubble">
                    {chat.kind === "family" && !m.mine && <strong className="mc-sender">{m.sender}</strong>}
                    <p lang={m.lang || undefined}>{tr?.shown ? tr.text : m.text}</p>
                    <time dateTime={m.at}>{timeOf(m.at)}</time>
                  </div>
                  {foreign && translator && (
                    <button type="button" className="mc-translate" onClick={() => translate(m)} disabled={tr?.loading}>
                      <Languages size={13} aria-hidden="true" />
                      {tr?.loading ? "Translating..." : tr?.shown ? "Show original" : `Translate from ${languages[m.lang] || m.lang}`}
                    </button>
                  )}
                  {tr?.error && <span className="mc-note err">{tr.error}</span>}
                  {m.flags && (
                    <span className="mc-note">
                      <ShieldCheck size={13} aria-hidden="true" /> A moderator will review this message ({m.flags.join("; ").toLowerCase()}).
                    </span>
                  )}
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>

      {chat.canWrite ? (
        <form className="mc-compose" onSubmit={send}>
          {sendError && <p className="mt-error" role="alert">{sendError}</p>}
          <div className="mc-compose-row">
            <label className="sr-only" htmlFor="mc-text">Message</label>
            <textarea
              id="mc-text"
              rows={1}
              value={text}
              maxLength={MAX}
              placeholder={chat.kind === "family" ? "Message your family group" : `Message ${chat.other?.name || ""}`}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={onKey}
            />
            <button type="submit" className="mc-send" disabled={!text.trim() || sending} aria-label="Send">
              <Send size={18} aria-hidden="true" />
            </button>
          </div>
          {text.length > MAX - 200 && <span className="mc-count">{MAX - text.length} characters left</span>}
        </form>
      ) : (
        <p className="mc-closed-note">
          <Lock size={14} aria-hidden="true" />{" "}
          {chat.kind === "family" && ["planning", "proposed", "awaiting-payment", "active"].includes(chat.status)
            ? "Family members can write here while the host's mentorship and family plan are paid. You can still read it."
            : "This chat closed when the program ended. You can still read it."}
        </p>
      )}
    </>
  );
}

// ---------- Page ----------
export default function MentorshipChat() {
  const { id } = useParams();
  const isMentor = Boolean(useOutletContext()?.summary?.isMentor);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [savingLang, setSavingLang] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await api.get("/api/mentorship/chat");
      setData(res.data);
      setError("");
    } catch (err) {
      setError(errText(err, "Couldn't load your chats."));
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);
  usePoll(load, POLL_LIST, Boolean(data));

  // Opening a chat marks it read: refresh the list and the menu badge.
  const refresh = useCallback(() => {
    load();
    fetchSummary().catch(() => {});
  }, [load]);
  useEffect(() => {
    if (id) {
      const t = setTimeout(refresh, 800);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [id, refresh]);

  if (error && !data) {
    return (
      <div className="mt-page">
        <p className="mt-error" role="alert">{error}</p>
        <button type="button" className="mx-btn mx-btn-secondary" onClick={load}>Try again</button>
      </div>
    );
  }
  if (!data) return <AppLoader label="Loading messages..." compact />;

  const myLang = data.language || deviceLanguage(data.languages);
  const setLang = async (language) => {
    setSavingLang(true);
    try {
      const res = await api.put("/api/mentorship/chat/language", { language });
      setData((d) => ({ ...d, language: res.data.language }));
    } catch {
      /* keep the old choice */
    } finally {
      setSavingLang(false);
    }
  };

  return (
    <div className={`mc ${id ? "has-open" : ""}`}>
      <aside className="mc-list" aria-label="Your chats">
        <div className="mc-list-head">
          <h2>Messages</h2>
          <label className="mc-lang">
            <Languages size={15} aria-hidden="true" />
            <span className="sr-only">My chat language</span>
            <select value={myLang} onChange={(e) => setLang(e.target.value)} disabled={savingLang} title="The language you write in. Messages in other languages can be translated into it.">
              {Object.entries(data.languages).map(([code, name]) => (
                <option key={code} value={code}>{name}</option>
              ))}
            </select>
          </label>
        </div>
        {data.chats.length ? (
          <nav className="mc-items">
            {data.chats.map((c) => (
              <NavLink key={c.id} to={`/mentorship/messages/${c.id}`} className={({ isActive }) => `mc-item ${isActive ? "active" : ""}`}>
                <Avatar name={c.other?.name} photo={c.other?.photo} />
                <span className="mc-item-text">
                  <span className="mc-item-top">
                    <strong>{c.other?.name}</strong>
                    <time>{listTime(c.lastMessageAt)}</time>
                  </span>
                  <span className="mc-item-sub">
                    {c.kind === "hpdm" && <Crown size={12} aria-hidden="true" className="mc-hpdm-icon" />}
                    <span className="mc-item-last">{c.lastMessage || `${c.other?.role} · ${c.program}`}</span>
                    {c.unread > 0 && <span className="mc-unread" aria-label={`${c.unread} unread`}>{c.unread}</span>}
                    {!c.canWrite && <Lock size={12} aria-label="Closed" />}
                  </span>
                </span>
              </NavLink>
            ))}
          </nav>
        ) : (
          <div className="mc-none">
            <MessageSquare size={28} aria-hidden="true" />
            <p>
              {isMentor
                ? "No chats yet. A chat opens with each student once you accept their request, or once they accept an HPDM offer with you as their mentor."
                : "No chats yet. A chat with your mentor opens once they accept your request, or once you accept your HPDM offer."}
            </p>
          </div>
        )}
      </aside>

      <section className="mc-thread" aria-label="Conversation">
        {id ? (
          <Conversation id={id} myLang={myLang} languages={data.languages} onActivity={refresh} />
        ) : (
          <div className="mc-empty">
            <span className="mc-empty-icon"><MessageSquare size={28} aria-hidden="true" /></span>
            <h3>Your mentorship messages</h3>
            <p>Choose a chat to read and reply. Every message stays on MetaTrader X.</p>
            <SafetyNote />
          </div>
        )}
      </section>
    </div>
  );
}
