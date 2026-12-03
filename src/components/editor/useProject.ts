"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { allPhotos, deletePhoto, putPhoto } from "@/lib/photo-store";

/**
 * Everything the customer has put into their magazine so far.
 *
 * Text and the chosen add-on blocks are small and go in localStorage; the
 * photos are blobs in IndexedDB (see photo-store) and are exposed here as
 * object URLs, created once and revoked when they are replaced or the editor
 * unmounts.
 */

const KEY = "kind-notes.project.v1";

export type ProjectDoc = {
  texts: Record<string, string>;
  addons: string[];
};

const EMPTY: ProjectDoc = { texts: {}, addons: [] };

function load(): ProjectDoc {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw) as Partial<ProjectDoc>;
    return { texts: parsed.texts ?? {}, addons: parsed.addons ?? [] };
  } catch {
    return EMPTY;
  }
}

export function useProject() {
  const [doc, setDoc] = useState<ProjectDoc>(EMPTY);
  const [photos, setPhotos] = useState<Record<string, string>>({});
  const [ready, setReady] = useState(false);
  const urls = useRef<Record<string, string>>({});

  useEffect(() => {
    let cancelled = false;

    const hydrate = async () => {
      const stored = load();
      const next: Record<string, string> = {};
      try {
        const blobs = await allPhotos();
        blobs.forEach((blob, key) => {
          next[key] = URL.createObjectURL(blob);
        });
      } catch {
        /* a browser with IndexedDB blocked still gets a usable editor */
      }
      if (cancelled) {
        Object.values(next).forEach(URL.revokeObjectURL);
        return;
      }
      urls.current = next;
      setDoc(stored);
      setPhotos(next);
      setReady(true);
    };

    void hydrate();

    return () => {
      cancelled = true;
      Object.values(urls.current).forEach(URL.revokeObjectURL);
      urls.current = {};
    };
  }, []);

  const persist = useCallback((next: ProjectDoc) => {
    setDoc(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* quota or private mode: the session still works, it just will not survive a reload */
    }
  }, []);

  const setText = useCallback(
    (id: string, value: string) => {
      setDoc((prev) => {
        const next = { ...prev, texts: { ...prev.texts, [id]: value } };
        try {
          localStorage.setItem(KEY, JSON.stringify(next));
        } catch {
          /* see persist */
        }
        return next;
      });
    },
    [],
  );

  const setPhoto = useCallback(async (key: string, file: File) => {
    await putPhoto(key, file);
    const url = URL.createObjectURL(file);
    const old = urls.current[key];
    urls.current = { ...urls.current, [key]: url };
    setPhotos({ ...urls.current });
    if (old) URL.revokeObjectURL(old);
  }, []);

  const clearPhoto = useCallback(async (key: string) => {
    await deletePhoto(key);
    const old = urls.current[key];
    const rest = { ...urls.current };
    delete rest[key];
    urls.current = rest;
    setPhotos({ ...rest });
    if (old) URL.revokeObjectURL(old);
  }, []);

  const toggleAddon = useCallback(
    (id: string) => {
      setDoc((prev) => {
        const addons = prev.addons.includes(id)
          ? prev.addons.filter((a) => a !== id)
          : [...prev.addons, id];
        const next = { ...prev, addons };
        try {
          localStorage.setItem(KEY, JSON.stringify(next));
        } catch {
          /* see persist */
        }
        return next;
      });
    },
    [],
  );

  return { doc, photos, ready, setText, setPhoto, clearPhoto, toggleAddon, persist };
}
