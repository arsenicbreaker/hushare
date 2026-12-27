"use client";
import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { Icon } from "./icons";

export interface Option<T> {
  value: T;
  label: string;
  /** A second, quieter line. */
  hint?: string;
}

const GAP = 8;

/**
 * The dropdown for the whole app, because browsers do not let a page style their own. It works like
 * one: focus stays on the button, arrows and typing move through the list, Escape closes it.
 */
export function Select<T extends string | number>({
  labelId,
  options,
  value,
  onChange,
  disabled,
}: {
  /** The id of the element that names this dropdown. */
  labelId: string;
  options: readonly Option<T>[];
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
}) {
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const typed = useRef({ text: "", at: 0 });
  const chosen = Math.max(
    options.findIndex((option) => option.value === value),
    0,
  );
  const [active, setActive] = useState(chosen);
  const [place, setPlace] = useState<CSSProperties | null>(null);
  const isOpen = place !== null;

  /** Below the button, or above it when there is more room there. */
  const open = () => {
    const box = button.current!.getBoundingClientRect();
    const below = window.innerHeight - box.bottom - GAP * 2;
    const above = box.top - GAP * 2;
    const isBelow = below >= list.current!.scrollHeight || below >= above;
    setPlace({
      // The body leaves out the space for a scrollbar, and so does the place of the menu.
      right: document.body.getBoundingClientRect().right - box.right,
      minWidth: box.width,
      maxHeight: isBelow ? below : above,
      transformOrigin: isBelow ? "top right" : "bottom right",
      ...(isBelow ? { top: box.bottom + GAP } : { bottom: window.innerHeight - box.top + GAP }),
    });
  };

  useEffect(() => {
    if (!isOpen) return;
    const close = (event: Event) => {
      if (!(event.target instanceof Node && list.current?.contains(event.target))) list.current?.hidePopover();
    };
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) list.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [isOpen, active]);

  const pick = (index: number) => {
    onChange(options[index].value);
    list.current?.hidePopover();
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    // Asked from the page, because the state only follows a moment later.
    const isShown = list.current!.matches(":popover-open");
    const last = options.length - 1;
    const moves: Record<string, number> = {
      ArrowDown: Math.min(active + 1, last),
      ArrowUp: Math.max(active - 1, 0),
      Home: 0,
      End: last,
    };
    if (event.key in moves) {
      event.preventDefault();
      if (isShown) setActive(moves[event.key]);
      else list.current?.showPopover();
    } else if (isShown && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      pick(active);
    } else if (isShown && event.key === "Tab") {
      list.current?.hidePopover();
    } else if (event.key.length === 1 && event.key !== " ") {
      const now = Date.now();
      typed.current = { text: (now - typed.current.at < 700 ? typed.current.text : "") + event.key.toLowerCase(), at: now };
      const match = options.findIndex((option) => option.label.toLowerCase().startsWith(typed.current.text));
      if (match < 0) return;
      if (isShown) setActive(match);
      else onChange(options[match].value);
    }
  };

  return (
    <>
      <button
        ref={button}
        type="button"
        className="select"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={id}
        aria-labelledby={labelId}
        aria-activedescendant={isOpen ? `${id}-${active}` : undefined}
        popoverTarget={id}
        disabled={disabled}
        onKeyDown={onKeyDown}
      >
        <span>{options[chosen].label}</span>
        <Icon name="updown" size={20} />
      </button>
      <ul
        ref={list}
        id={id}
        popover="auto"
        role="listbox"
        aria-labelledby={labelId}
        className={`menu${isOpen ? " is-placed" : ""}`}
        style={place ?? undefined}
        // Before it opens, because the toggle event comes later and would undo a quick key press.
        onBeforeToggle={(event) => {
          if (event.newState === "open") setActive(chosen);
        }}
        onToggle={(event) => {
          if (event.newState === "open") open();
          else setPlace(null);
        }}
      >
        {options.map((option, i) => (
          <li
            key={option.value}
            id={`${id}-${i}`}
            role="option"
            aria-selected={i === chosen}
            className={i === active ? "is-active" : undefined}
            onPointerMove={() => setActive(i)}
            onClick={() => pick(i)}
          >
            <span>
              {option.label}
              {option.hint && <span className="small soft">{option.hint}</span>}
            </span>
            {i === chosen && <Icon name="check" size={20} />}
          </li>
        ))}
      </ul>
    </>
  );
}
