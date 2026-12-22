// Invented data for the small examples in "Toevoegen", in the form of F1 Sensor.
const at = (minute) => `2026-01-01T14:${minute}:00Z`;
export const messages = [
  { event_id: "3", utc: at(32), category: "Flag", flag: "YELLOW", message: "YELLOW IN TRACK SECTOR 7" },
  { event_id: "2", utc: at(28), category: "Other", flag: null, message: "CAR 12 (ABC) UNDER INVESTIGATION" },
  { event_id: "1", utc: at(20), category: "Flag", flag: "GREEN", message: "GREEN LIGHT - PIT EXIT OPEN" },
];
export const drivers = [{ tla: "ABC", last_name: "Achterberg", team_color: "#ff8000" }, { tla: "DEF", last_name: "Drempel", team_color: "#e80020" }];
export const investigations = {
  under_investigation: [{ utc: at(28), lap: 12, drivers: ["ABC", "DEF"], location: "TURN 4", reason: "CAUSING A COLLISION" }],
  penalties: [{ utc: at(25), lap: 10, driver: "DEF", penalty: "5 SECOND TIME PENALTY", reason: "SPEEDING IN THE PIT LANE" }],
  noted: [],
};
export const documents = {
  documents: [
    { name: "Doc 12 - Decision - Car 12 - Causing a collision", url: "https://www.fia.com/a.pdf", published: at(40) },
    { name: "Doc 11 - Infringement - Car 7 - Pit lane speeding", url: "https://www.fia.com/b.pdf", published: at(30) },
    { name: "Doc 10 - Summons - Car 12", url: "https://www.fia.com/c.pdf", published: at(29) },
  ],
};
