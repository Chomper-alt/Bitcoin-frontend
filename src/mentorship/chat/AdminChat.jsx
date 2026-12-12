// src/mentorship/chat/AdminChat.jsx
// Moderators (admins): chat messages flagged for possible contact, payments, wallet addresses,
// outside links, account access or trading for someone outside MetaTrader X. Open a chat to
// read it in full (each opening is logged), clear a flag or record the action taken, and post
// in the chat as a MetaTrader X moderator.
import React, { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Send, ShieldCheck } from "lucide-react";
import api from "../../utils/axiosInstance";
import AppLoader from "../../components/AppLoader";
import { errText } from "../format";
import "../mentorship.css";
import "./chat.css";

const TABS = [["open", "To review"], ["reviewed", "Reviewed"], ["all", "All flagged"]];
const when = (d) => new Date(d).toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

function useLoad(url) {
  const [state, setState] = useState({ loading: true, error: "", data: null });
  const load = useCallback(async () => {
    try {
      const res = await api.get(url);
      setState({ loading: false, error: "", data: res.data });
    } catch (err) {
      setState({ loading: false, error: errText(err, "We couldn't load this. Please try again."), data: null });
    }
  }, [url]);
  useEffect(() => {
    load();
  }, [load]);
  return { ...state, reload: load };
}

export function AdminChatFlags() {
  const [status, setStatus] = useState("open");
  const { loading, error, data } = useLoad(`/api/mentorship/admin/chat?status=${status}`);
  return (
    <div className="mt-page mt-admin">
      <header className="mt-head">
        <span className="mx-eyebrow">Mentorship</span>
        <h2>Chat moderation</h2>
        <p>
          Messages between mentors and students that may move contact, payments or trading outside MetaTrader X. They were
          delivered; only the sender was told a moderator would review them. Open the chat to read it in context. Every
          opening is recorded in the mentorship log.
        </p>
      </header>
      <div className="mt-tabs" role="tablist">
        {TABS.map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={status === id} className={status === id ? "on" : ""} onClick={() => setStatus(id)}>{label}</button>
        ))}
      </div>
      {error && <p className="mt-error" role="alert">{error}</p>}
      {loading && <AppLoader label="Loading..." compact />}
      {data && (data.messages.length ? (
        <div className="mt-table-wrap">
          <table className="mt-table mt-queue">
            <thead><tr><th>From</th><th>Message</th><th>Why</th><th>Sent</th><th /></tr></thead>
            <tbody>
              {data.messages.map((m) => (
                <tr key={m.id}>
                  <td data-label="From">{m.sender}<div className="mt-muted">{m.role === "mentor" ? "Mentor" : "Student"} · {m.program}</div></td>
                  <td data-label="Message" className="mca-text">{m.text}</td>
                  <td data-label="Why">
                    {m.flags.map((f) => <div key={f} className="mca-flag">{f}</div>)}
                    {m.review !== "open" && <div className="mt-muted">{m.review === "cleared" ? "Cleared" : "Action taken"}{m.note ? `: ${m.note}` : ""}</div>}
                  </td>
                  <td data-label="Sent">{when(m.at)}</td>
                  <td data-label=""><Link to={`/admin/chat/${m.chat}`} className="mx-btn mx-btn-secondary mt-btn-sm">Open chat</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="mt-muted">{status === "open" ? "Nothing to review. Flagged messages appear here." : "None yet."}</p>
      ))}
    </div>
  );
}

function Review({ m, onDone }) {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submit = async (status) => {
    setBusy(true);
    setError("");
    try {
      await api.post(`/api/mentorship/admin/chat-messages/${m.id}/review`, { status, note });
      onDone();
    } catch (err) {
      setError(errText(err, "Couldn't save the review."));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="mca-review">
      <label>
        <span className="sr-only">Note</span>
        <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} placeholder="What you did (needed for action taken)" />
      </label>
      <button type="button" className="mx-btn mx-btn-secondary mt-btn-sm" onClick={() => submit("cleared")} disabled={busy}>Clear</button>
      <button type="button" className="mx-btn mx-btn-primary mt-btn-sm" onClick={() => submit("actioned")} disabled={busy || !note.trim()}>Action taken</button>
      {error && <p className="mt-error" role="alert">{error}</p>}
    </div>
  );
}

export function AdminChatView() {
  const { id } = useParams();
  const { loading, error, data, reload } = useLoad(`/api/mentorship/admin/chat/${id}`);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [postError, setPostError] = useState("");
  const back = <Link to="/admin/chat" className="mt-back"><ArrowLeft size={16} aria-hidden="true" /> Chat moderation</Link>;
  if (loading) return <AppLoader label="Opening chat..." compact />;
  if (error) return <div className="mt-page mt-admin">{back}<p className="mt-error" role="alert">{error}</p></div>;

  const post = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    setBusy(true);
    setPostError("");
    try {
      await api.post(`/api/mentorship/admin/chat/${id}`, { text });
      setText("");
      reload();
    } catch (err) {
      setPostError(errText(err, "Couldn't post the message."));
    } finally {
      setBusy(false);
    }
  };

  const { chat, messages } = data;
  return (
    <div className="mt-page mt-admin">
      {back}
      <header className="mt-head">
        <span className="mx-eyebrow">{chat.program} chat</span>
        <h2>{chat.mentor} (mentor) and {chat.student} (student)</h2>
        <p>Program status: {chat.status || "unknown"}. Opening this chat was recorded in the mentorship log.</p>
      </header>
      <section className="mt-card mca-thread">
        {messages.length ? messages.map((m) => (
          <div key={m.id} className={`mca-msg ${m.role} ${m.flags ? "flagged" : ""}`}>
            <div className="mca-meta">
              <strong>{m.sender}</strong>
              <span className="mt-muted">{m.role === "moderator" ? "" : m.role === "mentor" ? "Mentor · " : "Student · "}{when(m.at)}</span>
            </div>
            <p>{m.text}</p>
            {m.flags && (
              <div className="mca-flags">
                {m.flags.map((f) => <span key={f} className="mca-flag">{f}</span>)}
                {m.review === "open" ? <Review m={m} onDone={reload} /> : <span className="mt-muted">{m.review === "cleared" ? "Cleared" : "Action taken"}{m.note ? `: ${m.note}` : ""}</span>}
              </div>
            )}
          </div>
        )) : <p className="mt-muted">No messages yet.</p>}
      </section>
      <form className="mt-card mca-post" onSubmit={post}>
        <h3><ShieldCheck size={18} aria-hidden="true" /> Post as a MetaTrader X moderator</h3>
        <p className="mt-muted">Both the mentor and the student see this in their chat. Posts are logged.</p>
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} maxLength={2000} placeholder="For example: a reminder that all contact and payments stay on MetaTrader X." />
        {postError && <p className="mt-error" role="alert">{postError}</p>}
        <button type="submit" className="mx-btn mx-btn-primary" disabled={busy || !text.trim()}><Send size={16} aria-hidden="true" /> Post</button>
      </form>
    </div>
  );
}
