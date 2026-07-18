import "server-only";

import {
  AUDIENCE_PRESETS,
  audienceFromDraft,
  DEFAULT_CUSTOM_AUDIENCE_DRAFT,
} from "@/lib/audience";
import { DEFAULT_MODEL_ID, PROMPT_VERSIONS } from "@/lib/pipeline-config";
import {
  AudienceProfileSchema,
  GoldenCaseSchema,
  type AudienceProfile,
  type CandidateEvaluation,
  type GoldenCase,
  type JokeCandidate,
  type Mechanism,
  type RewriteOperation,
  type Risk,
} from "@/lib/schemas";
import { demoCaseUnavailable } from "@/lib/server/errors";

type CandidateSeed = {
  serial: number;
  mechanism: Mechanism;
  setup: string;
  punchline: string;
  turn: string;
  rationale: string;
  seconds?: number;
};

type EvaluationSeed = {
  rank: 1 | 2 | 3;
  score: number;
  fit: number;
  risk: Risk;
  works: string;
  misses: string;
  revision: string;
};

function jokeId(serial: number) {
  return `joke-00000000-0000-4000-8000-${String(serial).padStart(12, "0")}`;
}

function makeCandidate(seed: CandidateSeed): JokeCandidate {
  return {
    id: jokeId(seed.serial),
    mechanism: seed.mechanism,
    setup: seed.setup,
    punchline: seed.punchline,
    jokeText: `${seed.setup} ${seed.punchline}`,
    turn: seed.turn,
    rationale: seed.rationale,
    estimatedSeconds: seed.seconds ?? 11,
  };
}

function clampScore(value: number) {
  return Math.max(1, Math.min(5, Math.round(value)));
}

function panelPerspectives(audience: AudienceProfile) {
  return [
    {
      panelistId: "enthusiast",
      perspective: `An engaged ${audience.name} attendee with high topic familiarity.`,
    },
    {
      panelistId: "typical_attendee",
      perspective: `A typical ${audience.name} attendee who values immediate clarity.`,
    },
    {
      panelistId: "host",
      perspective: `A ${audience.name} host balancing energy, access, and room boundaries.`,
    },
  ] as const;
}

function makeEvaluation(
  candidate: JokeCandidate,
  audience: AudienceProfile,
  seed: EvaluationSeed,
): CandidateEvaluation {
  const offsets = [0, seed.fit >= 4 ? -1 : 0, 0];
  const panelVotes = panelPerspectives(audience).map((panelist, index) => ({
    candidateId: candidate.id,
    panelistId: panelist.panelistId,
    panelistPerspective: panelist.perspective,
    audienceFit: clampScore(seed.fit + offsets[index]),
    surprise: clampScore(seed.fit + (index === 0 ? 0 : -1)),
    clarity: clampScore(seed.fit + (index === 1 ? 0 : 1)),
    originality: clampScore(seed.fit),
    voiceAlignment: clampScore(seed.fit + (index === 2 ? 0 : 1)),
    timing: clampScore(seed.fit),
    risk: seed.risk,
    reasoning:
      index === 0
        ? seed.works
        : index === 1
          ? `The idea is legible, though ${seed.misses.toLocaleLowerCase()}`
          : `The host sees ${seed.risk} room risk and a clear performance path.`,
    improvement: seed.revision,
  }));
  const disagreement = seed.fit >= 4 ? 0.67 : 0.33;

  return {
    candidateId: candidate.id,
    overallScore: seed.score,
    finalRank: seed.rank,
    fitMedian: seed.fit,
    disagreement,
    disagreementLabel: "low",
    confidence: seed.risk === "high" ? "low" : "high",
    aggregatedRisk: seed.risk,
    whyItMayWork: seed.works,
    whyItMayFail: seed.misses,
    revisionAdvice: seed.revision,
    panelVotes,
  };
}

