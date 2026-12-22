import { useLayoutEffect, useRef } from "react";

// Text that slides to its end and back when it does not fit in the element around it (which hides what sticks out and allows for one
// or more lines). It only does that when needed, and not for people who asked their device for less motion.
export default function RunningText({ text }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const box = ref.current.parentElement;
    const measure = () => {
      box.classList.remove("is-running");
      const fits = box.scrollHeight <= box.clientHeight + 1 && box.scrollWidth <= box.clientWidth + 1;
      if (fits || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
      box.classList.add("is-running");
      const shift = box.clientWidth - ref.current.offsetWidth;
      box.style.setProperty("--shift", `${shift}px`);
      box.style.setProperty("--time", `${(5 - shift / 20).toFixed(1)}s`);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(box.parentElement);
    return () => {
      observer.disconnect();
      box.classList.remove("is-running");
    };
  }, [text]);
  return <span ref={ref} className="running-text">{text}</span>;
}
