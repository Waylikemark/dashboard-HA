import { CalendarDots, FileText, Gavel, Megaphone, Television, Trophy } from "@phosphor-icons/react";

// The kinds of F1 blocks. In a group they stand between the tiles as { id, f1: <kind>, when?, ...options }. when: see session.js.
//   next_race:      noPractice (true = without practice sessions)
//   standings:      teams (true = the teams instead of the drivers), both (true = with a switch; teams is then what it starts with),
//                   top (how many rows before "show all", 5 if not set)
//   race_control:   blueFlags, trackLimits (true = show these too), top
//   investigations: -
//   documents:      top
//   delay:          -
export const BLOCKS = {
  race_control: { label: "Race control", icon: Megaphone },
  investigations: { label: "Onderzoeken en straffen", icon: Gavel },
  documents: { label: "FIA-documenten", icon: FileText },
  delay: { label: "Tv-vertraging", icon: Television },
  next_race: { label: "Volgende race", icon: CalendarDots },
  standings: { label: "WK-stand", icon: Trophy },
};
export const TOP = 5;
export const blockName = (block) => (block.f1 === "standings" && !block.both ? `WK-stand ${block.teams ? "teams" : "coureurs"}` : BLOCKS[block.f1]?.label ?? "F1");
export const blockIcon = (block) => BLOCKS[block.f1]?.icon ?? CalendarDots;
