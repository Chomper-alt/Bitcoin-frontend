// src/mentorship/useMentorFinder.js
// Search, filters and "show more" for the mentor lists, so they stay short as mentors are added.
import { useMemo, useState } from "react";

const PAGE = 6;
export const RECORD_FILTERS = [
  { id: "", label: "Any record" },
  { id: "checked", label: "Record checked (site or owners)" },
  { id: "exchange", label: "Exchange-verified only" },
];

/** Search, filters and "show more" for the mentor lists. `keep` stays listed whatever the filters
 *  (the mentor a student has selected). Filters show only once there are enough mentors to need them. */
export default function useMentorFinder(mentors, { keep = null } = {}) {
  const [query, setQuery] = useState("");
  const [market, setMarket] = useState("");
  const [record, setRecord] = useState("");
  const [openOnly, setOpenOnly] = useState(false);
  const [limit, setLimit] = useState(PAGE);

  const markets = useMemo(() => [...new Set(mentors.flatMap((m) => m.markets || []))].sort(), [mentors]);
  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return mentors.filter((m) => {
      if (m.id === keep) return true;
      if (q && !`${m.name} ${m.tradingStyle || ""} ${(m.markets || []).join(" ")}`.toLowerCase().includes(q)) return false;
      if (market && !(m.markets || []).includes(market)) return false;
      if (record === "exchange" && m.recordLevel !== "exchange") return false;
      if (record === "checked" && m.recordLevel === "none") return false;
      if (openOnly && !m.accepting) return false;
      return true;
    });
  }, [mentors, query, market, record, openOnly, keep]);

  const filtered = Boolean(query.trim() || market || record || openOnly);
  const reset = () => { setQuery(""); setMarket(""); setRecord(""); setOpenOnly(false); setLimit(PAGE); };
  const change = (fn) => (e) => { fn(e.target.type === "checkbox" ? e.target.checked : e.target.value); setLimit(PAGE); };

  return {
    shown: matches.slice(0, limit),
    total: matches.length,
    all: mentors.length,
    more: Math.max(0, matches.length - limit),
    showMore: () => setLimit((n) => n + PAGE),
    filtered,
    reset,
    controls: mentors.length > 3 && {
      query, market, record, openOnly, markets,
      setQuery: change(setQuery), setMarket: change(setMarket), setRecord: change(setRecord), setOpenOnly: change(setOpenOnly),
    },
  };
}

