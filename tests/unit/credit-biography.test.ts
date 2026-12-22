import { expect, it } from "vitest";
import { creditBiography } from "../../src/lib/credit-biography";
import { verifiedCreditSeed } from "../../src/lib/credit-catalog";
import { catalogSeed } from "../../src/lib/catalog";
it("summarizes only verified catalog work and groups multiple roles without invented background", () => {
  const text = creditBiography("Sacha Goedegebure", verifiedCreditSeed.filter(credit => credit.personSlug === "sacha-goedegebure"), catalogSeed);
  expect(text).toContain("Big Buck Bunny (director, writer)"); expect(text.match(/Big Buck Bunny/g)).toHaveLength(1); expect(text).not.toContain("Sintel"); expect(text).toContain("rather than a complete career biography");
});
