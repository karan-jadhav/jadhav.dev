// Seconds on the film clock. It stops at the Home prompt and again on the last frame.
export const trainLines = [
  [
    "hello",
    0.95,
    6.1,
    "Karan",
    "Hi. I’m Karan. I built this website. Can you get me off this train?",
    "friendly",
  ],
  [
    "seat",
    6.65,
    11.94,
    "Karan",
    "Hey Codex, put me in that window seat for one lap. I wanna see what I built.",
    "excited",
  ],
  ["done", 12.16, 13.25, "Codex", "Done.", "matter-of-fact"],
  ["building", 15.5, 18.15, "Karan", "Oh, that’s my building!", "surprised"],
  ["again", 19.35, 21.96, "Karan", "That’s my building again.", "confused"],
  ["station", 23.18, 26.15, "Karan", "Codex, just let me off at the next station.", "impatient"],
  ["laundry", 26.35, 29.09, "Codex", "Karan, you animated the laundry.", "impressed"],
  ["missing", 29.37, 31.4, "Codex", "You didn’t build a station.", "deadpan"],
  ["help", 32.1, 37.6, "Karan", "Hang on. See that Home button? Can you make that my stop?", "hopeful"],
  ["home", 41.4, 44.15, "Announcement", "Next station… Home.", "announcing", "पुढील स्थानक… होम."],
  ["thanks", 46.35, 49.68, "Karan", "Thanks. You just fixed my website.", "relieved"],
  ["replay", 49.9, 51.95, "Codex", "Should I add a replay button?", "helpful"],
  ["no", 52.14, 53.05, "Karan", "No.", "firmly"],
  ["see", 54.2, 56.2, "Karan", "I can see it.", "deadpan"],
].map(([id, start, end, speaker, text, direction, spoken = text]) => ({
  id,
  start,
  end,
  speaker,
  text,
  direction,
  spoken,
}));

export const trainStop = 38;
export const trainEnd = 56.2;
export const trainButton = 53.55;
export const lapStart = 14.3;
export const lapLength = 3.85;

export function trainFrame(seconds, stationBuilt, reduced = false) {
  const time = Math.min(seconds, stationBuilt ? trainEnd : trainStop);
  const waiting = !stationBuilt && time === trainStop;
  const ended = time === trainEnd;
  const caption =
    trainLines.find((line) => line.start <= time && time < line.end) ?? (ended ? trainLines.at(-1) : null);
  const scene =
    time < 6.2
      ? "passenger"
      : time < lapStart
        ? "desk"
        : time < 27.8
          ? "compartment"
          : time < 31.5
            ? "shirt"
            : time < 42.6
              ? "map"
              : time < 46.25
                ? "platform"
                : "return";
  const pass = Math.min(2, Math.max(0, Math.floor((time - lapStart) / lapLength)));
  // Each cut also has a still composition for people who prefer reduced motion.
  const stills = {
    passenger: 2,
    desk: time < 13.3 ? 9 : 13.92,
    compartment: lapStart + pass * lapLength + [2.1, 1.9, 2.3][pass],
    shirt: 28.6,
    map: stationBuilt ? 41.6 : 36.8,
    platform: 45.5,
    return: time < trainButton ? 48 : 55.2,
  };
  return {
    time,
    scene,
    pass,
    waiting,
    ended,
    caption,
    replay: time >= trainButton,
    pose: reduced ? stills[scene] : time,
  };
}
