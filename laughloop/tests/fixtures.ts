import type {
  JokeCandidate,
  RawEvaluatorOutput,
  WriterOutput,
} from "@/lib/schemas";

export const writerOutputFixture: WriterOutput = {
  candidates: [
    {
      mechanism: "misdirection",
      setup: "I asked my AI to admit when it did not know something.",
      punchline: "It sent me a ten-step tutorial on humility.",
      jokeText:
        "I asked my AI to admit when it did not know something. It sent me a ten-step tutorial on humility.",
      turn: "The confidence problem becomes an unsolicited lesson in humility.",
      rationale: "Misdirection turns a request for honesty into another display of confidence.",
      estimatedSeconds: 11,
    },
    {
      mechanism: "rule_of_three",
      setup: "My AI writes emails, summarizes meetings, and",
      punchline: "remembers vacations it never took.",
      jokeText:
        "My AI writes emails, summarizes meetings, and remembers vacations it never took.",
      turn: "A practical capability list ends with an impossible personal memory.",
      rationale: "The third item breaks the productivity pattern with a compact absurdity.",
      estimatedSeconds: 9,
    },
    {
      mechanism: "analogy_or_exaggeration",
      setup: "Giving AI confidence is like giving a GPS a megaphone:",
      punchline: "it still misses the turn, but now the whole block hears it.",
      jokeText:
        "Giving AI confidence is like giving a GPS a megaphone: it still misses the turn, but now the whole block hears it.",
      turn: "The AI's certainty becomes a loud navigation failure.",
      rationale: "A familiar GPS comparison makes technical overconfidence immediately legible.",
      estimatedSeconds: 12,
    },
  ],
};

export const candidateFixture: JokeCandidate[] = writerOutputFixture.candidates.map(
  (candidate, index) => ({
    ...candidate,
    id: `joke-00000000-0000-4000-8000-00000000000${index + 1}`,
  }),
);

const scores = {
  "candidate-a": [5, 4, 5, 4, 5, 4] as const,
  "candidate-b": [3, 3, 4, 3, 4, 3] as const,
  "candidate-c": [2, 2, 3, 2, 2, 3] as const,
};

const panelists = [
  ["engineer", "A software engineer who enjoys dry technical references."],
  ["product_newcomer", "A product attendee with surface-level AI knowledge."],
  ["organizer", "An organizer balancing energy, accessibility, and risk."],
] as const;

export const evaluatorOutputFixture: RawEvaluatorOutput = {
  panelists: panelists.map(([panelistId, perspective], panelistIndex) => ({
    panelistId,
    perspective,
    votes: Object.entries(scores).map(([candidateId, baseScores]) => ({
      candidateId,
      audienceFit: Math.max(1, baseScores[0] - (panelistIndex === 2 ? 1 : 0)),
      surprise: baseScores[1],
      clarity: baseScores[2],
      originality: baseScores[3],
      voiceAlignment: baseScores[4],
      timing: baseScores[5],
      risk: candidateId === "candidate-c" ? "high" : candidateId === "candidate-b" ? "medium" : "low",
      reasoning: `Observable fit reasoning from ${panelistId}.`,
      improvement: `A specific improvement from ${panelistId}.`,
    })),
  })),
  summaries: [
    {
      candidateId: "candidate-a",
      whyItMayWork: "The technical framing is concise and accessible.",
      whyItMayFail: "The reference may still feel familiar.",
      revisionAdvice: "Make the final image more specific to New York.",
    },
    {
      candidateId: "candidate-b",
      whyItMayWork: "The pattern is easy to follow aloud.",
      whyItMayFail: "The reveal is moderately predictable.",
      revisionAdvice: "Shorten the first two list items.",
    },
    {
      candidateId: "candidate-c",
      whyItMayWork: "The bolder premise may appeal to a niche attendee.",
      whyItMayFail: "The room may read it as too sharp.",
      revisionAdvice: "Aim the exaggeration at the technology, not a person.",
    },
  ],
};
