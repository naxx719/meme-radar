import "server-only";
import { z } from "zod";
import { prisma } from "../db";
import { describeLlmError, llm } from "../ai/provider";
import { withSource } from "../services/sourceStatus";

const SYSTEM = `You explain decisions made by a deterministic paper-trading simulator on a memecoin research platform.
The simulator uses virtual money only. You did not make the decision and must not change or second-guess it as if you could.
You receive the decision (BUY, SELL or SKIP), the exact rule checks with their values, and the market snapshot.
Write 2–4 short sentences in plain English:
- Explain which facts drove the decision, citing the numbers given.
- Name the main risks visible in the data (thin liquidity, high risk label, young token, extreme moves, missing data).
- Never predict prices or returns, never recommend real trades, never call a token safe.
- If data is missing ("n/a"), say so rather than guessing.`;

const Schema = z.object({ commentary: z.string() });

/** Fill in AI commentary for recent BUY/SELL decisions that lack it (no-op without an LLM). */
export async function commentOnDecisions(limit = 3) {
  const provider = llm();
  if (!provider) return { skipped: "LLM not configured" };
  const pending = await prisma.paperDecision.findMany({
    where: { aiCommentary: null, action: { in: ["BUY", "SELL"] }, ts: { gte: new Date(Date.now() - 24 * 3600000) } },
    orderBy: { ts: "desc" },
    take: limit,
    include: { strategy: { select: { name: true, description: true } } },
  });
  let done = 0;
  for (const d of pending) {
    const prompt = JSON.stringify({ strategy: d.strategy, action: d.action, summary: d.summary, checks: d.checks, snapshot: d.snapshot });
    const res = await withSource("anthropic", async () => {
      try {
        return await provider.generateJson({ system: SYSTEM, prompt, schema: Schema, maxTokens: 4000 });
      } catch (e) {
        throw new Error(describeLlmError(e));
      }
    }, () => 1);
    if (!res) break;
    await prisma.paperDecision.update({ where: { id: d.id }, data: { aiCommentary: res.commentary.slice(0, 1500), aiModel: provider.model } });
    done++;
  }
  return { pending: pending.length, done };
}
