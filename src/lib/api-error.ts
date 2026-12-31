import { NextResponse } from "next/server";
import { DatabaseNotConfiguredError } from "./mongodb";

export function handleApiError(err: unknown) {
  if (err instanceof DatabaseNotConfiguredError) {
    return NextResponse.json(
      {
        error: "MONGODB_NOT_CONFIGURED",
        message: err.message,
      },
      { status: 503 }
    );
  }

  const message =
    err instanceof Error ? err.message : "An unexpected error occurred";
  console.error("[API Error]", err);
  return NextResponse.json({ error: "INTERNAL_ERROR", message }, { status: 500 });
}
