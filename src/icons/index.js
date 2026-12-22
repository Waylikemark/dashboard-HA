// All icons come from Phosphor Icons (MIT license, free to use): https://phosphoricons.com
// "regular" for off/inactive, "fill" for on/active (like iOS).
import {
  Armchair, Baby, Barbell, Bathtub, Bed, Bell, BookOpen, Broom, Car, Clock, Cloud, CloudFog, CloudLightning, CloudRain,
  CloudSnow, CloudSun, CookingPot, Couch, Desk, Door, Drop, Fan, Fire, Fish, FlagCheckered, ForkKnife, GameController, Garage, Gauge,
  HardDrives, House, Lightning, Lock, MapTrifold, MoonStars, MusicNotes, Pause, Plant, Play, Plug, Power,
  Robot, Rows, SpeakerHifi, Sparkle, SquaresFour, Stairs, Stop, Sun, Television, Thermometer, Toilet, Trash, TreeEvergreen,
  User, WashingMachine, Wind,
} from "@phosphor-icons/react";
import { Helmet, RaceCar } from "./race.jsx";
import { Awning, Curtain, Gate, WindowPane } from "./covers.jsx";
import { Streamer } from "./media.jsx";
import { Cathedral, Cuypershuis, Munsterkerk, Skyline, TownHall } from "./roermond.jsx";
import { coverKindOf } from "../hass/covers.js";
import { STREAMER_NAME } from "../hass/appletv.js";
import { PendantLamp, LedStrip, Bulb, CeilingLamp, RingLamp, Spot, TableLamp, FloorLamp, lampIcon } from "./lamps.jsx";

// Icons to choose from for a tab or tile. The id is stored: do not change it.
export const ICONS = [
  ["house", "Huis", House], ["couch", "Bank", Couch], ["armchair", "Stoel", Armchair], ["tv", "Tv", Television],
  ["kitchen", "Keuken", CookingPot], ["food", "Eten", ForkKnife], ["bed", "Bed", Bed], ["baby", "Baby", Baby],
  ["bath", "Bad", Bathtub], ["toilet", "Toilet", Toilet], ["washer", "Wasmachine", WashingMachine], ["desk", "Bureau", Desk],
  ["book", "Boeken", BookOpen], ["game", "Spelletjes", GameController], ["sport", "Sport", Barbell], ["door", "Deur", Door],
  ["stairs", "Trap", Stairs], ["garage", "Garage", Garage], ["car", "Auto", Car], ["race", "Finishvlag", FlagCheckered], ["race-car", "Raceauto", RaceCar], ["helmet", "Racehelm", Helmet], ["plant", "Plant", Plant],
  ["tree", "Boom", TreeEvergreen], ["lamp", "Lamp", Bulb], ["floor-lamp", "Vloerlamp", FloorLamp],
  ["table-lamp", "Tafellamp", TableLamp], ["pendant-lamp", "Hanglamp", PendantLamp], ["ring-lamp", "Ringlamp", RingLamp],
  ["ceiling-lamp", "Plafondlamp", CeilingLamp], ["spot", "Spot", Spot], ["led-strip", "Ledstrip", LedStrip],
  ["plug", "Stekker", Plug], ["shutter", "Rolluik", Rows], ["awning", "Luifel", Awning], ["curtain", "Gordijn", Curtain], ["fan", "Ventilator", Fan],
  ["thermometer", "Thermometer", Thermometer], ["fire", "Vuur", Fire], ["drop", "Druppel", Drop], ["wind", "Wind", Wind],
  ["sun", "Zon", Sun], ["lightning", "Stroom", Lightning], ["gauge", "Meter", Gauge], ["clock", "Klok", Clock],
  ["bell", "Bel", Bell], ["lock", "Slot", Lock], ["trash", "Afval", Trash], ["fish", "Vis", Fish], ["robot", "Robot", Robot],
  ["broom", "Bezem", Broom], ["map", "Plattegrond", MapTrifold],
  ["skyline-roermond", "Roermond", Skyline], ["munsterkerk", "Munsterkerk", Munsterkerk], ["cathedral", "Kathedraal", Cathedral],
  ["cuypershuis", "Cuypershuis", Cuypershuis], ["town-hall", "Stadhuis", TownHall], ["music", "Muziek", MusicNotes],
  ["speaker", "Speaker", SpeakerHifi], ["streamer", "Streamer", Streamer], ["person", "Persoon", User], ["server", "Server", HardDrives],
  ["play", "Start", Play], ["pause", "Pauze", Pause], ["stop", "Stop", Stop], ["power", "Aan/uit", Power],
  ["star", "Scène", Sparkle], ["squares", "Overig", SquaresFour],
].map(([id, label, icon]) => ({ id, label, icon }));

const BY_ID = new Map(ICONS.map((i) => [i.id, i.icon]));
export const iconById = (id) => BY_ID.get(id);

const DOMAIN = {
  switch: Plug, fan: Fan, cover: Rows, media_player: MusicNotes, climate: Thermometer, vacuum: Robot,
  script: Play, scene: Sparkle, button: Power, input_button: Power, input_boolean: Power, automation: Clock, person: User,
  lock: Lock, weather: CloudSun,
};
const COVER_ICON = { shutter: Rows, awning: Awning, curtain: Curtain, garage: Garage, gate: Gate, door: Door, window: WindowPane };
const DEVICE_CLASS = {
  temperature: Thermometer, humidity: Drop, moisture: Drop, power: Lightning, energy: Lightning, timestamp: Clock,
  smoke: Fire, gas: Fire, door: Door, window: Door, garage_door: Garage,
};

// A media player that is a streaming box (Apple TV and similar), recognised by its name.

// Icon for an entity: your own choice, otherwise based on the type of device.
// Lamps get an icon that matches their name (floor lamp, table lamp, LED strip…).
export const entityIcon = (entityId, e, selected, name, coverType) =>
  BY_ID.get(selected) ?? (entityId.startsWith("cover.") ? COVER_ICON[coverKindOf(e, coverType)] : null) ?? (entityId.startsWith("light.") ? lampIcon(`${name ?? ""} ${e?.attributes.friendly_name ?? ""} ${entityId}`) : null) ?? (entityId.startsWith("media_player.") && STREAMER_NAME.test(`${name ?? ""} ${e?.attributes.friendly_name ?? ""} ${entityId}`) ? Streamer : null) ?? DEVICE_CLASS[e?.attributes.device_class] ?? DOMAIN[entityId.split(".")[0]] ?? Gauge;

const WEATHER = {
  "clear-night": MoonStars, cloudy: Cloud, fog: CloudFog, hail: CloudSnow, lightning: CloudLightning,
  "lightning-rainy": CloudLightning, partlycloudy: CloudSun, pouring: CloudRain, rainy: CloudRain, snowy: CloudSnow,
  "snowy-rainy": CloudSnow, sunny: Sun, windy: Wind, "windy-variant": Wind,
};
export const weatherIcon = (condition) => WEATHER[condition] ?? CloudSun;
