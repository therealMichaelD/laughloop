import { ZodError } from "zod";

export type ApiErrorCode =
  | "INVALID_REQUEST"
  | "MODEL_NOT_CONFIGURED"
  | "MODEL_TIMEOUT"
  | "MODEL_RATE_LIMITED"
  | "MODEL_UNAVAILABLE"
  | "INVALID_MODEL_OUTPUT"
  | "DEMO_CASE_UNAVAILABLE"
  | "INTERNAL_ERROR";

type ApiErrorResponse = {
  error: {
    code: ApiErrorCode;
    message: string;
    retryable: boolean;
  };
};

type ErrorResponse = {
  status: number;
  body: ApiErrorResponse;
};

export class AppError extends Error {
  constructor(
    public readonly code: ApiErrorCode,
    public readonly status: number,
    public readonly safeMessage: string,
    public readonly retryable: boolean,
    options?: ErrorOptions,
  ) {
    super(safeMessage, options);
    this.name = "AppError";
  }
}

export class ModelOutputError extends AppError {
  constructor(options?: ErrorOptions) {
    super(
      "INVALID_MODEL_OUTPUT",
      502,
      "Gemma returned an invalid structured response twice. Your premise is still here—please try again.",
      true,
      options,
    );
    this.name = "ModelOutputError";
  }
}

export function invalidRequest(message: string) {
  return new AppError("INVALID_REQUEST", 400, message, false);
}

export function demoCaseUnavailable(message?: string) {
  return new AppError(
    "DEMO_CASE_UNAVAILABLE",
    409,
    message ??
      "That exact premise and audience are not available as reviewed demo output.",
    false,
  );
}

export function providerError(error: unknown) {
  const message = error instanceof Error ? error.message : "";
  if (/429|rate.?limit|quota/i.test(message)) {
    return new AppError(
      "MODEL_RATE_LIMITED",
      429,
      "Gemma is receiving too many requests. Wait a moment and try again.",
      true,
      { cause: error },
    );
  }
  if (/timeout|timed out|deadline|abort/i.test(message)) {
    return new AppError(
      "MODEL_TIMEOUT",
      504,
      "Gemma took too long to respond. Your work is preserved—please try again.",
      true,
      { cause: error },
    );
  }
  return new AppError(
    "MODEL_UNAVAILABLE",
    502,
    "Gemma could not complete the request. Please try again.",
    true,
    { cause: error },
  );
}

export function toErrorResponse(error: unknown): ErrorResponse {
  if (error instanceof AppError) {
    return {
      status: error.status,
      body: {
        error: {
          code: error.code,
          message: error.safeMessage,
          retryable: error.retryable,
        },
      },
    };
  }

  if (error instanceof ZodError) {
    return {
      status: 400,
      body: {
        error: {
          code: "INVALID_REQUEST" satisfies ApiErrorCode,
          message: error.issues[0]?.message ?? "The request was invalid.",
          retryable: false,
        },
      },
    };
  }

  return {
    status: 500,
    body: {
      error: {
        code: "INTERNAL_ERROR" satisfies ApiErrorCode,
        message: "Something unexpected happened. Please try again.",
        retryable: true,
      },
    },
  };
}
