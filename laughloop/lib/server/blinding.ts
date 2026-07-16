import { randomBytes, randomInt } from "node:crypto";

import type { JokeCandidate } from "@/lib/schemas";

export type BlindedCandidate = {
  candidateId: string;
  jokeText: string;
};

type BlindingDependencies = {
  idFactory?: () => string;
  randomIndex?: (upperExclusive: number) => number;
};

const createOpaqueId = () => `candidate-${randomBytes(8).toString("hex")}`;

export function blindAndShuffleCandidates(
  candidates: JokeCandidate[],
  dependencies: BlindingDependencies = {},
) {
  const idFactory = dependencies.idFactory ?? createOpaqueId;
  const chooseIndex = dependencies.randomIndex ?? randomInt;
  const idMap = new Map<string, string>();

  const blinded = candidates.map(({ id, jokeText }) => {
    let candidateId = idFactory();
    while (idMap.has(candidateId)) candidateId = idFactory();
    idMap.set(candidateId, id);
    return { candidateId, jokeText } satisfies BlindedCandidate;
  });

  for (let index = blinded.length - 1; index > 0; index -= 1) {
    const swapIndex = chooseIndex(index + 1);
    [blinded[index], blinded[swapIndex]] = [
      blinded[swapIndex],
      blinded[index],
    ];
  }

  return { blinded, idMap };
}
