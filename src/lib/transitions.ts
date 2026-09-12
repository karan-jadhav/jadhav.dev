// Shared text moves with directional navigation, not lateral page fades.
export const articleTextTransition = {
  "nav-forward": "text-morph",
  "nav-back": "text-morph",
  default: "none",
} as const;
