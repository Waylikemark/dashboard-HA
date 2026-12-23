// Demo home for `npm run dev` and the tests. Everything in it is made up.
import { DEMO_TABS } from "./demoLayout.js";

export const layout = { tabs: DEMO_TABS };
export const users = ["Alex", "Sam"]; // administrator, guest
export const leakSensor = "binary_sensor.demo_aquarium_water_sensor_water_leak"; // for ?alarm

const e = (entity_id, state, attributes = {}, reg = {}) => ({ entity_id, state, attributes, reg, last_changed: inMinutes(-95), last_updated: inMinutes(-3) });

const CT = { supported_color_modes: ["color_temp"], color_mode: "color_temp", min_color_temp_kelvin: 2200, max_color_temp_kelvin: 6500 };
const COLOR = { supported_color_modes: ["color_temp", "hs"], min_color_temp_kelvin: 2000, max_color_temp_kelvin: 6500 };
const DIM = { supported_color_modes: ["brightness"], color_mode: "brightness" };
const COVER = { supported_features: 15 };
const ONOFF = { supported_color_modes: ["onoff"], color_mode: "onoff" };

function inMinutes(min) {
  return new Date(Date.now() + min * 60000).toISOString();
}
const W = { area_id: "woonkamer" }, K = { area_id: "keuken" }, S = { area_id: "slaapkamer" }, B = { area_id: "bijkeuken" };
const TEMP = { device_class: "temperature", unit_of_measurement: "°C" };
const HOURS = { unit_of_measurement: "h" };

