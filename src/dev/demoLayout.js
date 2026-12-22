// The layout of the demo home (what the fields mean: settings/defaultLayout.js).
const t = (entity, name, more = {}) => ({ id: entity, entity, ...(name && { name }), ...more });
const whileOvenRuns = { showIf: { entity: "sensor.demo_oven_operation_state", state: "run" } };
const whileOvenPaused = { showIf: { entity: "sensor.demo_oven_operation_state", state: "pause" } };

export const DEMO_TABS = [
  {
    id: "home", name: "Thuis", icon: "house",
    groups: [
      { id: "climate", name: "Klimaat", tiles: [t("climate.demo_woonkamer", "Woonkamer")] },
      {
        id: "safety", name: "Veiligheid",
        tiles: [
          t("binary_sensor.demo_rookmelder_gang_smoke", "Rookmelder gang", { icon: "fire" }),
          t("binary_sensor.demo_rookmelder_bijkeuken_smoke", "Rookmelder bijkeuken", { icon: "fire" }),
        ],
      },
      {
        id: "trash", name: "Afval en garage",
        tiles: [
          t("sensor.demo_afval_vandaag", "Vandaag", { icon: "trash" }),
          t("sensor.demo_afval_morgen", "Morgen", { icon: "trash" }),
          t("script.demo_garagepoort", "Garagepoort", { icon: "garage", columns: 12 }),
        ],
      },
      { id: "weather", name: "Weer", tiles: [t("sensor.demo_buiten_temperature", "Buiten", { icon: "thermometer", columns: 12, rows: 2, graphHours: 12 })] },
      { id: "system", name: "Systeem", tiles: [t("sensor.demo_home_assistant_status", "Home Assistant", { icon: "server", columns: 12 }), t("sensor.demo_server_status", "Server", { icon: "server", columns: 12 })] },
    ],
  },
  {
    id: "living-room", name: "Woonkamer", icon: "couch",
    groups: [
      {
        id: "light", name: "Licht",
        tiles: [
          t("light.demo_hanglamp"),
          t("light.demo_tafellamp", undefined, { columns: 12, rows: 1, inline: true, controls: ["brightness"] }),
          t("light.demo_hoeklamp", undefined, { rows: 2 }),
          t("light.demo_tv_meubel", undefined, { columns: 12, rows: 1, inline: true, controls: ["swatches"] }),
          t("light.demo_staande_lamp"),
          t("light.demo_dressoirkast"),
          t("light.demo_kerstboom", undefined, { icon: "tree" }),
        ],
      },
      {
        id: "covers", name: "Rolluiken",
        tiles: [
          { id: "windows", name: "Ramen", members: [t("cover.demo_woonkamer_1"), t("cover.demo_woonkamer_2"), t("cover.demo_woonkamer_3")] },
          t("cover.demo_zonwering", "Luifel"),
          t("input_boolean.demo_rolluik_auto", "Automatisch", { columns: 12, icon: "clock" }),
        ],
      },
      { id: "music", name: "Muziek", tiles: [t("media_player.demo_woonkamer"), t("media_player.demo_apple_tv")] },
      {
        id: "aquarium", name: "Aquarium",
        tiles: [
          t("sensor.demo_aquarium_pomp_temperature", "Temperatuur"),
          t("binary_sensor.demo_aquarium_water_sensor_water_leak", "Lekkage"),
          t("switch.demo_aquarium_pomp", "Pomp", { icon: "fish" }),
          t("switch.demo_aquarium_heater", "Verwarming", { icon: "thermometer" }),
          t("sensor.demo_aquarium_heater_power", "Vermogen"),
          t("switch.demo_co2_diffuser", "CO₂", { icon: "plant" }),
        ],
      },
    ],
  },
  {
    id: "kitchen", name: "Keuken", icon: "kitchen",
    groups: [
      { id: "light", name: "Licht", tiles: [t("light.demo_keukenkastjes", undefined, { columns: 12 })] },
      {
        id: "appliances", name: "Apparaten",
        tiles: [
          { id: "dishwasher", heading: "Vaatwasser", sub: true },
          t("switch.demo_vaatwasser_power", "Vaatwasser", { icon: "drop" }), t("sensor.demo_vaatwasser_program_finish_time", "Klaar"),
          { id: "oven", heading: "Oven", sub: true },
          t("switch.demo_oven_power", "Oven", { icon: "kitchen" }),
          t("sensor.demo_oven_program_finish_time", "Klaar", whileOvenRuns),
          t("sensor.demo_oven_huidige_temperatuur_in_de_oven", "Temperatuur", { ...whileOvenRuns, icon: "thermometer" }),
          t("button.demo_oven_pauzeer_programma", "Pauzeer", { ...whileOvenRuns, icon: "pause" }),
          t("button.demo_oven_stop_programma", "Stop", { ...whileOvenRuns, icon: "stop" }),
          t("button.demo_oven_vervolg_programma", "Hervat", { ...whileOvenPaused, icon: "play" }),
        ],
      },
    ],
  },
  {
    id: "bedroom", name: "Slaapkamer", icon: "bed",
    groups: [
      {
        id: "bedroom", name: "Licht en klimaat",
        tiles: [
          t("light.demo_slaapkamer"), t("light.demo_kledingkast"),
          t("sensor.demo_sensor_slaapkamer_temperature", "Temperatuur"),
          t("input_button.demo_airco_stand", "Airco stand", { icon: "fan" }),
        ],
      },
      { id: "cover", name: "Rolluik", tiles: [t("cover.demo_slaapkamer", "Rolluik")] },
    ],
  },
  {
    id: "utility-room", name: "Bijkeuken", icon: "washer",
    groups: [
      {
        id: "washer", name: "Wasmachine",
        tiles: [t("switch.demo_wasmachine_power", "Wasmachine", { icon: "washer" }), t("sensor.demo_wasmachine_program_finish_time", "Klaar")],
      },
      {
        id: "dryer", name: "Droger",
        tiles: [t("switch.demo_droger_power", "Droger", { icon: "wind" }), t("sensor.demo_droger_program_finish_time", "Klaar")],
      },
    ],
  },
  {
    id: "vacuum", name: "Stofzuiger", icon: "robot",
    groups: [
      {
        id: "robot", name: "Robotstofzuiger",
        tiles: [
          t("vacuum.demo_robotstofzuiger", "Stofzuiger"),
          t("script.demo_robotstofzuiger_start", "Start", { icon: "play" }),
          t("script.demo_stofzuiger_naar_keuken", "Naar keuken", { icon: "kitchen" }),
        ],
      },
      {
        id: "settings", name: "Instellingen",
        tiles: [
          t("input_select.demo_stofzuiger_gebied", "Gebied", { icon: "map" }),
          t("select.demo_robotstofzuiger_clean_mode", "Poetsmodus", { icon: "broom" }),
          t("select.demo_robotstofzuiger_suction_mode", "Zuigkracht", { icon: "wind" }),
          t("select.demo_robotstofzuiger_water_output_level", "Waterniveau", { icon: "drop" }),
        ],
      },
      {
        id: "maintenance", name: "Onderhoud",
        tiles: [
          t("sensor.demo_robotstofzuiger_filter_time_left", "Filter", { icon: "clock" }),
          t("sensor.demo_robotstofzuiger_side_brush_time_left", "Zijborstel", { icon: "clock" }),
          t("sensor.demo_robotstofzuiger_main_brush_time_left", "Hoofdborstel", { icon: "clock" }),
          t("sensor.demo_robotstofzuiger_mop_time_left", "Dweil", { icon: "clock" }),
        ],
      },
    ],
  },
  {
    id: "f1", name: "F1", icon: "race-car",
    groups: [
      { id: "weekend", name: "", tiles: [
        { id: "race-control", f1: "race_control", when: "live" }, { id: "investigations", f1: "investigations", when: "live" }, { id: "delay", f1: "delay", when: "live" },
        { id: "next-race", f1: "next_race" }, { id: "documents", f1: "documents", top: 3 },
      ] },
      { id: "standings", name: "", tiles: [{ id: "drivers", f1: "standings" }, { id: "teams", f1: "standings", teams: true, top: 3 }] },
    ],
  },
];
