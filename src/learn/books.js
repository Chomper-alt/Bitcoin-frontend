// src/learn/books.js
// Trading Academy data from the backend. The catalogue (titles, chapter lists) is
// visible to everyone signed in; chapter text and PDFs need an active Academy plan,
// except the free preview chapter.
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

/** { loading, error, books, access, freePreview, reload } */
export function useCatalog() {
  const [state, setState] = useState({ loading: true, error: "", books: [], access: { active: false }, freePreview: null });

  const load = useCallback(async (force = false) => {
    try {
      const data = await fetchCatalog({ force });
      setState({ loading: false, error: "", books: data.books, access: data.access, freePreview: data.freePreview });
    } catch {
      setState((s) => ({ ...s, loading: false, error: "We couldn't load the Academy. Please try again." }));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { ...state, reload: () => load(true) };
}

export const isFreePreview = (freePreview, book, chapter) =>
  Boolean(freePreview) && book.id === freePreview.bookId && chapter.index === freePreview.chapterIndex;

/** Chapter text. Rejects with err.locked = true when the chapter needs a plan. */
export async function fetchChapter(bookId, slug) {
  try {
    const res = await api.get(`/api/academy/books/${bookId}/chapters/${slug}`);
    return res.data;
  } catch (err) {
    if (err.response?.status === 402) throw Object.assign(new Error("locked"), { locked: true });
    throw err;
  }
}

export const pdfFileName = (book) => `metatraderx-academy-book-${String(book.number).padStart(2, "0")}-${book.id}.pdf`;

/** Download a book's PDF (sent only to members, so it's fetched with the user's login). */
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

// ---------- Reading progress (kept in this browser) ----------
const PROGRESS_KEY = "academyProgress";

export const loadProgress = () => {
  try {
    return JSON.parse(localStorage.getItem(PROGRESS_KEY) || "{}") || {};
  } catch {
    return {};
  }
};

export const markChapterRead = (bookId, chapterIndex) => {
  const progress = loadProgress();
  const read = new Set(progress[bookId] || []);
  read.add(chapterIndex);
  progress[bookId] = [...read].sort((a, b) => a - b);
  localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  return progress;
};

export const bookProgress = (progress, book) => {
  const read = (progress[book.id] || []).filter((i) => i < book.chapters.length).length;
  return { read, total: book.chapters.length, percent: book.chapters.length ? Math.round((read / book.chapters.length) * 100) : 0 };
};