const LIST = [
  // Living room
  e("climate.demo_woonkamer", "heat", { friendly_name: "Woonkamer", current_temperature: 20.4, temperature: 19.5, hvac_modes: ["off", "heat"], hvac_action: "idle", min_temp: 7, max_temp: 30, target_temp_step: 0.5 }, W),
  e("light.demo_hanglamp", "on", { friendly_name: "Hanglamp", brightness: 153, color_temp_kelvin: 2700, ...CT }, W),
  e("light.demo_staande_lamp", "off", { friendly_name: "Staande lamp", ...ONOFF }, W),
  e("light.demo_hoeklamp", "on", { friendly_name: "Hoeklamp", brightness: 110, ...DIM }, W),
  e("light.demo_tv_meubel", "off", { friendly_name: "TV-meubel", ...COLOR, effect_list: ["Kaars", "Haardvuur", "Regenboog"] }, W),
  e("light.demo_tafellamp", "off", { friendly_name: "Tafellamp", ...DIM }, W),
  e("light.demo_dressoirkast", "off", { friendly_name: "Dressoirkast", ...ONOFF }, W),
  e("light.demo_kerstboom", "on", { friendly_name: "Kerstboom", ...ONOFF }, W),
  e("cover.demo_woonkamer", "open", { friendly_name: "Rolluiken woonkamer", current_position: 100, ...COVER }, W),
  e("cover.demo_woonkamer_1", "open", { friendly_name: "Rolluik 1", current_position: 100, ...COVER }, W),
  e("cover.demo_woonkamer_2", "open", { friendly_name: "Rolluik 2", current_position: 100, ...COVER }, W),
  e("cover.demo_woonkamer_3", "open", { friendly_name: "Rolluik 3", current_position: 100, ...COVER }, W),
  e("cover.demo_zonwering", "open", { friendly_name: "Luifel", device_class: "awning", current_position: 60, ...COVER }, W),
  e("input_boolean.demo_rolluik_auto", "on", { friendly_name: "Rolluiken automatisch" }, W),
  e("media_player.demo_woonkamer", "playing", { friendly_name: "Woonkamer", media_title: "Strawberry Swing", media_artist: "Coldplay", volume_level: 0.35, supported_features: 4 | 32 | 1 | 16384 }, W),
  // Streaming box (Apple TV): media player, remote and keyboard sensor share one device.
  e("media_player.demo_apple_tv", "paused", { friendly_name: "Apple TV", media_title: "Severance", media_artist: "Apple TV+", app_name: "TV", source_list: ["TV", "Netflix", "YouTube", "Disney+", "Videoland", "Muziek"], supported_features: 1 | 16 | 32 | 128 | 256 | 1024 | 2048 | 16384 }, { ...W, device_id: "demo_apple_tv" }),
  e("remote.demo_apple_tv", "on", { friendly_name: "Apple TV" }, { ...W, device_id: "demo_apple_tv" }),
  e("binary_sensor.demo_apple_tv_keyboard_focused", "off", { friendly_name: "Apple TV toetsenbord" }, { ...W, device_id: "demo_apple_tv" }),
  // Aquarium
  e("sensor.demo_aquarium_pomp_temperature", "25.1", { friendly_name: "Aquarium temperatuur", ...TEMP }),
  e("switch.demo_aquarium_pomp", "on", { friendly_name: "Aquarium pomp" }, W),
  e("sensor.demo_aquarium_heater_power", "98.4", { friendly_name: "Aquarium verwarming vermogen", device_class: "power", unit_of_measurement: "W" }, W),
  e("switch.demo_aquarium_heater", "on", { friendly_name: "Aquarium verwarming" }, W),
  e("binary_sensor.demo_aquarium_water_sensor_water_leak", "off", { friendly_name: "Aquarium lekkage", device_class: "moisture" }, W),
  e("switch.demo_co2_diffuser", "off", { friendly_name: "CO₂-diffuser", assumed_state: true }, W),
  // Kitchen
  e("light.demo_keukenkastjes", "on", { friendly_name: "Keukenkastjes", brightness: 204, ...DIM }, K),
  e("switch.demo_vaatwasser_power", "on", { friendly_name: "Vaatwasser" }, K),
  e("sensor.demo_vaatwasser_program_finish_time", inMinutes(85), { friendly_name: "Vaatwasser klaar", device_class: "timestamp" }, K),
  e("switch.demo_oven_power", "on", { friendly_name: "Oven" }, K),
  e("sensor.demo_oven_operation_state", "run", { friendly_name: "Oven status" }, K),
  e("sensor.demo_oven_program_finish_time", inMinutes(24), { friendly_name: "Oven klaar", device_class: "timestamp" }, K),
  e("sensor.demo_oven_huidige_temperatuur_in_de_oven", "178", { friendly_name: "Temperatuur in de oven", unit_of_measurement: "°C" }, K),
  e("button.demo_oven_pauzeer_programma", "unknown", { friendly_name: "Oven pauzeren" }, K),
  e("button.demo_oven_stop_programma", "unknown", { friendly_name: "Oven stoppen" }, K),
  e("button.demo_oven_vervolg_programma", "unknown", { friendly_name: "Oven hervatten" }, K),
  // Bedroom
  e("light.demo_slaapkamer", "off", { friendly_name: "Slaapkamer lamp", ...CT }, S),
  e("light.demo_kledingkast", "off", { friendly_name: "Kledingkast", ...ONOFF }, S),
  e("cover.demo_slaapkamer", "closed", { friendly_name: "Slaapkamer rolluik", current_position: 0, ...COVER }, S),
  e("input_button.demo_airco_stand", "unknown", { friendly_name: "Airco stand" }, S),
  e("sensor.demo_buiten_temperature", "6.2", { friendly_name: "Buitentemperatuur", state_class: "measurement", ...TEMP }),
  e("sensor.demo_sensor_slaapkamer_temperature", "18.9", { friendly_name: "Slaapkamer temperatuur", ...TEMP }, S),
  // Utility room
  e("switch.demo_wasmachine_power", "off", { friendly_name: "Wasmachine" }, B),
  e("sensor.demo_wasmachine_program_finish_time", "unknown", { friendly_name: "Wasmachine klaar", device_class: "timestamp" }, B),
  e("switch.demo_droger_power", "on", { friendly_name: "Droger" }, B),
  e("sensor.demo_droger_program_finish_time", inMinutes(42), { friendly_name: "Droger klaar", device_class: "timestamp" }, B),
  e("binary_sensor.demo_rookmelder_bijkeuken_smoke", "off", { friendly_name: "Rookmelder bijkeuken", device_class: "smoke" }, B),
  // House
  e("binary_sensor.demo_rookmelder_gang_smoke", "off", { friendly_name: "Rookmelder gang", device_class: "smoke" }),
  e("sensor.demo_afval_vandaag", "Geen", { friendly_name: "Afval vandaag" }),
  e("sensor.demo_afval_morgen", "GFT", { friendly_name: "Afval morgen" }),
  e("sensor.demo_home_assistant_status", "online", { friendly_name: "Home Assistant" }),
  e("sensor.demo_server_status", "up", { friendly_name: "Server", device_class: "enum", options: ["down", "pending", "maintenance", "up"] }),
  e("script.demo_garagepoort", "off", { friendly_name: "Garagepoort" }),
  e("person.demo_alex", "home", { friendly_name: "Alex", user_id: "demo-admin", latitude: 52.3731, longitude: 4.8926, gps_accuracy: 15 }),
  e("person.demo_sam", "not_home", { friendly_name: "Sam", latitude: 52.0907, longitude: 5.1214, gps_accuracy: 180 }),
  // Vacuum
  e("vacuum.demo_robotstofzuiger", "docked", { friendly_name: "Robotstofzuiger", supported_features: 8192 | 4 | 8 | 16 }),
  e("sensor.demo_robotstofzuiger_filter_time_left", "92", { friendly_name: "Filter", ...HOURS }),
  e("sensor.demo_robotstofzuiger_side_brush_time_left", "41", { friendly_name: "Zijborstel", ...HOURS }),
  e("sensor.demo_robotstofzuiger_main_brush_time_left", "188", { friendly_name: "Hoofdborstel", ...HOURS }),
  e("sensor.demo_robotstofzuiger_mop_time_left", "12", { friendly_name: "Dweil", ...HOURS }),
  e("select.demo_robotstofzuiger_clean_mode", "Zuigen", { friendly_name: "Poetsmodus", options: ["Zuigen", "Dweilen", "Zuigen en dweilen"] }),
  e("select.demo_robotstofzuiger_suction_mode", "Normaal", { friendly_name: "Zuigkracht", options: ["Stil", "Normaal", "Sterk"] }),
  e("select.demo_robotstofzuiger_water_output_level", "Midden", { friendly_name: "Waterniveau", options: ["Laag", "Midden", "Hoog"] }),
  e("input_select.demo_stofzuiger_gebied", "Alles", { friendly_name: "Gebied", options: ["Alles", "Keuken", "Woonkamer"] }),
  e("script.demo_robotstofzuiger_start", "off", { friendly_name: "Stofzuiger starten" }),
  e("script.demo_stofzuiger_naar_keuken", "off", { friendly_name: "Stofzuiger naar keuken" }),
  // Other
  e("weather.demo_thuis", "partlycloudy", { friendly_name: "Thuis", temperature: 6.2, humidity: 82, wind_speed: 14, temperature_unit: "°C", wind_speed_unit: "km/h" }),
  e("scene.demo_film", "2026-11-30T20:15:00+00:00", { friendly_name: "Film kijken" }, W),
];

export const areas = Object.fromEntries(
  ["woonkamer", "keuken", "slaapkamer", "bijkeuken"].map((id) => [
    id,
    { area_id: id, name: id.charAt(0).toUpperCase() + id.slice(1) },
  ])
);
export const devices = {};
export const entities = Object.fromEntries(LIST.map((x) => [x.entity_id, { entity_id: x.entity_id, ...x.reg }]));

// What the scenes do in test mode.
export const SCENES = {
  "scene.demo_film": { "light.demo_hanglamp": { state: "on", brightness: 40, color_temp_kelvin: 2200 }, "light.demo_hoeklamp": { state: "off" }, "cover.demo_woonkamer": { state: "closed", current_position: 0 } },
};

export const initialStates = Object.fromEntries(
  LIST.map(({ reg, ...x }) => [
    x.entity_id,
    SCENES[x.entity_id] ? { ...x, attributes: { ...x.attributes, entity_id: Object.keys(SCENES[x.entity_id]) } } : x,
  ])
);
