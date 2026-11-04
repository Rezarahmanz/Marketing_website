"use client";

import { useEffect, useRef } from "react";

/** A cobalt halftone version of the portrait; the photo shows through on hover. */
export default function HalftonePortrait({ src, alt }: { src: string; alt: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const photo = imgRef.current;
    if (!canvas || !photo) return;

    const draw = () => {
      const size = canvas.getBoundingClientRect().width;
      if (!size || !photo.naturalWidth) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const W = Math.round(size * dpr);
      canvas.width = W;
      canvas.height = W;
      const N = 46;
      const off = document.createElement("canvas");
      off.width = N;
      off.height = N;
      const o = off.getContext("2d");
      const c = canvas.getContext("2d");
      if (!o || !c) return;
      o.drawImage(photo, 0, 0, N, N);
      const px = o.getImageData(0, 0, N, N).data;
      const cell = W / N;
      c.clearRect(0, 0, W, W);
      c.fillStyle = "#2539C1";
      for (let y = 0; y < N; y++) {
        for (let x = 0; x < N; x++) {
          const k = (y * N + x) * 4;
          const lum = (0.299 * px[k] + 0.587 * px[k + 1] + 0.114 * px[k + 2]) / 255;
          const lv = Math.min(1, Math.max(0, (lum - 0.1) / 0.8));
          const dark = Math.pow(1 - lv, 1.1);
          const r = Math.sqrt(dark) * cell * 0.64;
          if (r < cell * 0.17) continue;
          c.beginPath();
          c.arc((x + 0.5 + (y % 2 ? 0.25 : -0.25)) * cell, (y + 0.5) * cell, r, 0, Math.PI * 2);
          c.fill();
        }
      }
    };

    if (photo.complete && photo.naturalWidth) draw();
    photo.addEventListener("load", draw);
    window.addEventListener("resize", draw);
    return () => {
      photo.removeEventListener("load", draw);
      window.removeEventListener("resize", draw);
    };
  }, []);

  return (
    <div className="portrait">
      <canvas ref={canvasRef} aria-hidden="true" />
      {/* A plain img keeps the pixels readable for the halftone drawing. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img ref={imgRef} src={src} alt={alt} width={360} height={360} />
    </div>
  );
}
