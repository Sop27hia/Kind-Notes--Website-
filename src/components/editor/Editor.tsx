"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import TemplatePageCanvas, { type PageContent } from "@/components/template/TemplatePageCanvas";
import { templateFontVars } from "@/components/template/fonts";
import { ADDON_BLOCKS, EDITION, formatEuro, pagesFor, priceFor } from "@/lib/edition";
import { customerText, photoKeys, type TemplatePage } from "@/lib/template-spec";
import { useProject } from "./useProject";

/**
 * The editor. The customer works on the real magazine page: photos drop into
 * the frames they will print in, text is typed where it will be set. There is
 * no form beside the page, because a form cannot show what the page will
 * look like.
 */
const MAX_CANVAS = 560;

export default function Editor({ pages }: { pages: TemplatePage[] }) {
  const { doc, photos, ready, setText, setPhoto, clearPhoto, toggleAddon } = useProject();
  const [spread, setSpread] = useState(0);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const [overflowing, setOverflowing] = useState(0);
  const [canvasWidth, setCanvasWidth] = useState(MAX_CANVAS);

  /**
   * The canvas scales everything from one width, so that width has to follow
   * the column it sits in — otherwise a phone gets a 560 px page and scrolls
   * sideways.
   */
  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      const w = Math.round(entry.contentRect.width);
      if (w > 0) setCanvasWidth(Math.min(MAX_CANVAS, w));
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  /**
   * Text that runs past its frame is the one thing a live preview can hide
   * and the printer cannot: Canva would clip it. Flag it on the page itself
   * rather than let it turn up on paper.
   */
  const checkOverflow = useCallback(() => {
    const root = canvasRef.current;
    if (!root) return;
    let over = 0;
    root.querySelectorAll<HTMLElement>(".kn-editable").forEach((el) => {
      const past = el.scrollHeight - el.clientHeight > 1 || el.scrollWidth - el.clientWidth > 1;
      el.toggleAttribute("data-kn-overflow", past);
      if (past) over += 1;
    });
    setOverflowing(over);
  }, []);

  const included = useMemo(() => {
    const wanted = new Set(pagesFor(doc.addons));
    return pages.filter((p) => wanted.has(p.index));
  }, [pages, doc.addons]);

  const current = included[Math.min(spread, included.length - 1)];

  const progress = useMemo(() => {
    let photoSlots = 0;
    let photosDone = 0;
    let textSlots = 0;
    let textsDone = 0;
    for (const page of included) {
      for (const key of photoKeys(page)) {
        photoSlots += 1;
        if (photos[key]) photosDone += 1;
      }
      for (const field of customerText(page)) {
        textSlots += 1;
        if ((doc.texts[field.id] ?? "").trim()) textsDone += 1;
      }
    }
    return { photoSlots, photosDone, textSlots, textsDone };
  }, [included, photos, doc.texts]);

  const pageDone = useMemo(() => {
    const map: Record<number, { total: number; done: number }> = {};
    for (const page of included) {
      const keys = photoKeys(page);
      const fields = customerText(page);
      map[page.index] = {
        total: keys.length + fields.length,
        done:
          keys.filter((k) => photos[k]).length +
          fields.filter((f) => (doc.texts[f.id] ?? "").trim()).length,
      };
    }
    return map;
  }, [included, photos, doc.texts]);

  const editing = {
    onPickPhoto: (key: string, file: File) => void setPhoto(key, file),
    onClearPhoto: (key: string) => void clearPhoto(key),
    onEditText: (id: string, value: string) => {
      setText(id, value);
      checkOverflow();
    },
    activeKey,
    onActiveKeyChange: setActiveKey,
    seeded: ready,
  };

  useEffect(() => {
    checkOverflow();
  }, [checkOverflow, current, ready, doc.texts, canvasWidth]);

  if (!current) return null;

  return (
    <div className={`${templateFontVars} flex min-h-screen flex-col bg-cream-dark`}>
      <header className="sticky top-0 z-30 border-b border-ink/10 bg-cream/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1500px] flex-wrap items-center gap-x-8 gap-y-3 px-5 py-3">
          <Link href="/" className="font-script text-2xl leading-none text-ink">
            Kind Notes
          </Link>
          <p className="font-sans text-sm text-ink-soft">
            Birthday Magazine · {included.length} pagina&apos;s ·{" "}
            <strong className="font-medium text-ink">{formatEuro(priceFor(doc.addons))}</strong>
          </p>
          <div className="ml-auto flex items-center gap-5 font-sans text-xs text-stone">
            <span>
              <strong className="text-ink">{progress.photosDone}</strong>/{progress.photoSlots} foto&apos;s
            </span>
            <span>
              <strong className="text-ink">{progress.textsDone}</strong>/{progress.textSlots} teksten
            </span>
            <Link
              href="/voorbeeld"
              className="rounded-full bg-accent px-4 py-2 font-medium text-ink transition-colors hover:bg-accent-deep"
            >
              Bekijk het voorbeeld
            </Link>
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-[1500px] flex-1 gap-6 px-5 py-6">
        <PageStrip
          pages={included}
          activeIndex={current.index}
          progress={pageDone}
          content={{ photos, texts: doc.texts }}
          onSelect={(i) => setSpread(included.findIndex((p) => p.index === i))}
        />

        <main className="flex min-w-0 flex-1 flex-col items-center">
          <div className="w-full max-w-[560px]" ref={canvasRef}>
            <TemplatePageCanvas
              page={current}
              width={canvasWidth}
              content={{ photos, texts: doc.texts }}
              editing={editing}
            />
          </div>

          {overflowing > 0 && (
            <p className="mt-3 w-full max-w-[560px] rounded-md bg-accent/40 px-3 py-2 font-sans text-xs leading-relaxed text-ink">
              {overflowing === 1 ? "Eén tekst past" : `${overflowing} teksten passen`} niet in het
              kader. Wat buiten het roze kader valt, wordt niet meegedrukt — kort het in.
            </p>
          )}

          <div className="mt-5 flex items-center gap-4 font-sans text-sm">
            <button
              type="button"
              disabled={spread === 0}
              onClick={() => setSpread((n) => Math.max(0, n - 1))}
              className="rounded-full border border-ink/15 px-4 py-2 text-ink-soft transition-colors enabled:hover:border-ink/40 disabled:opacity-35"
            >
              Vorige
            </button>
            <span className="text-stone">
              Pagina {included.indexOf(current) + 1} van {included.length}
            </span>
            <button
              type="button"
              disabled={spread >= included.length - 1}
              onClick={() => setSpread((n) => Math.min(included.length - 1, n + 1))}
              className="rounded-full border border-ink/15 px-4 py-2 text-ink-soft transition-colors enabled:hover:border-ink/40 disabled:opacity-35"
            >
              Volgende
            </button>
          </div>

          {!ready && (
            <p className="mt-4 font-sans text-xs text-stone">Je eerdere werk wordt geladen…</p>
          )}
        </main>

        <aside className="hidden w-72 shrink-0 lg:block">
          <PagePanel
            page={current}
            position={included.indexOf(current) + 1}
            photos={photos}
            texts={doc.texts}
          />
          <AddonPanel chosen={doc.addons} onToggle={toggleAddon} />
        </aside>
      </div>
    </div>
  );
}