function makeRun(input: {
  audience: AudienceProfile;
  candidates: [JokeCandidate, JokeCandidate, JokeCandidate];
  evaluations: [EvaluationSeed, EvaluationSeed, EvaluationSeed];
  rewrite: {
    candidateIndex: 0 | 1 | 2;
    operation: RewriteOperation;
    rewrittenText: string;
    summary: string;
    preserved: string[];
    risk: Risk;
  };
}) {
  return {
    audience: input.audience,
    candidates: input.candidates,
    evaluations: input.candidates.map((candidate, index) =>
      makeEvaluation(candidate, input.audience, input.evaluations[index]),
    ),
    rewrites: [
      {
        candidateId: input.candidates[input.rewrite.candidateIndex].id,
        operation: input.rewrite.operation,
        result: {
          rewrittenText: input.rewrite.rewrittenText,
          changeSummary: input.rewrite.summary,
          preservedElements: input.rewrite.preserved,
          remainingRisk: input.rewrite.risk,
        },
      },
    ],
  };
}

const closeFriendsAudience = audienceFromDraft(DEFAULT_CUSTOM_AUDIENCE_DRAFT);

const goldenDrafts = [
  {
    id: "ai-confidence-two-rooms",
    premise: "My AI assistant is extremely confident even when it is wrong.",
    model: DEFAULT_MODEL_ID,
    promptVersions: PROMPT_VERSIONS,
    reviewStatus: "approved",
    runs: [
      makeRun({
        audience: AUDIENCE_PRESETS["nyc-tech-meetup"],
        candidates: [
          makeCandidate({
            serial: 101,
            mechanism: "misdirection",
            setup: "I asked my AI to flag anything it was unsure about.",
            punchline: "It flagged me.",
            turn: "The uncertainty warning targets the human instead of the answer.",
            rationale: "A short status reversal fits a fast, tech-literate room.",
            seconds: 7,
          }),
          makeCandidate({
            serial: 102,
            mechanism: "rule_of_three",
            setup: "My AI writes code, summarizes meetings, and cites its sources.",
            punchline: "Two of those sources are vibes; the third is another AI.",
            turn: "The productivity list ends with a circular source chain.",
            rationale: "The third beat turns familiar AI workflow into a compact reveal.",
          }),
          makeCandidate({
            serial: 103,
            mechanism: "analogy_or_exaggeration",
            setup: "My AI has the confidence of a startup pitch deck.",
            punchline: "Zero revenue, twelve charts, and somehow I am the one who lacks vision.",
            turn: "Model confidence becomes familiar startup overclaiming.",
            rationale: "A room-specific analogy rewards shared startup vocabulary.",
          }),
        ],
        evaluations: [
          {
            rank: 2,
            score: 78,
            fit: 4,
            risk: "low",
            works: "The reversal lands quickly and needs almost no technical setup.",
            misses: "The compact form may feel familiar to seasoned AI audiences.",
            revision: "Add one concrete confidence-warning detail.",
          },
          {
            rank: 3,
            score: 71,
            fit: 4,
            risk: "medium",
            works: "The circular sourcing idea is recognizable to AI practitioners.",
            misses: "The source list takes a moment to parse aloud.",
            revision: "Shorten the setup before the source reveal.",
          },
          {
            rank: 1,
            score: 88,
            fit: 5,
            risk: "low",
            works: "The startup metaphor matches the room and escalates through specific images.",
            misses: "It depends on familiarity with pitch-deck culture.",
            revision: "Name one hyper-specific fake metric for a sharper final beat.",
          },
        ],
        rewrite: {
          candidateIndex: 2,
          operation: "add_specificity",
          rewrittenText:
            "My AI has the confidence of a startup pitch deck: zero revenue, a 240% confidence-adjusted vibe metric, and somehow I am the one who lacks vision.",
          summary: "Added one concrete fake metric to sharpen the startup analogy.",
          preserved: ["AI confidence", "startup pitch deck", "lacks vision"],
          risk: "low",
        },
      }),
      makeRun({
        audience: AUDIENCE_PRESETS["family-dinner"],
        candidates: [
          makeCandidate({
            serial: 111,
            mechanism: "misdirection",
            setup: "My AI gives directions like a relative who refuses to admit they missed the turn.",
            punchline: "It does not recalculate; it tells the road to apologize.",
            turn: "Navigation stubbornness becomes impossible authority over the road.",
            rationale: "A familiar family-road-trip image avoids specialist vocabulary.",
          }),
          makeCandidate({
            serial: 112,
            mechanism: "rule_of_three",
            setup: "My AI remembers recipes, birthdays, and things that never happened.",
            punchline: "So basically it is ready for family dinner.",
            turn: "The invented memory becomes a gentle family-story comparison.",
            rationale: "A warm shared-context list keeps the target on the technology.",
          }),
          makeCandidate({
            serial: 113,
            mechanism: "point_of_view_shift",
            setup: "My AI says I should stop calling its mistakes hallucinations.",
            punchline: "It prefers family stories.",
            turn: "The AI politely reframes invented facts as affectionate storytelling.",
            rationale: "A clean point-of-view shift makes the premise accessible across ages.",
            seconds: 8,
          }),
        ],
        evaluations: [
          {
            rank: 1,
            score: 86,
            fit: 5,
            risk: "low",
            works: "The road-trip image is broadly accessible and keeps the teasing gentle.",
            misses: "The setup can be tightened for a quicker turn.",
            revision: "Trim the setup to one recognizable wrong-turn detail.",
          },
          {
            rank: 2,
            score: 80,
            fit: 4,
            risk: "low",
            works: "The family-story comparison is warm and easy to follow.",
            misses: "A real relative could feel targeted if performed pointedly.",
            revision: "Keep the delivery aimed at the AI, not anyone at the table.",
          },
          {
            rank: 3,
            score: 70,
            fit: 4,
            risk: "low",
            works: "The clean reframe is concise and cross-generational.",
            misses: "The punchline is softer than the other directions.",
            revision: "Add one harmless example of an invented family story.",
          },
        ],
        rewrite: {
          candidateIndex: 0,
          operation: "shorten_setup",
          rewrittenText:
            "My AI gives directions like someone who missed the turn: it does not recalculate; it tells the road to apologize.",
          summary: "Shortened the setup while preserving the clean wrong-turn image.",
          preserved: ["missed the turn", "tells the road to apologize"],
          risk: "low",
        },
      }),
    ],
  },
  {
    id: "video-meeting-two-rooms",
    premise: "Video meetings create an awkward silence that feels much longer online.",
    model: DEFAULT_MODEL_ID,
    promptVersions: PROMPT_VERSIONS,
    reviewStatus: "approved",
    runs: [
      makeRun({
        audience: AUDIENCE_PRESETS["corporate-all-hands"],
        candidates: [
          makeCandidate({
            serial: 201,
            mechanism: "misdirection",
            setup: "Our video meetings have a new wellness feature.",
            punchline: "After every question, everyone gets thirty seconds of guided silence.",
            turn: "Awkward dead air is reframed as an intentional wellness benefit.",
            rationale: "A clean workplace reframe stays safe for an all-hands.",
          }),
          makeCandidate({
            serial: 202,
            mechanism: "rule_of_three",
            setup: "On video calls we have mute, unmute, and the sacred third state:",
            punchline: "staring at the screen until someone becomes management.",
            turn: "A technical control list ends in a status-based social standoff.",
            rationale: "The list is recognizable without targeting a specific colleague.",
          }),
          makeCandidate({
            serial: 203,
            mechanism: "analogy_or_exaggeration",
            setup: "A five-second pause on a video call feels like an airport delay.",
            punchline: "By second four, I am checking whether I qualify for compensation.",
            turn: "A tiny pause receives the bureaucracy of a major delay.",
            rationale: "A broad travel analogy works across job functions.",
          }),
        ],
        evaluations: [
          {
            rank: 1,
            score: 85,
            fit: 5,
            risk: "low",
            works: "The wellness reframe is concise, inclusive, and recognizable.",
            misses: "The thirty-second number may feel slightly long.",
            revision: "Use a sharper, smaller number for rhythm.",
          },
          {
            rank: 3,
            score: 68,
            fit: 3,
            risk: "medium",
            works: "The mute-state structure is easy to follow.",
            misses: "The management tag could read as workplace hierarchy commentary.",
            revision: "Aim the final status shift at the call, not management.",
          },
          {
            rank: 2,
            score: 79,
            fit: 4,
            risk: "low",
            works: "The airport-delay image is broad and visually clear.",
            misses: "The comparison adds a little setup before the turn.",
            revision: "Tighten the first line and land on compensation faster.",
          },
        ],
        rewrite: {
          candidateIndex: 0,
          operation: "improve_spoken_rhythm",
          rewrittenText:
            "Our video meetings added a wellness feature: ask one question, receive ten seconds of guided silence.",
          summary: "Compressed the setup and gave the line a cleaner spoken beat.",
          preserved: ["wellness feature", "guided silence"],
          risk: "low",
        },
      }),
      makeRun({
        audience: AUDIENCE_PRESETS["college-open-mic"],
        candidates: [
          makeCandidate({
            serial: 211,
            mechanism: "misdirection",
            setup: "Every video call asks if I want to leave the meeting.",
            punchline: "Emotionally, yes. Technically, my camera is still on.",
            turn: "A software dialog becomes an honest emotional check-in.",
            rationale: "The fast self-own suits a casual open-mic pace.",
          }),
          makeCandidate({
            serial: 212,
            mechanism: "rule_of_three",
            setup: "Video-call silence has three stages: polite pause, panic smile,",
            punchline: "and pretending your Wi-Fi died with dignity.",
            turn: "The social sequence escalates into a deliberate fake outage.",
            rationale: "A physical progression invites performance and act-out energy.",
          }),
          makeCandidate({
            serial: 213,
            mechanism: "analogy_or_exaggeration",
            setup: "Five silent seconds on Zoom is a full semester abroad.",
            punchline: "I come back with a new accent and no idea who was supposed to speak.",
            turn: "A tiny pause expands into an absurd life-changing trip.",
            rationale: "High-energy exaggeration matches a playful campus room.",
          }),
        ],
        evaluations: [
          {
            rank: 3,
            score: 72,
            fit: 4,
            risk: "low",
            works: "The emotional versus technical distinction is immediate.",
            misses: "The line is familiar and leaves little room for performance.",
            revision: "Add a more specific camera-on consequence.",
          },
          {
            rank: 2,
            score: 82,
            fit: 4,
            risk: "low",
            works: "The three stages create a strong act-out rhythm.",
            misses: "The final phrase can be shorter.",
            revision: "Cut one word before the Wi-Fi reveal.",
          },
          {
            rank: 1,
            score: 90,
            fit: 5,
            risk: "low",
            works: "The absurd semester image is surprising and room-specific.",
            misses: "It needs a confident pause before the accent tag.",
            revision: "Add a short tag naming the imaginary accent.",
          },
        ],
        rewrite: {
          candidateIndex: 2,
          operation: "add_tag",
          rewrittenText:
            "Five silent seconds on Zoom is a full semester abroad. I come back with a new accent, no idea who should speak, and a minor in mute buttons.",
          summary: "Added a compact campus-specific tag after the main exaggeration.",
          preserved: ["full semester abroad", "no idea who should speak"],
          risk: "low",
        },
      }),
    ],
  },
  {
    id: "self-checkout-two-rooms",
    premise: "Grocery self-checkout turns customers into unpaid employees.",
    model: DEFAULT_MODEL_ID,
    promptVersions: PROMPT_VERSIONS,
    reviewStatus: "approved",
    runs: [
      makeRun({
        audience: AUDIENCE_PRESETS["family-dinner"],
        candidates: [
          makeCandidate({
            serial: 301,
            mechanism: "misdirection",
            setup: "The self-checkout thanked me for shopping.",
            punchline: "I thanked it for the shift and asked when payroll starts.",
            turn: "A customer-service thank-you becomes an employee checkout.",
            rationale: "The everyday exchange is clean and immediately familiar.",
          }),
          makeCandidate({
            serial: 302,
            mechanism: "rule_of_three",
            setup: "At self-checkout I scan, bag, and call my manager.",
            punchline: "My manager is a blinking red light.",
            turn: "The third work task reveals an inanimate supervisor.",
            rationale: "A short list makes the employee premise accessible.",
          }),
          makeCandidate({
            serial: 303,
            mechanism: "point_of_view_shift",
            setup: "The grocery store says self-checkout gives customers freedom.",
            punchline: "Apparently freedom is being promoted without a raise.",
            turn: "Corporate benefit language is viewed from the new employee role.",
            rationale: "A gentle status shift avoids blaming store staff.",
          }),
        ],
        evaluations: [
          {
            rank: 1,
            score: 88,
            fit: 5,
            risk: "low",
            works: "The payroll image is familiar, clean, and concise.",
            misses: "The phrase shopping and shift repeat similar sounds.",
            revision: "Add one harmless employee benefit as a tag.",
          },
          {
            rank: 2,
            score: 81,
            fit: 4,
            risk: "low",
            works: "The blinking-light manager is visual and easy to perform.",
            misses: "The setup can sound like a literal list.",
            revision: "Pause before revealing the manager.",
          },
          {
            rank: 3,
            score: 73,
            fit: 4,
            risk: "low",
            works: "The promotion reframe keeps the target on the system.",
            misses: "The wording is slightly abstract for a dinner-table joke.",
            revision: "Replace freedom with one concrete self-checkout task.",
          },
        ],
        rewrite: {
          candidateIndex: 0,
          operation: "add_tag",
          rewrittenText:
            "The self-checkout thanked me for shopping. I thanked it for the shift, asked when payroll starts, and took my employee discount in grapes.",
          summary: "Added a clean grocery-specific employee-benefit tag.",
          preserved: ["thanked me for shopping", "when payroll starts"],
          risk: "low",
        },
      }),
      makeRun({
        audience: AUDIENCE_PRESETS["nyc-tech-meetup"],
        candidates: [
          makeCandidate({
            serial: 311,
            mechanism: "misdirection",
            setup: "Self-checkout is not automation replacing workers.",
            punchline: "It is automation recruiting customers.",
            turn: "The automation narrative flips from replacement to recruitment.",
            rationale: "A concise technical reframe suits an automation-aware room.",
          }),
          makeCandidate({
            serial: 312,
            mechanism: "rule_of_three",
            setup: "The grocery startup pitch is frictionless retail, AI vision, and",
            punchline: "me searching for the barcode on cilantro.",
            turn: "Startup claims collapse into a stubbornly manual task.",
            rationale: "The third beat contrasts product language with user reality.",
          }),
          makeCandidate({
            serial: 313,
            mechanism: "analogy_or_exaggeration",
            setup: "Self-checkout is the gig economy with worse onboarding.",
            punchline: "The app is a scanner, the boss is a red light, and the tip is a receipt.",
            turn: "Grocery checkout becomes a complete labor platform.",
            rationale: "A layered workplace analogy rewards a startup audience.",
          }),
        ],
        evaluations: [
          {
            rank: 2,
            score: 84,
            fit: 5,
            risk: "low",
            works: "The recruitment reversal is sharp and technically legible.",
            misses: "Its brevity leaves the premise underdeveloped.",
            revision: "Add one recruitment-process detail.",
          },
          {
            rank: 3,
            score: 77,
            fit: 4,
            risk: "low",
            works: "The product-language contrast is specific and recognizable.",
            misses: "Cilantro barcode jokes are a familiar self-checkout path.",
            revision: "Use a stranger item or interface failure.",
          },
          {
            rank: 1,
            score: 91,
            fit: 5,
            risk: "low",
            works: "The gig-economy frame supports several crisp technical images.",
            misses: "The three clauses need careful spoken rhythm.",
            revision: "Trim the middle clause and end on the receipt.",
          },
        ],
        rewrite: {
          candidateIndex: 2,
          operation: "shorten_setup",
          rewrittenText:
            "Self-checkout is gig work: the scanner is the app, the red light is the boss, and your entire compensation package is a receipt.",
          summary: "Compressed the analogy and strengthened the final compensation image.",
          preserved: ["scanner", "red light", "receipt"],
          risk: "low",
        },
      }),
    ],
  },
  {
    id: "group-chat-two-rooms",
    premise: "Group chats can discuss plans forever without making a decision.",
    model: DEFAULT_MODEL_ID,
    promptVersions: PROMPT_VERSIONS,
    reviewStatus: "approved",
    runs: [
      makeRun({
        audience: closeFriendsAudience,
        candidates: [
          makeCandidate({
            serial: 401,
            mechanism: "misdirection",
            setup: "Our group chat finally picked a restaurant.",
            punchline: "It closed while we were typing sounds good to me.",
            turn: "A successful decision arrives too late to use.",
            rationale: "A familiar shared-planning failure suits close friends.",
          }),
          makeCandidate({
            serial: 402,
            mechanism: "rule_of_three",
            setup: "Every group plan needs a date, a place, and",
            punchline: "one friend to say sorry just saw this three weeks later.",
            turn: "The third planning requirement is a predictable delayed response.",
            rationale: "The rhythm invites the audience to recognize a friend without naming one.",
          }),
          makeCandidate({
            serial: 403,
            mechanism: "analogy_or_exaggeration",
            setup: "Our group chat plans dinner like the United Nations.",
            punchline: "Six resolutions, four vetoes, and everyone orders separately.",
            turn: "A casual plan receives the machinery of diplomacy.",
            rationale: "The exaggerated process makes indecision visual and social.",
          }),
        ],
        evaluations: [
          {
            rank: 1,
            score: 89,
            fit: 5,
            risk: "low",
            works: "The typing detail feels specific to real friend-group indecision.",
            misses: "The restaurant closing is a familiar exaggeration.",
            revision: "Name the harmless message everyone kept typing.",
          },
          {
            rank: 2,
            score: 83,
            fit: 5,
            risk: "medium",
            works: "The delayed-reply pattern is highly recognizable among friends.",
            misses: "Delivery could accidentally point at one person in the room.",
            revision: "Perform it as a collective habit rather than an accusation.",
          },
          {
            rank: 3,
            score: 75,
            fit: 4,
            risk: "low",
            works: "The diplomacy analogy creates a clear escalation.",
            misses: "It is less intimate than the chat-specific details.",
            revision: "Add one familiar group-chat reaction or emoji.",
          },
        ],
        rewrite: {
          candidateIndex: 0,
          operation: "add_specificity",
          rewrittenText:
            "Our group chat finally picked a restaurant. It closed while all six of us were typing yep, flexible!",
          summary: "Added the exact noncommittal message that keeps the decision open.",
          preserved: ["finally picked a restaurant", "It closed"],
          risk: "low",
        },
      }),
      makeRun({
        audience: AUDIENCE_PRESETS["corporate-all-hands"],
        candidates: [
          makeCandidate({
            serial: 411,
            mechanism: "misdirection",
            setup: "Our planning chat reached complete alignment.",
            punchline: "We all agree someone should make a decision.",
            turn: "Consensus applies only to delegating the missing decision.",
            rationale: "The workplace reframe is broad and avoids individual blame.",
          }),
          makeCandidate({
            serial: 412,
            mechanism: "rule_of_three",
            setup: "The chat produced context, consensus, and",
            punchline: "a follow-up meeting to decide what the chat meant.",
            turn: "The expected decision becomes another layer of process.",
            rationale: "A clean process joke fits an all-hands setting.",
          }),
          makeCandidate({
            serial: 413,
            mechanism: "point_of_view_shift",
            setup: "From the group chat perspective, no decision is a failure.",
            punchline: "It is excellent user retention.",
            turn: "The chat product treats indecision as engagement success.",
            rationale: "A product perspective turns frustration into a safe business metric joke.",
          }),
        ],
        evaluations: [
          {
            rank: 2,
            score: 82,
            fit: 4,
            risk: "low",
            works: "The delegation reversal is concise and broadly recognizable.",
            misses: "The idea could use one more concrete planning detail.",
            revision: "Name the low-stakes decision being delegated.",
          },
          {
            rank: 3,
            score: 76,
            fit: 4,
            risk: "low",
            works: "The meeting escalation is clear and workplace-safe.",
            misses: "Meeting-about-a-meeting jokes are familiar.",
            revision: "Make the follow-up artifact more specific than a meeting.",
          },
          {
            rank: 1,
            score: 90,
            fit: 5,
            risk: "low",
            works: "The retention metric is a fresh, concise product reframe.",
            misses: "Non-product attendees may need a tiny beat before user retention.",
            revision: "Add one plain-language engagement tag.",
          },
        ],
        rewrite: {
          candidateIndex: 2,
          operation: "add_tag",
          rewrittenText:
            "From the group chat perspective, no decision is a failure. It is excellent user retention: thirty messages, zero churn, still no lunch.",
          summary: "Added a plain-language metrics tag that lands on the missing decision.",
          preserved: ["excellent user retention", "no decision"],
          risk: "low",
        },
      }),
    ],
  },
] satisfies GoldenCase[];

