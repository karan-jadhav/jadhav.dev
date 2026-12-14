// Key-down times in the stereo keyboard track. The last stroke is Return.
export const deskPrompt = "run this on my local";
export const deskKeys = [
  0.04, 0.13, 0.2, 0.28, 0.39, 0.45, 0.53, 0.6, 0.68, 0.8, 0.88, 0.96, 1.04, 1.12, 1.19, 1.31, 1.39, 1.44,
  1.53, 1.61, 1.79,
];

// Times are relative to opening each exchange. Leave space for the question,
// then follow the spoken words, excluding the silent tails of the recordings.
export const dialogue = {
  locals: { prompt: 0.8, voiceAt: 1.2, reply: 3.58, length: 2.6 },
  station: { prompt: 3.23, reply: 5.32, length: 2.18 },
  hosting: { prompt: 0.97, reply: 4.68, length: 2.05 },
  debugging: { prompt: 1.51, reply: 3.97, length: 3.02 },
  wake: { prompt: 0.97, reply: 2.79, length: 1.82 },
  spent: { prompt: 0, reply: 2.21, length: 2.25 },
  memory: { prompt: 0.12, reply: 2.65, length: 2.28 },
};

// The first line is typed. Start speaking a few keys in so "local" lands
// with the Return key. Later lines appear and play together.
export function karanAt(name) {
  return dialogue[name].voiceAt ?? dialogue[name].prompt;
}

export function dialogueFrame(name, seconds) {
  const { prompt, reply, length } = dialogue[name];
  const opening = name === "locals";
  const sent = opening ? prompt + deskKeys.at(-1) : prompt;
  return {
    typing: seconds < sent && opening,
    text: opening ? deskPrompt.slice(0, deskKeys.filter((time) => seconds >= prompt + time).length) : "",
    showPrompt: seconds >= prompt,
    thinking: seconds >= sent && seconds < reply,
    speaking: seconds >= reply,
    // There is a breath between “I found two locals.” and “Which one?”
    followup: opening && seconds >= reply + 1.78,
    ready: seconds >= reply + length,
  };
}
