"use client";

import { useEffect, useRef, useState } from "react";

/** The founder's address as a mail link, plus a button that copies it. */
export default function CopyEmail({ email }: { email: string }) {
  const [label, setLabel] = useState("Copy address");
  const linkRef = useRef<HTMLAnchorElement>(null);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const flash = (text: string) => {
    setLabel(text);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setLabel("Copy address"), 1800);
  };

  const selectText = () => {
    const el = linkRef.current;
    const sel = window.getSelection();
    if (!el || !sel) return;
    const range = document.createRange();
    range.selectNodeContents(el);
    sel.removeAllRanges();
    sel.addRange(range);
    flash("Selected");
  };

  const copy = () => {
    try {
      navigator.clipboard.writeText(email).then(() => flash("Copied"), selectText);
    } catch {
      selectText();
    }
  };

  return (
    <>
      <a className="email" ref={linkRef} href={`mailto:${email}`}>
        {email}
      </a>
      <button className="copy" type="button" onClick={copy}>
        {label}
      </button>
    </>
  );
}
