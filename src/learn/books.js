// src/learn/books.js
// Trading Academy data from the backend. The catalogue (tracks, titles, chapter lists)
// is visible to everyone signed in. The free books can be read and downloaded by anyone;
// member books are read online only and open five at a time as the member finishes the
// ones before them. Reading progress is kept on the server. Unpublished books are
// listed as "Coming soon".
import { useCallback, useEffect, useState } from "react";
import api from "../utils/axiosInstance";

let catalogPromise = null;

export function fetchCatalog({ force = false } = {}) {
  if (!catalogPromise || force) {
    catalogPromise = api
      .get("/api/academy/catalog")
      .then((res) => res.data)
      .catch((err) => {
        catalogPromise = null;
        throw err;
      });
  }
  return catalogPromise;
}

const EMPTY_READING = { progress: {}, openBooks: [], batch: { books: [], finished: 0 }, nextUnlockAt: null, batchSize: 5, delayHours: 24 };

/** { loading, error, tracks, books, access, reading, reload } */
export function useCatalog() {
  const [state, setState] = useState({ loading: true, error: "", tracks: [], books: [], access: { active: false }, reading: EMPTY_READING });

  const load = useCallback(async (force = false) => {
    try {
      const data = await fetchCatalog({ force });
      // An older server sends no reading data: treat every published book as open.
      const reading = data.reading || {
        ...EMPTY_READING,
        openBooks: data.books.filter((b) => b.published).map((b) => b.id),
        allOpen: true,
      };
      const tracks = data.tracks || [];
      // Tracks differ in size, so each book's track number comes from the catalogue's track order.
      const books = data.books.map((b) => ({ ...b, trackNumber: tracks.findIndex((t) => t.id === b.track) + 1 }));
      setState({ loading: false, error: "", tracks, books, access: data.access, reading });
    } catch {
      setState((s) => ({ ...s, loading: false, error: "We couldn't load the Academy. Please try again." }));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { ...state, reload: () => load(true) };
}

/**
 * Where a book stands for this reader:
 * "soon" (unpublished), "open", "plan" (needs an Academy plan), "track" (outside the
 * member's plan: a higher plan covers it) or "sequence" (opens later).
 */
export function bookState(book, access, reading) {
  if (!book?.published) return "soon";
  // Free books (Track 1) need no plan, but open five at a time like every book.
  if (book.free && !access?.active) return reading?.openBooks?.includes(book.id) ? "open" : "sequence";
  if (!access?.active) return "plan";
  if (!inPlanTracks(book, access.tracks)) return "track";
  return reading?.openBooks?.includes(book.id) ? "open" : "sequence";
}

// A book's 1-based track (set by useCatalog from the catalogue's track order). `tracks` is how
// many tracks the plan covers (null = all). A book with no known track is left to the server.
export const trackNumber = (book) => book.trackNumber || 0;
export const inPlanTracks = (book, tracks) => tracks == null || trackNumber(book) <= tracks;

export const canReadBook = (book, access, reading) => bookState(book, access, reading) === "open";

/** Free books have a PDF once open; member books do on the 1-year and 5-year plans, once open. */
export const canDownloadPdf = (book, access, reading) =>
  Boolean(book?.hasPdf) &&
  bookState(book, access, reading) === "open" &&
  (book.free || (Boolean(access?.pdf) && access.pdf !== "none"));

/** The books in the open set that still need finishing, in order. */
export const unfinishedOpenBooks = (books, reading) =>
  (reading?.batch?.books || [])
    .map((id) => books.find((b) => b.id === id))
    .filter((b) => b && (reading.progress[b.id] || []).length < b.chapters.length);

const numberRange = (list) => (list.length > 1 ? `Books ${list[0].number}–${list[list.length - 1].number}` : `Book ${list[0]?.number}`);

/** Short label for a book that opens later, e.g. "Opens 3 Dec, 14:00" or "After Books 1–5". */
export function opensLabel(book, books, reading) {
  const published = books.filter((b) => b.published);
  const position = published.findIndex((b) => b.id === book.id);
  const open = reading?.openBooks?.length || 0;
  const isNextSet = position >= open && position < open + (reading?.batchSize || 5);
  if (isNextSet && reading?.nextUnlockAt) {
    return `Opens ${new Date(reading.nextUnlockAt).toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}`;
  }
  const current = (reading?.batch?.books || []).map((id) => books.find((b) => b.id === id)).filter(Boolean);
  return isNextSet && current.length ? `After ${numberRange(current)}` : "Opens later";
}

export const openSetLabel = (books, reading) => {
  const current = (reading?.batch?.books || []).map((id) => books.find((b) => b.id === id)).filter(Boolean);
  return current.length ? numberRange(current) : "";
};

export const libraryStats = (books) => {
  const published = books.filter((b) => b.published);
  return {
    total: books.length,
    published: published.length,
    comingSoon: books.length - published.length,
    free: published.filter((b) => b.free).length,
    chapters: published.reduce((sum, b) => sum + b.chapters.length, 0),
    hours: Math.max(1, Math.round(published.reduce((sum, b) => sum + b.minutes, 0) / 60)),
  };
};

/**
 * Chapter text. Rejects with err.locked = "plan" when the chapter needs a plan, "track"
 * when it's outside the member's plan, or
 * "sequence" when its book hasn't opened yet (with err.nextUnlockAt when known).
 */
export async function fetchChapter(bookId, slug) {
  try {
    const res = await api.get(`/api/academy/books/${bookId}/chapters/${slug}`);
    return res.data;
  } catch (err) {
    const status = err.response?.status;
    if (status === 402) throw Object.assign(new Error("locked"), { locked: "plan" });
    if (status === 403 && err.response.data?.reason === "track") throw Object.assign(new Error("locked"), { locked: "track", tracks: err.response.data.tracks });
    if (status === 423) throw Object.assign(new Error("locked"), { locked: "sequence", nextUnlockAt: err.response.data?.nextUnlockAt || null });
    throw err;
  }
}

/**
 * Tell the server the reader reached the end of a chapter. Resolves with the updated
 * reading state; rejects with err.readyAt if it's too soon after opening the chapter.
 */
export async function finishChapter(bookId, slug) {
  try {
    const res = await api.post(`/api/academy/books/${bookId}/chapters/${slug}/read`);
    catalogPromise = null; // progress and open books have changed
    return res.data.reading;
  } catch (err) {
    if (err.response?.status === 409 && err.response.data?.readyAt) {
      throw Object.assign(new Error("too soon"), { readyAt: err.response.data.readyAt });
    }
    throw err;
  }
}

export const pdfFileName = (book) => `metatraderx-academy-book-${String(book.number).padStart(3, "0")}-${book.id}.pdf`;

/**
 * Download a book's PDF (fetched with the user's login). Member books come back marked with
 * the member's account ID; they're only offered when canDownloadPdf() says so.
 */
export async function downloadPdf(book) {
  const res = await api.get(`/api/academy/books/${book.id}/pdf`, { responseType: "blob" });
  const url = URL.createObjectURL(res.data);
  const link = document.createElement("a");
  link.href = url;
  link.download = pdfFileName(book);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10000);
}

// ---------- Reading progress (from the server: reading.progress) ----------
export const bookProgress = (progress, book) => {
  const read = (progress?.[book.id] || []).filter((i) => i < book.chapters.length).length;
  return { read, total: book.chapters.length, percent: book.chapters.length ? Math.round((read / book.chapters.length) * 100) : 0 };
};
