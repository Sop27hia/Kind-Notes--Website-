"use client";

import Link from "next/link";
import { useMemo } from "react";
import TemplatePageCanvas from "@/components/template/TemplatePageCanvas";
import { templateFontVars } from "@/components/template/fonts";
import { formatEuro, pagesFor, priceFor } from "@/lib/edition";
import { customerText, photoKeys, type TemplatePage } from "@/lib/template-spec";
import { useProject } from "./useProject";

/**
 * The magazine as it will be printed — the same renderer as the editor, with
 * nothing left to click. Anything still empty is counted up front, because a
 * blank frame is the surprise a customer must never find on paper.
 */
export default function Preview({ pages }: { pages: TemplatePage[] }) {
  const { doc, photos, ready } = useProject();

  const included = useMemo(() => {
    const wanted = new Set(pagesFor(doc.addons));
    return pages.filter((p) => wanted.has(p.index));
  }, [pages, doc.addons]);

  const missing = useMemo(() => {
    let photosLeft = 0;
    let textsLeft = 0;
    for (const page of included) {
      photosLeft += photoKeys(page).filter((k) => !photos[k]).length;
      textsLeft += customerText(page).filter((f) => !(doc.texts[f.id] ?? "").trim()).length;
    }
    return { photosLeft, textsLeft };
  }, [included, photos, doc.texts]);

  const complete = missing.photosLeft === 0 && missing.textsLeft === 0;

  return (
    <div className={`${templateFontVars} min-h-screen bg-charcoal pb-20 text-cream`}>
      <header className="sticky top-0 z-30 border-b border-cream/15 bg-charcoal/95 px-5 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center gap-x-6 gap-y-2">
          <Link href="/personaliseer" className="font-sans text-sm text-stone-light hover:text-cream">
            ← Verder bewerken
          </Link>
          <p className="font-sans text-sm">
            {included.length} pagina&apos;s ·{" "}
            <strong className="font-medium">{formatEuro(priceFor(doc.addons))}</strong>
          </p>
          <div className="ml-auto flex items-center gap-4">
            {!complete && ready && (
              <p className="font-sans text-xs text-accent">
                Nog {missing.photosLeft} foto&apos;s en {missing.textsLeft} teksten leeg
              </p>
            )}
            <button
              type="button"
              disabled
              title="Afrekenen komt in de volgende stap"
              className="rounded-full bg-accent px-5 py-2 font-sans text-sm font-medium text-ink disabled:opacity-45"
            >
              Bestellen
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1400px] px-5 pt-10">
        <h1 className="font-serif text-3xl italic">Zo wordt het gedrukt</h1>
        <p className="mt-3 max-w-2xl font-sans text-sm leading-relaxed text-stone-light">
          Dezelfde opmaak als in de editor, op ware paginavolgorde. Twee dingen wijken nog af van
          de drukker: de lettertypes van het origineel zijn nog niet gelicentieerd, en de vaste
          illustraties staan nog niet in de voorvertoning.
        </p>

        <div className="mt-10 grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-x-6 gap-y-9">
          {included.map((page, n) => (
            <figure key={page.index}>
              <TemplatePageCanvas page={page} width={260} content={{ photos, texts: doc.texts }} />
              <figcaption className="mt-2 font-sans text-[11px] text-stone">
                Pagina {n + 1}
                {page.title ? ` · ${page.title}` : ""}
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </div>
  );
}
