"use client";
import { Fragment, useEffect, useRef, useState, type RefObject } from "react";

/**
 * How far in from the edge the glass is curved, and how far it bends what is behind it, in pixels. It
 * bends further than it is curved, so the edge mirrors what lies further in.
 */
const RIM = 20;
const BEND = 84;
/** Glass bends each colour a little differently, which leaves a thin rainbow along the edge. */
const COLOURS = [
  { name: "red", bend: 1, keep: "1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" },
  { name: "green", bend: 0.93, keep: "0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" },
  { name: "blue", bend: 0.86, keep: "0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" },
];

/** Browsers built on Chromium are the only ones that can bend what is behind an element. */
const canBend = () => "userAgentData" in navigator;

/** A picture of a pill in which red and green say how far to shift each pixel, sideways and down. */
function drawBend(width: number, height: number): string {
  const canvas = document.createElement("canvas");
  Object.assign(canvas, { width, height });
  const context = canvas.getContext("2d")!;
  const image = context.createImageData(width, height);
  const radius = height / 2;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const dx = x + 0.5 - Math.min(Math.max(x + 0.5, radius), width - radius);
      const dy = y + 0.5 - radius;
      const length = Math.hypot(dx, dy);
      const curve = Math.min(Math.max(1 - (radius - length) / RIM, 0), 1) ** 2;
      const shift = (part: number) => 127.5 - (length && (part / length) * curve * 127.5);
      image.data.set([shift(dx), shift(dy), 128, 255], (y * width + x) * 4);
    }
  }
  context.putImageData(image, 0, 0);
  return canvas.toDataURL();
}

/** The filter that makes a pill of glass bend what is behind its edge. Other browsers only blur it. */
export function Bend({ id, of }: { id: string; of: RefObject<HTMLElement | null> }) {
  const [map, setMap] = useState<{ width: number; height: number; href: string } | null>(null);
  const size = useRef("");
  useEffect(() => {
    const pill = of.current;
    if (!pill || !canBend()) return;
    const watcher = new ResizeObserver(() => {
      const { offsetWidth: width, offsetHeight: height } = pill;
      if (!width || size.current === `${width} ${height}`) return;
      size.current = `${width} ${height}`;
      setMap({ width, height, href: drawBend(width, height) });
      pill.style.setProperty("--bend", `url(#${id})`);
    });
    watcher.observe(pill);
    return () => watcher.disconnect();
  }, [id, of]);
  if (!map) return null;
  return (
    <svg className="bend" width="0" height="0" aria-hidden>
      <filter id={id} x="0" y="0" width={map.width} height={map.height} filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
        <feImage href={map.href} x="0" y="0" width={map.width} height={map.height} preserveAspectRatio="none" result="map" />
        {COLOURS.map(({ name, bend, keep }) => (
          <Fragment key={name}>
            <feDisplacementMap in="SourceGraphic" in2="map" scale={BEND * bend} xChannelSelector="R" yChannelSelector="G" />
            <feColorMatrix values={keep} result={name} />
          </Fragment>
        ))}
        <feBlend in="red" in2="green" mode="screen" result="two" />
        <feBlend in="two" in2="blue" mode="screen" />
      </filter>
    </svg>
  );
}