export const GOLDEN_CASES = Object.freeze(
  goldenDrafts.map((goldenCase) => GoldenCaseSchema.parse(goldenCase)),
);

function sameAudience(left: AudienceProfile, right: AudienceProfile) {
  return (
    JSON.stringify(AudienceProfileSchema.parse(left)) ===
    JSON.stringify(AudienceProfileSchema.parse(right))
  );
}

export function listGoldenCaseCatalog(options?: { includeDraft?: boolean }) {
  return GOLDEN_CASES.filter(
    ({ reviewStatus }) => options?.includeDraft || reviewStatus === "approved",
  ).map(({ id, premise, reviewStatus, runs }) => ({
    id,
    premise,
    reviewStatus,
    audiences: runs.map(({ audience }) => ({
      audience,
    })),
  }));
}

export function resolveGoldenRun(
  premise: string,
  audience: AudienceProfile,
  options?: { includeDraft?: boolean },
) {
  const goldenCase = GOLDEN_CASES.find(
    (candidate) => candidate.premise.trim() === premise.trim(),
  );
  const run = goldenCase?.runs.find((candidate) =>
    sameAudience(candidate.audience, audience),
  );

  if (!goldenCase || !run) {
    throw demoCaseUnavailable();
  }
  if (!options?.includeDraft && goldenCase.reviewStatus !== "approved") {
    throw demoCaseUnavailable(
      "That golden case is still awaiting human review and cannot be shown as demo output.",
    );
  }
  return { goldenCase, run };
}

export function assertGoldenCandidates(
  expected: JokeCandidate[],
  received: JokeCandidate[],
) {
  if (JSON.stringify(expected) !== JSON.stringify(received)) {
    throw demoCaseUnavailable(
      "Demo ranking only accepts the exact candidates from its reviewed golden case.",
    );
  }
}

export function resolveGoldenRewrite(input: {
  premise: string;
  audience: AudienceProfile;
  candidate: JokeCandidate;
  operation: RewriteOperation;
}) {
  const { goldenCase, run } = resolveGoldenRun(input.premise, input.audience);
  const rewrite = run.rewrites.find(
    (candidate) =>
      candidate.candidateId === input.candidate.id &&
      candidate.operation === input.operation,
  );
  if (!rewrite) {
    throw demoCaseUnavailable(
      "That exact candidate and punch-up operation are not part of the reviewed demo case.",
    );
  }
  return { goldenCase, rewrite };
}