function PageStrip({
  pages,
  activeIndex,
  progress,
  content,
  onSelect,
}: {
  pages: TemplatePage[];
  activeIndex: number;
  progress: Record<number, { total: number; done: number }>;
  content: PageContent;
  onSelect: (index: number) => void;
}) {
  return (
    <nav
      aria-label="Pagina's"
      className="hidden max-h-[calc(100vh-7rem)] w-28 shrink-0 overflow-y-auto pr-1 md:block"
    >
      <ul className="space-y-3">
        {pages.map((page, n) => {
          const p = progress[page.index] ?? { total: 0, done: 0 };
          const complete = p.total > 0 && p.done === p.total;
          return (
            <li key={page.index}>
              <button
                type="button"
                onClick={() => onSelect(page.index)}
                aria-current={page.index === activeIndex}
                className={`block w-full rounded-sm text-left transition-opacity ${
                  page.index === activeIndex ? "" : "opacity-55 hover:opacity-100"
                }`}
              >
                <span
                  className={`block ${
                    page.index === activeIndex ? "ring-2 ring-accent-deep" : "ring-1 ring-ink/10"
                  }`}
                >
                  <TemplatePageCanvas page={page} width={96} content={content} />
                </span>
                <span className="mt-1 flex items-center gap-1 font-sans text-[10px] text-stone">
                  {n + 1}
                  {p.total > 0 && (
                    <span className={complete ? "text-accent-deep" : "text-stone"}>
                      · {p.done}/{p.total}
                    </span>
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function PagePanel({
  page,
  position,
  photos,
  texts,
}: {
  page: TemplatePage;
  /** Where the page falls in this magazine, not its number in the master. */
  position: number;
  photos: Record<string, string>;
  texts: Record<string, string>;
}) {
  const keys = photoKeys(page);
  const fields = customerText(page);
  const missingPhotos = keys.filter((k) => !photos[k]).length;
  const missingTexts = fields.filter((f) => !(texts[f.id] ?? "").trim()).length;

  return (
    <section className="rounded-lg border border-ink/10 bg-paper p-4">
      <h2 className="font-serif text-lg italic text-ink">
        {page.title || `Pagina ${position}`}
      </h2>
      <p className="mt-2 font-sans text-xs leading-relaxed text-ink-soft">
        {keys.length === 0 && fields.length === 0
          ? "Deze pagina is af zoals hij is — hier hoef je niets te doen."
          : "Klik op een kader om een foto te kiezen, of typ rechtstreeks in de tekst."}
      </p>
      {(keys.length > 0 || fields.length > 0) && (
        <dl className="mt-3 space-y-1 font-sans text-xs">
          {keys.length > 0 && (
            <div className="flex justify-between">
              <dt className="text-stone">Foto&apos;s</dt>
              <dd className={missingPhotos ? "text-ink" : "text-accent-deep"}>
                {keys.length - missingPhotos}/{keys.length}
              </dd>
            </div>
          )}
          {fields.length > 0 && (
            <div className="flex justify-between">
              <dt className="text-stone">Teksten</dt>
              <dd className={missingTexts ? "text-ink" : "text-accent-deep"}>
                {fields.length - missingTexts}/{fields.length}
              </dd>
            </div>
          )}
        </dl>
      )}
      {page.fixed_decor_count > 0 && (
        <p className="mt-3 border-t border-ink/10 pt-3 font-sans text-[11px] leading-relaxed text-stone">
          De vaste illustraties van deze pagina (tape, snippers, stock-art) zitten nog niet in de
          voorvertoning. Ze worden wel meegedrukt.
        </p>
      )}
    </section>
  );
}

function AddonPanel({ chosen, onToggle }: { chosen: string[]; onToggle: (id: string) => void }) {
  return (
    <section className="mt-4 rounded-lg border border-ink/10 bg-paper p-4">
      <h2 className="font-sans text-xs font-medium uppercase tracking-[0.18em] text-stone">
        Extra katernen
      </h2>
      <p className="mt-2 font-sans text-xs leading-relaxed text-ink-soft">
        Elk katern is {EDITION.addon.unit_pages} pagina&apos;s, {formatEuro(EDITION.addon.price_eur_per_unit)}.
        Een magazine wordt met nietjes gebonden, dus het totaal moet deelbaar zijn door vier.
      </p>
      <ul className="mt-3 space-y-2">
        {ADDON_BLOCKS.map((block) => (
          <li key={block.id}>
            <label className="flex cursor-pointer items-start gap-2 font-sans text-xs text-ink">
              <input
                type="checkbox"
                checked={chosen.includes(block.id)}
                onChange={() => onToggle(block.id)}
                className="mt-0.5 accent-[color:var(--color-accent-deep)]"
              />
              <span>
                {block.label}
                {block.requires && (
                  <span className="block text-[11px] text-stone">Je hebt nodig: {block.requires}</span>
                )}
              </span>
            </label>
          </li>
        ))}
      </ul>
    </section>
  );
}
