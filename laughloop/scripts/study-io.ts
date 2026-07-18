import { randomBytes } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export const projectRoot = process.cwd();
export const studyDataDirectory = path.join(projectRoot, "data", "study");
export const rawDataDirectory = path.join(studyDataDirectory, "raw");
export const studyBlindingSecretPath = path.join(
  studyDataDirectory,
  ".blinding-secret",
);

export async function readJson(filename: string) {
  return JSON.parse(await readFile(filename, "utf8")) as unknown;
}

export async function writeJson(filename: string, value: unknown) {
  await writeFile(filename, `${JSON.stringify(value, null, 2)}\n`, "utf8");
}

export async function writeText(filename: string, value: string) {
  await writeFile(filename, value.endsWith("\n") ? value : `${value}\n`, "utf8");
}

function validateStudyBlindingSecret(value: string) {
  const secret = value.trim();
  if (secret.length < 32) {
    throw new Error("The private study blinding secret must contain at least 32 characters.");
  }
  return secret;
}

export async function readStudyBlindingSecret() {
  return validateStudyBlindingSecret(
    await readFile(studyBlindingSecretPath, "utf8"),
  );
}

export async function readOrCreateStudyBlindingSecret() {
  try {
    return await readStudyBlindingSecret();
  } catch (error) {
    if (
      !(
        error instanceof Error &&
        "code" in error &&
        error.code === "ENOENT"
      )
    ) {
      throw error;
    }
  }
  const secret = randomBytes(32).toString("hex");
  await writeFile(studyBlindingSecretPath, `${secret}\n`, {
    encoding: "utf8",
    mode: 0o600,
    flag: "wx",
  });
  return secret;
}
