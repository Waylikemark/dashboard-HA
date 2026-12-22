// Everything this dashboard uses of F1 Sensor (https://github.com/Nicxe/f1_sensor), in one place. New versions are compared with this
// list, so keep it complete: a dataset or field that is used but not listed here can break without anyone noticing.
//
// WebSocket commands (docs/reference/card-data-api.md there):
//   f1_sensor/entities         -> [{ entry_id, entities: { <key>: entity_id }, data_api: { protocol_version, supported } }]
//   f1_sensor/data/subscribe   -> envelopes { protocol_version, entry_id, dataset, generation, revision, status, reason, payload: { state, attributes } }
//                                 status: ready | stale | loading | unavailable | blocked | unsupported | closed
//   f1_sensor/race_control_log/get { entry_id }  -> { items: [{ event_id, utc, category, flag, message }], status? } (newest first; status "blocked" = no spoilers)
//   f1_sensor/events/subscribe { protocol_version, event_type, entry_id }  -> { data } or { status: "closed" }, for the two EVENTS below
export const DOMAIN = "f1_sensor";
export const PROTOCOL = 1;
export const MINIMUM_VERSION = "6.1.0"; // the first release with this connection
export const CHECKED_VERSION = "6.3.2"; // the release this list was last compared with

// The fields that are read. "required": without them the block cannot work, so then it says so instead of showing something wrong.
export const DATASETS = {
  next_race: {
    required: ["race_name", "race_start_utc", "race_date"],
    optional: [
      "circuit_name", "circuit_locality", "circuit_country", "country_code", "race_start_estimated",
      "first_practice_start_utc", "first_practice_date", "second_practice_start_utc", "second_practice_date",
      "third_practice_start_utc", "third_practice_date", "sprint_qualifying_start_utc", "sprint_qualifying_date",
      "sprint_start_utc", "sprint_date", "qualifying_start_utc", "qualifying_date",
    ],
  },
  // driver_standings: [{ position, points, Driver: { driverId, givenName, familyName }, Constructors: [{ constructorId, name }] }]
  driver_standings: { required: ["driver_standings"], optional: ["season", "round"] },
  // constructor_standings: [{ position, points, Constructor: { constructorId, name } }]
  constructor_standings: { required: ["constructor_standings"], optional: ["season", "round"] },

  // Only during a session (from about an hour before to at least a quarter of an hour after it); outside it: unavailable or loading.
  // state: pre | live | suspended | break | finished | finalised | ended
  session_status: { required: [], optional: [] },
  // state: Practice 1 | Practice 2 | Practice 3 | Qualifying | Sprint Qualifying | Sprint | Race
  current_session: { required: [], optional: [] },
  // state: CLEAR | YELLOW | VSC | SC | RED
  track_status: { required: [], optional: [] },
  // noted, under_investigation, no_further_action: [{ utc, lap, drivers: [tla], location, reason, after_race? }]
  // penalties: [{ utc, lap, driver: tla, penalty, reason }]
  investigations: { required: ["noted", "under_investigation", "penalties"], optional: ["no_further_action"] },
  // documents: [{ name, url, published }] (oldest or newest first, that differs)   race: { race_name }
  fia_documents: { required: ["documents"], optional: ["race"] },
  // drivers: [{ tla, last_name, team_color }]
  driver_list: { required: ["drivers"], optional: [] },
};

// New race control message ({ entry_id, log_item }, same form as in the log), and "the log was cleared" ({ entry_id }).
export const EVENTS = { message: `${DOMAIN}_race_control_data`, reset: `${DOMAIN}_race_control_log_reset_event` };

// Entities for the delay of the live data: these are operated, so they go through Home Assistant itself. The keys are those of
// f1_sensor/entities, because the names differ per installation.
//   delay: number (seconds, 0-300)   reference: select, options with "session" and "lap" in the text   match: button
//   calibration: switch, attributes mode (idle | waiting | running), idle_reason, last_result { seconds }, recorded_lap, elapsed
export const ENTITIES = { delay: "live_delay_number", calibration: "delay_calibration_switch", reference: "live_delay_reference", match: "delay_calibration_match" };

// Is F1 Sensor there at all? (components: the list of loaded integrations that Home Assistant itself passes on)
export const hasF1 = (hass) => Boolean(hass.config?.components?.includes(DOMAIN));

// No attributes at all means "nothing known yet"; some attributes without the required ones means the format has changed.
export function fits(dataset, attributes) {
  const keys = Object.keys(attributes ?? {});
  return !keys.length || DATASETS[dataset].required.every((k) => keys.includes(k));
}

// -1, 0 or 1. A beta counts as its release (7.0.0-beta.3 = 7.0.0): it already contains the changes.
export function compareVersions(a, b) {
  const [x, y] = [a, b].map((v) => String(v).split("-")[0].split(".").map(Number));
  for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return Math.sign((x[i] || 0) - (y[i] || 0));
  return 0;
}
