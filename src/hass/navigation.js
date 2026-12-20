import { useHass } from "./HassContext.jsx";

// Home Assistant gives the panel a `route`, for example { prefix: "/calm", path: "/tab/kitchen" }.
// Navigating this way makes the back button and direct links work too.

export function useRoute() {
  const { route } = useHass();
  const path = route?.path ?? "";
  return {
    prefix: route?.prefix ?? "",
    path,
    segments: path.split("/").filter(Boolean).map(decodeURIComponent),
  };
}

// Navigate within the dashboard: navigate("/tab/kitchen").
export function useNavigate() {
  const { prefix } = useRoute();
  return (subpath, options) => navigateTo(prefix + subpath, options);
}

// Navigate to any page of Home Assistant: navigateTo("/config").
// Steps within the dashboard get a mark in the history, so "back" knows
// whether the previous page is ours too.
export function navigateTo(path, { replace = false } = {}) {
  const url = path || "/";
  if (replace) history.replaceState(history.state, "", url);
  else history.pushState({ calmDashboard: true }, "", url);
  window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace } }));
}

// Back, like the back button in iOS: one step back in the history if we navigated
// here ourselves, otherwise (after a direct link, say) to the parent page.
// parent can also be passed when calling: goBack("/settings").
export function useGoBack(parent = "") {
  const navigate = useNavigate();
  return (to = parent) => {
    if (history.state?.calmDashboard) history.back();
    else navigate(typeof to === "string" ? to : parent, { replace: true });
  };
}
