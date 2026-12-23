import { describe, expect, it, vi } from "vitest";
import { activityRows } from "../src/components/Detail/history.js";
import { causeText, loadAccounts, userNames } from "../src/components/Detail/cause.js";

const hass = {
  user: { id: "me", name: "Demo" },
  states: Object.fromEntries([
    ["person.demo_a", { friendly_name: "Alex", user_id: "a" }], ["automation.demo", { friendly_name: "Avondlicht" }], ["binary_sensor.demo", { friendly_name: "Beweging gang" }],
  ].map(([entity_id, attributes]) => [entity_id, { entity_id, state: "on", attributes }])),
};
const cause = (row, own = "light.demo") => causeText(hass, activityRows([{ when: 100, state: "on", ...row }])[0], own, userNames(hass, null));
const automation = { context_event_type: "automation_triggered", context_entity_id: "automation.demo", context_name: "old name" };

describe("who or what did it", () => {
  it("says nothing when Home Assistant reports nothing", () => {
    expect(cause({})).toBe(null);
    expect(cause({ context_state: "on", context_entity_id: "light.demo" })).toBe(null); // itself
  });
  it("names a person, yourself, and admits it when the account is not known", () => {
    const by = (id) => cause({ context_event_type: "call_service", context_domain: "light", context_user_id: id });
    expect([by("a"), by("me"), by("x")]).toEqual(["Door Alex", "Door Demo", "Door een ander account"]);
    expect(by(undefined)).toBe("Via een opdracht in Home Assistant");
  });
  it("names the automation and what started it", () => {
    expect(cause(automation)).toBe("Automatisering Avondlicht");
    expect(cause({ ...automation, context_source: "state of binary_sensor.demo" })).toBe("Automatisering Avondlicht, omdat Beweging gang veranderde");
    expect(cause({ ...automation, context_source: "numeric state of sensor.gone" })).toBe("Automatisering Avondlicht, omdat sensor.gone een grens passeerde");
    expect(cause({ ...automation, context_source: "sunset with offset" })).toBe("Automatisering Avondlicht, bij zonsondergang");
    expect(cause({ ...automation, context_source: "time pattern" })).toBe("Automatisering Avondlicht, op een ingesteld tijdstip");
    expect(cause({ ...automation, context_source: "mqtt topic x/y" })).toBe("Automatisering Avondlicht"); // no English on the screen
  });
  it("a run that someone started, by hand or by changing something", () => {
    expect(cause({ ...automation, context_user_id: "a" })).toBe("Door Alex, via automatisering Avondlicht");
    expect(cause({ ...automation, context_user_id: "a", context_source: "state of binary_sensor.demo" })).toBe("Automatisering Avondlicht, omdat Beweging gang veranderde (door Alex)");
    expect(cause({ context_event_type: "script_started", context_name: "Film" })).toBe("Script Film");
  });
  it("another entity, or a link such as HomeKit", () => {
    expect(cause({ context_state: "on", context_entity_id: "binary_sensor.demo" })).toBe("Omdat Beweging gang veranderde");
    expect(cause({ context_event_type: "homekit_state_change", context_domain: "homekit", context_name: "HomeKit" })).toBe("Via HomeKit");
  });
  it("the row of an automation or script itself", () => {
    const row = { state: undefined, domain: "automation", message: "triggered by state of binary_sensor.demo", source: "state of binary_sensor.demo" };
    expect(activityRows([{ when: 1, ...row }])[0].message).toBe("Gestart");
    expect(cause(row, "automation.demo")).toBe("Omdat Beweging gang veranderde");
    expect(activityRows([{ when: 1, domain: "script", message: "started" }, { when: 2, domain: "script", message: "Eigen tekst" }]).map((x) => x.message)).toEqual(["Eigen tekst", "Gestart"]);
  });
  it("asks for the accounts only as an administrator, and once", async () => {
    const callWS = vi.fn(() => Promise.resolve([{ id: "x", name: "Tablet" }]));
    expect(await loadAccounts({ user: { is_admin: false }, connection: {}, callWS })).toBe(null);
    const admin = { ...hass, user: { id: "me", name: "Demo", is_admin: true }, connection: {}, callWS };
    await loadAccounts(admin);
    expect(userNames(admin, await loadAccounts(admin)).get("x")).toBe("Tablet");
    expect(callWS).toHaveBeenCalledTimes(1);
  });
});
