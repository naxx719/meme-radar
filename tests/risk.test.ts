import { describe, expect, it } from "vitest";
import { assessRisk, type RiskInput, type SecuritySignals } from "@/server/analysis/risk";

const now = new Date("2026-12-12T12:00:00Z");
const base = (o: Partial<RiskInput> = {}): RiskInput => ({
  now,
  symbol: "TEST",
  name: "Test",
  launchedAt: new Date(now.getTime() - 10 * 86400000),
  priceUsd: 0.01,
  liquidityUsd: 250_000,
  marketCap: 2_000_000,
  fdv: 2_000_000,
  volume24h: 400_000,
  priceChange1h: 2,
  buys24h: 500,
  sells24h: 450,
  hasSocialLinks: true,
  security: [],
  ...o,
});
const cleanSec: SecuritySignals = { provider: "goplus", fetchedAt: now.toISOString(), isHoneypot: false, isOpenSource: true, isMintable: false, buyTax: 0, sellTax: 0, top10Pct: 18, topHolderPct: 4, holderCount: 4000 };

describe("risk engine", () => {
  it("never reports LOW without security or holder data (insufficient data)", () => {
    const r = assessRisk(base());
    expect(r.factors).toHaveLength(0);
    expect(r.level).toBe("INSUFFICIENT_DATA");
    expect(r.summary).toMatch(/Not enough data/);
  });

  it("reports LOW detected risk with market + security data and no findings, without claiming safety", () => {
    const r = assessRisk(base({ security: [cleanSec] }));
    expect(r.level).toBe("LOW");
    expect(r.summary).toMatch(/not a guarantee of safety/);
    expect(r.summary.toLowerCase()).not.toContain("is safe");
  });

  it("flags honeypots as critical → HIGH, with provider attribution", () => {
    const r = assessRisk(base({ security: [{ ...cleanSec, isHoneypot: true }] }));
    expect(r.level).toBe("HIGH");
    const f = r.factors.find((x) => x.code === "HONEYPOT");
    expect(f?.severity).toBe("critical");
    expect(f?.source).toContain("goplus");
  });

  it("flags extremely low liquidity with the actual value in the explanation", () => {
    const r = assessRisk(base({ liquidityUsd: 4200, security: [cleanSec] }));
    const f = r.factors.find((x) => x.code === "LOW_LIQUIDITY");
    expect(f).toBeDefined();
    expect(f!.detail).toContain("$4,200");
    expect(r.level).not.toBe("LOW");
  });

  it("detects liquidity removal from history (possible rug)", () => {
    const t = (h: number) => new Date(now.getTime() - h * 3600000);
    const r = assessRisk(
      base({
        liquidityUsd: 20_000,
        security: [cleanSec],
        liquidityHistory: [
          { ts: t(5), liquidityUsd: 120_000 },
          { ts: t(3), liquidityUsd: 118_000 },
          { ts: t(0), liquidityUsd: 20_000 },
        ],
      }),
    );
    expect(r.factors.find((x) => x.code === "LIQUIDITY_PULLED")?.severity).toBe("critical");
    expect(r.level).toBe("HIGH");
  });

  it("flags concentrated ownership and creator holdings", () => {
    const r = assessRisk(base({ security: [{ ...cleanSec, top10Pct: 72, topHolderPct: 35, creatorPct: 22 }] }));
    const codes = r.factors.map((f) => f.code);
    expect(codes).toContain("HOLDER_CONCENTRATION");
    expect(codes).toContain("WHALE_HOLDER");
    expect(codes).toContain("CREATOR_HOLDINGS");
    expect(r.level).toBe("HIGH");
  });

  it("flags dangerous permissions only when ownership is not renounced", () => {
    const mintable = assessRisk(base({ security: [{ ...cleanSec, isMintable: true, ownerRenounced: false }] }));
    expect(mintable.factors.map((f) => f.code)).toContain("MINTABLE");
    const renounced = assessRisk(base({ security: [{ ...cleanSec, isMintable: true, ownerRenounced: true }] }));
    expect(renounced.factors.map((f) => f.code)).not.toContain("MINTABLE");
  });

  it("does not let a good third-party score remove warnings", () => {
    const r = assessRisk(base({ security: [{ ...cleanSec, isOpenSource: false }, { provider: "rugcheck", fetchedAt: now.toISOString(), externalScore: { name: "RugCheck score", value: 1, scale: "low is good" } }] }));
    expect(r.factors.map((f) => f.code)).toContain("UNVERIFIED_CONTRACT");
    expect(r.level).not.toBe("LOW");
  });

  it("treats buys-without-sells as possible honeypot behaviour", () => {
    const r = assessRisk(base({ buys24h: 300, sells24h: 0, security: [cleanSec] }));
    expect(r.factors.find((f) => f.code === "NO_SELLS")?.severity).toBe("high");
  });

  it("flags possible fake engagement when most mentions are spam", () => {
    const r = assessRisk(base({ security: [cleanSec], social: { mentions24h: 4, spamMentions24h: 16 } }));
    expect(r.factors.map((f) => f.code)).toContain("FAKE_ENGAGEMENT");
  });

  it("surfaces impersonation matches", () => {
    const r = assessRisk(base({ security: [cleanSec], impersonation: [{ severity: "high", title: "Possible impersonation of Pepe", detail: "…", known: "PEPE" }] }));
    expect(r.factors.find((f) => f.code === "IMPERSONATION")?.severity).toBe("high");
  });

  it("reports coverage between 0 and 1 and sorts factors by severity", () => {
    const r = assessRisk(base({ liquidityUsd: 3000, security: [{ ...cleanSec, isHoneypot: true }] }));
    expect(r.coverage).toBeGreaterThan(0);
    expect(r.coverage).toBeLessThanOrEqual(1);
    expect(r.factors[0].severity).toBe("critical");
  });
});
