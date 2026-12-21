import { Fragment, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, CaretUpDown } from "@phosphor-icons/react";

const MARGIN = 10; // keep this far from the edge of the screen
const GAP = 6; // between the button and the menu
const same = (a, b) => (a ?? null) === (b ?? null);

// Pick list with a menu of our own (like the menu in iOS and Home Assistant): a button with the current choice, a glass menu with a check
// mark at the chosen one. Same on every device, and no browser focus ring after a click: only keyboard users see the focus.
// options: [{ value, label, group }]. group: optional heading above the first option of that group. value null = the option without a value. placeholder: what the button says when the value is not in the list.
export default function Select({ value, options, onChange, label, disabled, placeholder, className = "" }) {
  const [open, setOpen] = useState(false);
  const [host, setHost] = useState(null); // the app: the menu sits in there, so it has the same styles and is never cut off by a tile
  const [place, setPlace] = useState(null);
  const trigger = useRef(null);
  const menu = useRef(null);
  const current = options.find((o) => same(o.value, value));
  const shown = current?.label ?? placeholder ?? options[0]?.label ?? "";

  const show = () => {
    const app = trigger.current?.closest(".app");
    if (!app || disabled) return;
    setPlace(null);
    setHost(app);
    setOpen(true);
  };
  const close = (focusTrigger = false) => {
    setOpen(false);
    if (focusTrigger) trigger.current?.focus();
  };

  // Where the menu goes: under the button (above when there is no room), at the side where the button is, within the screen.
  useLayoutEffect(() => {
    if (!open || !menu.current || !host) return;
    const app = host.getBoundingClientRect();
    const t = trigger.current.getBoundingClientRect();
    const natural = menu.current.scrollHeight;
    const below = app.bottom - t.bottom - GAP - MARGIN;
    const above = t.top - app.top - GAP - MARGIN;
    const down = natural <= below || below >= above;
    const room = down ? below : above;
    const maxHeight = Math.max(120, Math.min(room, Math.max(220, app.height * 0.5)));
    const height = Math.min(natural, maxHeight);
    const width = Math.min(Math.max(t.width, 200), app.width - 2 * MARGIN);
    const fromRight = t.left + t.width / 2 > app.left + app.width / 2;
    let left = fromRight ? t.right - width : t.left;
    left = Math.max(app.left + MARGIN, Math.min(left, app.right - MARGIN - width));
    setPlace({
      left: left - app.left, width, maxHeight,
      top: (down ? t.bottom + GAP : t.top - GAP - height) - app.top,
      origin: `${fromRight ? "right" : "left"} ${down ? "top" : "bottom"}`,
    });
  }, [open, host, options.length]);

  // Once it is in place: the chosen option in view and focused. Closes on a tap outside, on scrolling the page and on resizing.
  useEffect(() => {
    if (!open || !place) return;
    const chosen = menu.current?.querySelector('[aria-selected="true"]') ?? menu.current?.querySelector("button");
    chosen?.focus({ preventScroll: true });
    chosen?.scrollIntoView({ block: "nearest" });
  }, [open, place === null]);
  useEffect(() => {
    if (!open) return;
    const root = trigger.current.getRootNode();
    const outside = (ev) => !menu.current?.contains(ev.target) && !trigger.current?.contains(ev.target) && close();
    const scrolled = (ev) => !menu.current?.contains(ev.target) && close();
    const resized = () => close();
    root.addEventListener("pointerdown", outside, true);
    root.addEventListener("scroll", scrolled, true);
    window.addEventListener("resize", resized);
    return () => {
      root.removeEventListener("pointerdown", outside, true);
      root.removeEventListener("scroll", scrolled, true);
      window.removeEventListener("resize", resized);
    };
  }, [open]);

  const choose = (o) => {
    close(true);
    if (!same(o.value, value)) onChange(o.value);
  };
  const onMenuKey = (ev) => {
    const items = [...menu.current.querySelectorAll("button")];
    const at = items.indexOf(document.activeElement) >= 0 ? items.indexOf(document.activeElement) : items.findIndex((x) => x === ev.target);
    const go = (i) => items[(i + items.length) % items.length]?.focus();
    if (ev.key === "ArrowDown") go(at + 1);
    else if (ev.key === "ArrowUp") go(at - 1);
    else if (ev.key === "Home") go(0);
    else if (ev.key === "End") go(items.length - 1);
    else if (ev.key === "Escape") close(true);
    else if (ev.key === "Tab") close();
    else return;
    ev.preventDefault();
    ev.stopPropagation();
  };

  return (
    <>
      <button
        ref={trigger} type="button" className={`select ${className}`} disabled={disabled}
        aria-haspopup="listbox" aria-expanded={open} aria-label={label ? `${label}: ${shown}` : undefined}
        onClick={() => (open ? close() : show())}
        onKeyDown={(ev) => {
          if (ev.key !== "ArrowDown" && ev.key !== "ArrowUp") return;
          ev.preventDefault();
          show();
        }}
      >
        <span className="select-value">{shown}</span>
        <CaretUpDown size={14} weight="bold" aria-hidden />
      </button>
      {open && host &&
        createPortal(
          <div
            ref={menu} role="listbox" aria-label={label} className={`select-menu ${place ? "is-placed" : ""}`}
            style={place ? { left: place.left, top: place.top, width: place.width, maxHeight: place.maxHeight, transformOrigin: place.origin } : undefined}
            onKeyDown={onMenuKey}
            onPointerDown={(ev) => ev.stopPropagation()}
            onClick={(ev) => ev.stopPropagation()}
          >
            {options.map((o, i) => {
              const selected = same(o.value, value);
              return (
                <Fragment key={o.value ?? ""}>
                {o.group && o.group !== options[i - 1]?.group && <div className="select-group" role="presentation">{o.group}</div>}
                <button type="button" role="option" aria-selected={selected} tabIndex={selected ? 0 : -1} className="select-option" onClick={() => choose(o)}>
                  <span>{o.label}</span>
                  {selected && <Check size={18} weight="bold" aria-hidden />}
                </button>
                </Fragment>
              );
            })}
          </div>,
          host,
        )}
    </>
  );
}
