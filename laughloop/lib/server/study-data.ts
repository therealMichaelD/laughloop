import "server-only";

import { readFileSync } from "node:fs";
import path from "node:path";

import aggregateResultsJson from "@/data/study/aggregate-results.json";
import orderStabilityJson from "@/data/study/order-stability.json";
import publicPacketJson from "@/data/study/public-packet.json";
import { buildPublicStudyArtifacts } from "@/lib/study/public-packet";
import {
  SYNTHETIC_PREVIEW_BLINDING_SECRET,
  SYNTHETIC_PREVIEW_MANIFEST,
} from "@/lib/study/preview-fixture";
import {
  AggregateStudyResultsSchema,
  OrderStabilitySchema,
  PublicStudyPacketSchema,
  StudyKeySchema,
  type StudyKey,
} from "@/lib/study/schemas";

export const PUBLIC_STUDY_PACKET = PublicStudyPacketSchema.parse(publicPacketJson);
export const ORDER_STABILITY = OrderStabilitySchema.parse(orderStabilityJson);
export const AGGREGATE_RESULTS = AggregateStudyResultsSchema.parse(
  aggregateResultsJson,
);

let cachedStudyKey: StudyKey | undefined;

function previewArtifacts() {
  return buildPublicStudyArtifacts(
    SYNTHETIC_PREVIEW_MANIFEST,
    SYNTHETIC_PREVIEW_BLINDING_SECRET,
  );
}

function loadPrivateStudyKey() {
  if (cachedStudyKey) return cachedStudyKey;
  let raw: string;
  if (process.env.STUDY_KEY_JSON?.trim()) {
    raw = process.env.STUDY_KEY_JSON;
  } else {
    try {
      raw = readFileSync(
        path.join(process.cwd(), "data", "study", "study-key.json"),
        "utf8",
      );
    } catch {
      throw new Error(
        "The private study key is not configured on this server.",
      );
    }
  }
  try {
    cachedStudyKey = StudyKeySchema.parse(JSON.parse(raw) as unknown);
    return cachedStudyKey;
  } catch {
    throw new Error("The configured private study key is invalid.");
  }
}

export function getStudyOverview(preview = false) {
  if (preview) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("Synthetic study preview is unavailable in production.");
    }
    const { publicPacket } = previewArtifacts();
    return {
      studyVersion: publicPacket.studyVersion,
      title: publicPacket.title,
    };
  }
  return {
    studyVersion: PUBLIC_STUDY_PACKET.studyVersion,
    title: PUBLIC_STUDY_PACKET.title,
  };
}

export function getStudyAssignmentData(preview = false) {
  if (preview) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("Synthetic study preview is unavailable in production.");
    }
    const { publicPacket, studyKey } = previewArtifacts();
    return {
      publicPacket,
      studyKey,
      isSyntheticPreview: true,
    };
  }
  return {
    publicPacket: PUBLIC_STUDY_PACKET,
    studyKey: loadPrivateStudyKey(),
    isSyntheticPreview: false,
  };
}
