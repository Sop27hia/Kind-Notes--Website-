"use client";

import { useEffect, useRef, type CSSProperties } from "react";

/**
 * A text field of the magazine, typed on directly.
 *
 * The element is deliberately uncontrolled. Writing React state back into a
 * contentEditable on every keystroke resets its text node, which drops the
 * caret at position zero — the customer then types their name backwards. So
 * the DOM is seeded once per field and React never touches the text again;
 * state flows one way, out.
 */
export default function InlineText({
  fieldId,
  initial,
  placeholder,
  style,
  onChange,
  onFocus,
  onBlur,
  seeded,
}: {
  fieldId: string;
  initial: string;
  placeholder: string;
  style: CSSProperties;
  onChange: (value: string) => void;
  onFocus: () => void;
  onBlur: () => void;
  /** Flips once when stored work has finished loading, so it can be seeded. */
  seeded: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (el && el.textContent !== initial) el.textContent = initial;
    // Seeding only — `initial` is left out on purpose, see the note above.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fieldId, seeded]);

  return (
    <div
      ref={ref}
      contentEditable
      suppressContentEditableWarning
      role="textbox"
      tabIndex={0}
      aria-label={placeholder}
      data-kn-placeholder={placeholder}
      data-kn-field={fieldId}
      className="kn-editable"
      style={style}
      onInput={(e) => onChange(e.currentTarget.textContent ?? "")}
      onFocus={onFocus}
      onBlur={onBlur}
    />
  );
}
