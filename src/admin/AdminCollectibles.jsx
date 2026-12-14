// src/admin/AdminCollectibles.jsx
// Owners: the catalogue's NFT section. Create digital collectibles (artwork, rarity, price or
// gift-only, edition size), put them live or retire them, gift copies to members, see who owns
// each copy and revoke a copy. Also lists paid collectibles that sold out before the payment
// confirmed, which need refunding from the owners' wallet.
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AlertTriangle, ArrowLeft, Gem, Gift, ImagePlus, Plus } from "lucide-react";
import api from "../utils/axiosInstance";
import AppLoader from "../components/AppLoader";
import { Artwork, RarityBadge } from "../shop/Catalogue";
import { RARITY, editionText } from "../shop/nft";
import "../shop/shop.css";
import "./AdminCollectibles.css";

const errText = (err, fallback) => err?.response?.data?.message || fallback;
const when = (d) => (d ? new Date(d).toLocaleString([], { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "");
const STATUS = { draft: "Draft", live: "In the catalogue", retired: "Retired" };
const EMPTY = { name: "", description: "", rarity: "common", forSale: true, priceUsd: "", limited: true, editionSize: "100" };

function CollectibleForm({ initial, onSaved, submitLabel }) {
  const [form, setForm] = useState(() =>
    initial
      ? { name: initial.name, description: initial.description, rarity: initial.rarity, forSale: initial.forSale, priceUsd: initial.priceUsd || "", limited: initial.editionSize != null, editionSize: initial.editionSize ?? "" }
      : EMPTY
  );
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : initial?.image || null), [file, initial]);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const fd = new FormData();
    fd.append("name", form.name);
    fd.append("description", form.description);
    fd.append("rarity", form.rarity);
    fd.append("forSale", String(form.forSale));
    fd.append("priceUsd", form.forSale ? String(form.priceUsd || 0) : "0");
    fd.append("editionSize", form.limited ? String(form.editionSize) : "unlimited");
    if (file) fd.append("image", file);
    try {
      const res = initial ? await api.put(`/api/catalogue/admin/collectibles/${initial.id}`, fd) : await api.post("/api/catalogue/admin/collectibles", fd);
      setFile(null);
      onSaved(res.data.collectible);
    } catch (err) {
      setError(errText(err, "Couldn't save the collectible."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="acl-form" onSubmit={submit}>
      <label className="acl-art">
        {preview ? <Artwork src={preview} name="Artwork preview" /> : <span className="acl-art-empty"><ImagePlus size={28} aria-hidden="true" /> Add artwork</span>}
        <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={(e) => setFile(e.target.files?.[0] || null)} />
        <small>JPG, PNG, WebP or GIF, up to 2 MB. Square images look best.</small>
      </label>
      <div className="acl-fields">
        <label>Name<input value={form.name} onChange={set("name")} maxLength={80} required /></label>
        <label>Description<textarea value={form.description} onChange={set("description")} maxLength={1500} rows={4} /></label>
        <label>
          Rarity
          <select value={form.rarity} onChange={set("rarity")}>
            {Object.entries(RARITY).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
        </label>
        <label className="acl-check"><input type="checkbox" checked={form.forSale} onChange={set("forSale")} /> For sale in the catalogue (untick for gift only)</label>
        {form.forSale && (
          <label>Price (USD, paid in Bitcoin)<input type="number" min="1" step="0.01" value={form.priceUsd} onChange={set("priceUsd")} required /></label>
        )}
        <label className="acl-check"><input type="checkbox" checked={form.limited} onChange={set("limited")} /> Limited edition</label>
        {form.limited && (
          <label>
            Copies in the edition
            <input type="number" min={initial?.minted || 1} max="100000" step="1" value={form.editionSize} onChange={set("editionSize")} required />
            {initial?.minted > 0 && <small>{initial.minted} already given out; the edition can't be smaller than that.</small>}
          </label>
        )}
        {error && <p className="sh-error" role="alert">{error}</p>}
        <button type="submit" className="mx-btn mx-btn-primary" disabled={busy}>{busy ? "Saving…" : submitLabel}</button>
      </div>
    </form>
  );
}

function GiftForm({ collectible, onDone }) {
  const [member, setMember] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState({ ok: "", err: "" });
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setMsg({ ok: "", err: "" });
    try {
      const res = await api.post(`/api/catalogue/admin/collectibles/${collectible.id}/gift`, { member, note });
      setMsg({ ok: `Gifted copy #${res.data.copy.serial} to ${res.data.copy.owner}.`, err: "" });
      setMember("");
      setNote("");
      onDone();
    } catch (err) {
      setMsg({ ok: "", err: errText(err, "Couldn't gift it.") });
    } finally {
      setBusy(false);
    }
  };
  return (
    <form className="acl-gift" onSubmit={submit}>
      <h4><Gift size={16} aria-hidden="true" /> Gift a copy</h4>
      <div className="acl-gift-row">
        <input placeholder="Member's username or email" value={member} onChange={(e) => setMember(e.target.value)} required />
        <input placeholder="Message to the member (optional)" value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} />
        <button type="submit" className="mx-btn mx-btn-primary" disabled={busy || collectible.soldOut}>{busy ? "Gifting…" : "Gift"}</button>
      </div>
      {collectible.soldOut && <p className="sh-muted">Every copy is given out. Make the edition bigger to gift more.</p>}
      {msg.ok && <p className="acl-ok">{msg.ok}</p>}
      {msg.err && <p className="sh-error" role="alert">{msg.err}</p>}
    </form>
  );
}

function Copies({ id, version, onChange }) {
  const [copies, setCopies] = useState(null);
  const load = useCallback(() => {
    api.get(`/api/catalogue/admin/collectibles/${id}/copies`).then((r) => setCopies(r.data.copies)).catch(() => setCopies([]));
  }, [id]);
  useEffect(load, [load, version]);
  const revoke = async (copy) => {
    const reason = window.prompt(`Remove copy #${copy.serial} from ${copy.owner}? Write the reason (kept in its history):`);
    if (!reason) return;
    try {
      await api.post(`/api/catalogue/admin/copies/${copy.id}/revoke`, { reason });
      load();
      onChange();
    } catch (err) {
      window.alert(errText(err, "Couldn't remove it."));
    }
  };
  if (!copies) return <AppLoader label="Loading copies..." compact />;
  if (!copies.length) return <p className="sh-muted">No copies given out yet.</p>;
  return (
    <div className="mt-table-wrap">
      <table className="acl-table">
        <thead><tr><th>#</th><th>Owner</th><th>How</th><th>When</th><th>ID</th><th /></tr></thead>
        <tbody>
          {copies.map((c) => (
            <tr key={c.id} className={c.status === "revoked" ? "revoked" : ""}>
              <td>#{c.serial}</td>
              <td>{c.owner}<div className="sh-muted">{c.email}</div></td>
              <td>{c.how === "gift" ? `Gift from ${c.giftedBy || "the owners"}` : "Bought"}{c.note && <div className="sh-muted">“{c.note}”</div>}</td>
              <td>{when(c.at)}</td>
              <td><code className="nft-uid">{c.uid}</code></td>
              <td>{c.status === "owned" ? <button type="button" className="sh-link" onClick={() => revoke(c)}>Remove</button> : <span className="sh-muted">Removed</span>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Detail({ id, list, reload }) {
  const c = list.find((x) => String(x.id) === String(id));
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  if (!c) return <p className="sh-error">Collectible not found.</p>;
  const status = async (s) => {
    setBusy(s);
    setError("");
    try {
      await api.post(`/api/catalogue/admin/collectibles/${c.id}/status`, { status: s });
      reload();
    } catch (err) {
      setError(errText(err, "Couldn't change it."));
    } finally {
      setBusy("");
    }
  };
  const changed = () => {
    setVersion((v) => v + 1);
    reload();
  };
  return (
    <div className="acl-detail">
      <Link to="/admin/collectibles" className="mt-back"><ArrowLeft size={16} aria-hidden="true" /> Collectibles</Link>
      <header className="acl-head">
        <div>
          <RarityBadge rarity={c.rarity} />
          <h2>{c.name}</h2>
          <p className="sh-muted">{STATUS[c.status]} · {editionText(c)} · {c.minted} given out</p>
        </div>
        <div className="acl-status">
          {c.status !== "live" && <button type="button" className="mx-btn mx-btn-primary" onClick={() => status("live")} disabled={Boolean(busy)}>{c.status === "retired" ? "Bring back" : "Put in the catalogue"}</button>}
          {c.status === "live" && <button type="button" className="mx-btn mx-btn-secondary" onClick={() => status("retired")} disabled={Boolean(busy)}>Retire</button>}
          {c.status === "live" && c.minted === 0 && <button type="button" className="mx-btn mx-btn-secondary" onClick={() => status("draft")} disabled={Boolean(busy)}>Back to draft</button>}
        </div>
      </header>
      {error && <p className="sh-error" role="alert">{error}</p>}
      <section className="acl-card">
        <h3>Details</h3>
        <CollectibleForm key={`${c.id}-${c.updatedAt}`} initial={c} onSaved={changed} submitLabel="Save changes" />
      </section>
      <section className="acl-card">
        <GiftForm collectible={c} onDone={changed} />
      </section>
      <section className="acl-card">
        <h3>Copies and owners</h3>
        <Copies id={c.id} version={version} onChange={reload} />
      </section>
    </div>
  );
}

export default function AdminCollectibles() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await api.get("/api/catalogue/admin/collectibles");
      setData(res.data);
      setError("");
    } catch (err) {
      setError(errText(err, "Couldn't load collectibles."));
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const resolve = async (issue) => {
    if (!window.confirm(`Mark the ${issue.name} refund for ${issue.member} as done?`)) return;
    await api.post(`/api/catalogue/admin/issues/${issue.invoice}/resolve`, { item: issue.item }).catch(() => {});
    load();
  };

  if (error && !data) return <div className="mt-page mt-admin"><p className="sh-error" role="alert">{error}</p></div>;
  if (!data) return <AppLoader label="Loading collectibles..." compact />;
  if (id) return <div className="mt-page mt-admin"><Detail id={id} list={data.collectibles} reload={load} /></div>;

  return (
    <div className="mt-page mt-admin">
      <header className="mt-head">
        <span className="mx-eyebrow">Catalogue</span>
        <h2>NFT collectibles</h2>
        <p>
          Digital collectibles recorded on MetaTrader X (not blockchain NFTs). Create one as a draft, add its artwork, then
          put it in the catalogue. Members buy them through the cart or receive them as gifts from you. They can't be
          resold, and each member can own one copy of each.
        </p>
      </header>

      {data.issues.length > 0 && (
        <section className="acl-issues" aria-label="Refunds needed">
          <h3><AlertTriangle size={18} aria-hidden="true" /> Refunds needed</h3>
          <p className="sh-muted">These members paid for a collectible that sold out before their payment confirmed. Refund them in Bitcoin from the owners' wallet, then mark it done.</p>
          <ul>
            {data.issues.map((i) => (
              <li key={`${i.invoice}-${i.item}`}>
                <span><strong>{i.member}</strong> ({i.email}) · {i.name}{i.priceUsd ? ` · $${i.priceUsd}` : ""} · receipt {i.receipt || "–"} · paid {when(i.paidAt)}</span>
                <button type="button" className="mx-btn mx-btn-secondary" onClick={() => resolve(i)}>Refunded</button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="acl-toolbar">
        <button type="button" className="mx-btn mx-btn-primary" onClick={() => setCreating((v) => !v)}><Plus size={16} aria-hidden="true" /> {creating ? "Close" : "New collectible"}</button>
      </div>
      {creating && (
        <section className="acl-card">
          <h3>New collectible</h3>
          <CollectibleForm
            onSaved={(c) => {
              setCreating(false);
              load();
              navigate(`/admin/collectibles/${c.id}`);
            }}
            submitLabel="Create draft"
          />
        </section>
      )}

      {data.collectibles.length ? (
        <div className="nft-grid">
          {data.collectibles.map((c) => (
            <Link key={c.id} to={`/admin/collectibles/${c.id}`} className="nft-card acl-item" style={{ "--rarity": (RARITY[c.rarity] || RARITY.common).color }}>
              <span className="nft-card-art">
                <Artwork src={c.image} name={c.name} />
                <span className={`acl-badge ${c.status}`}>{STATUS[c.status]}</span>
              </span>
              <span className="nft-card-body">
                <span className="nft-card-top"><RarityBadge rarity={c.rarity} /><span className="sh-muted">{c.forSale ? `$${c.priceUsd}` : "Gift only"}</span></span>
                <strong className="nft-card-name">{c.name}</strong>
                <span className="sh-muted">{editionText(c)} · {c.minted} out</span>
              </span>
            </Link>
          ))}
        </div>
      ) : (
        <div className="nft-empty"><Gem size={28} aria-hidden="true" /><p>No collectibles yet. Create the first one.</p></div>
      )}
    </div>
  );
}
