import { NextResponse } from "next/server";
import { checkAnthropic } from "@/lib/anthropic";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

function describe(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (typeof err === "object" && err !== null && "message" in err) {
    return String((err as { message: unknown }).message);
  }
  return String(err);
}

/**
 * GET /api/health
 * Validates the Anthropic key and model id via the models endpoint, which bills
 * no tokens. Returns 200 only when the key is live. This is the auditor's one
 * external dependency, so a green check means the audit path can run.
 */
export async function GET() {
  const checks: Record<string, string> = {};

  try {
    await checkAnthropic();
    checks.anthropic = "ok";
  } catch (err) {
    checks.anthropic = describe(err);
  }

  const ok = Object.values(checks).every((v) => v === "ok");
  return NextResponse.json({ ok, checks }, { status: ok ? 200 : 503 });
}
