/** Every tab is a room in the museum, with walls of its own colour. */
export type RoomId = "library" | "revise" | "jd" | "archive";

export interface Room {
  name: string;
  /** Wall colour at night and by day, as red, green and blue from 0 to 1. */
  night: [number, number, number];
  day: [number, number, number];
  /** The room through the far archway. */
  next: RoomId;
}

export const ROOMS: Record<RoomId, Room> = {
  library: {
    name: "Library",
    night: [0.085, 0.165, 0.145],
    day: [0.6, 0.71, 0.66],
    next: "revise",
  },
  revise: {
    name: "Revise",
    night: [0.23, 0.075, 0.08],
    day: [0.83, 0.62, 0.57],
    next: "jd",
  },
  jd: {
    name: "JD Check",
    night: [0.075, 0.115, 0.24],
    day: [0.6, 0.68, 0.81],
    next: "archive",
  },
  archive: {
    name: "Archive",
    night: [0.15, 0.125, 0.105],
    day: [0.78, 0.73, 0.65],
    next: "library",
  },
};
