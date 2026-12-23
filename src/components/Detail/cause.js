// Who or what caused a row of the activity list. The logbook of Home Assistant sends this along (`context_*`, `source`); we only put it into
// words. Nothing reported (someone used the button on the wall, a sensor measured something) = null: then nobody knows, and we say nothing.
const nameOf = (hass, id) => hass.states[id]?.attributes?.friendly_name || null;

// Id of an account -> name. Everyone can see which account belongs to a person; the other accounts only an administrator (`accounts`).
export function userNames(hass, accounts) {
  const names = new Map((accounts ?? []).map((u) => [u.id, u.name]));
  if (hass.user?.id) names.set(hass.user.id, hass.user.name);
  for (const e of Object.values(hass.states)) {
    if (e?.entity_id?.startsWith("person.") && e.attributes?.user_id) names.set(e.attributes.user_id, e.attributes.friendly_name || names.get(e.attributes.user_id));
  }
  return names;
}

const accountLists = new WeakMap(); // connection -> promise
export function loadAccounts(hass) {
  if (!hass.user?.is_admin || !hass.connection) return Promise.resolve(null);
  if (!accountLists.has(hass.connection)) {
    const list = Promise.resolve().then(() => hass.callWS({ type: "config/auth/list" })).then((l) => (Array.isArray(l) ? l.filter((u) => u?.id && u.name) : null));
    accountLists.set(hass.connection, list.catch(() => (accountLists.delete(hass.connection), null)));
  }
  return accountLists.get(hass.connection);
}

// What started an automation. Home Assistant describes that in fixed English phrases (core: homeassistant/triggers, sun/trigger.py). One we do
// not know is left out.
export function triggerText(hass, source) {
  const s = String(source ?? "");
  const [, kind, id] = /^(numeric state|state) of ([a-z_]+\.[a-z0-9_]+)$/.exec(s) ?? [];
  if (kind) return `omdat ${nameOf(hass, id) ?? id} ${kind === "state" ? "veranderde" : "een grens passeerde"}`;
  if (s.startsWith("sunset")) return "bij zonsondergang";
  if (s.startsWith("sunrise")) return "bij zonsopkomst";
  if (s.startsWith("time")) return "op een ingesteld tijdstip";
  if (s.startsWith("Home Assistant starting")) return "bij het starten van Home Assistant";
  if (s.startsWith("Home Assistant stopping")) return "bij het stoppen van Home Assistant";
  return null;
}

// row: a row of activityRows. ownId: the entity whose activity this is.
export function causeText(hass, row, ownId, names) {
  const c = row.cause ?? {};
  const user = c.user ? names.get(c.user) ?? "een ander account" : null;
  const run = { automation_triggered: "automatisering", script_started: "script" }[c.event];
  const name = run && ((c.entity && nameOf(hass, c.entity)) || c.name);
  const why = triggerText(hass, c.source);
  if (name) {
    if (user && !why) return `Door ${user}, via ${run} ${name}`;
    return `${run === "script" ? "Script" : "Automatisering"} ${name}${why ? `, ${why}` : ""}${user ? ` (door ${user})` : ""}`;
  }
  if (why) return why[0].toUpperCase() + why.slice(1) + (user ? ` (door ${user})` : "");
  if (user) return `Door ${user}`;
  if (c.event === "call_service") return "Via een opdracht in Home Assistant";
  if (c.state != null && c.entity) return c.entity === ownId ? null : `Omdat ${nameOf(hass, c.entity) ?? c.entity} veranderde`;
  return c.name ? `Via ${c.name}` : null; // HomeKit, Alexa...
}
