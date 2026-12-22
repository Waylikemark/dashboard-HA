import { useEffect, useState } from "react";

const NOTHING = { data: null, failed: false, loading: true };

// What to show for the request `key`. While it is under way the previous answer about the same subject stays (with `of`: what it was asked for),
// otherwise the sheet collapses for a moment and jumps. Never an answer about something else.
export function answerFor(state, key, subject) {
  if (state?.key === key) return { ...state, loading: false };
  return state?.data && state.subject === subject ? { ...state, loading: true } : NOTHING;
}

// Loads something from Home Assistant, again when `deps` changes.
export function useRemote(load, deps, subject, of) {
  const key = JSON.stringify(deps);
  const [state, setState] = useState(null);
  useEffect(() => {
    let current = true;
    load().then(
      (data) => current && setState({ key, subject, of, data, failed: false }),
      () => current && setState({ key, subject, of, data: null, failed: true }),
    );
    return () => { current = false; };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return answerFor(state, key, subject);
}
