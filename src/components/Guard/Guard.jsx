import { Component } from "react";

export const PROBLEM = "Kan niet getoond worden";
const RETRY_MS = 30_000;

// Keeps a mistake in one part (a tile, a page) from taking the whole dashboard with it: React removes everything up to the nearest Guard.
// fallback: what to show instead (element, or a function that receives { retry }). watch: tries again as soon as one of these changes,
// for example the entity of a tile; and every half minute, for what we cannot watch.
export default class Guard extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  retry = () => {
    clearTimeout(this.timer);
    this.setState({ failed: false });
  };
  componentDidCatch(error) {
    console.error(`Could not show ${this.props.name ?? "a part of the dashboard"}`, error);
    clearTimeout(this.timer);
    this.timer = setTimeout(this.retry, RETRY_MS);
  }
  componentDidUpdate(before) {
    const { watch = [] } = this.props;
    if (this.state.failed && watch.some((x, i) => x !== before.watch?.[i])) this.retry();
  }
  componentWillUnmount() {
    clearTimeout(this.timer);
  }
  render() {
    if (!this.state.failed) return this.props.children;
    const { fallback = null } = this.props;
    return typeof fallback === "function" ? fallback({ retry: this.retry }) : fallback;
  }
}

// Instead of the detail sheet.
export function SheetProblem({ close }) {
  return (
    <div className="guard-sheet" role="alert">
      <span>Dit blad {PROBLEM.toLowerCase()}.</span>
      <button type="button" onClick={close}>Sluiten</button>
    </div>
  );
}

// Instead of everything, also when our own styles are not there: so with its own.
export function AppProblem({ retry }) {
  const button = { minHeight: 44, padding: "0 18px", border: 0, borderRadius: 22, background: "#007aff", color: "#fff", font: "inherit", fontWeight: 600 };
  return (
    <div role="alert" lang="nl" style={{ minHeight: "100%", boxSizing: "border-box", display: "grid", placeContent: "center", justifyItems: "center", gap: 16, padding: 24, textAlign: "center", font: "17px system-ui, sans-serif", color: "var(--primary-text-color, #888)" }}>
      <span>Het dashboard {PROBLEM.toLowerCase()}. Home Assistant zelf werkt gewoon door.</span>
      <button type="button" style={button} onClick={retry}>Probeer opnieuw</button>
    </div>
  );
}
