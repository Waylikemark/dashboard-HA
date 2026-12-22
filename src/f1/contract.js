// Everything this dashboard uses of F1 Sensor (https://github.com/Nicxe/f1_sensor), in one place. New versions are compared with this
// list, so keep it complete: a dataset or field that is used but not listed here can break without anyone noticing.
//
// WebSocket commands (docs/reference/card-data-api.md there):
//   f1_sensor/entities         -> [{ entry_id, data_api: { protocol_version, supported } }]
//   f1_sensor/data/subscribe   -> envelopes { protocol_version, entry_id, dataset, generation, revision, status, reason, payload: { state, attributes } }
//                                 status: ready | stale | loading | unavailable | blocked | unsupported | closed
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
};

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
