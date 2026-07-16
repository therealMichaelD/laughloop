import { describe, expect, it, vi } from "vitest";

import { WriterOutputSchema } from "@/lib/schemas";
import { ModelOutputError } from "@/lib/server/errors";
import {
  generateValidatedJson,
  parseValidatedJson,
} from "@/lib/server/validated-generation";
import { writerOutputFixture } from "@/tests/fixtures";

describe("model-output validation and repair", () => {
  it("accepts JSON enclosed by a single code fence", () => {
    const parsed = parseValidatedJson(
      `\`\`\`json\n${JSON.stringify(writerOutputFixture)}\n\`\`\``,
      WriterOutputSchema,
    );
    expect(parsed.success).toBe(true);
  });

  it("makes one repair attempt after malformed output", async () => {
    const generate = vi
      .fn<(prompt: string) => Promise<string>>()
      .mockResolvedValueOnce("not JSON")
      .mockResolvedValueOnce(JSON.stringify(writerOutputFixture));

    const result = await generateValidatedJson({
      generate,
      prompt: "write",
      schema: WriterOutputSchema,
    });

    expect(result).toEqual(writerOutputFixture);
    expect(generate).toHaveBeenCalledTimes(2);
    expect(generate.mock.calls[1][0]).toContain("Repair the response");
  });

  it("returns a safe model-output error after the repair also fails", async () => {
    const generate = vi
      .fn<(prompt: string) => Promise<string>>()
      .mockResolvedValue("still not JSON");

    await expect(
      generateValidatedJson({
        generate,
        prompt: "write",
        schema: WriterOutputSchema,
      }),
    ).rejects.toBeInstanceOf(ModelOutputError);
    expect(generate).toHaveBeenCalledTimes(2);
  });
});
