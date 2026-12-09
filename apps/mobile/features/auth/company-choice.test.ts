import { describe, expect, it } from "vitest";

import { chooseCompany } from "@/features/auth/company-choice";

describe("chooseCompany", () => {
  it("TEST-SYNCMOB-014 reports when the user has no company", () => {
    expect(chooseCompany([])).toEqual({ kind: "no-company" });
  });

  it("TEST-SYNCMOB-015 selects the only company automatically", () => {
    expect(chooseCompany([{ id: "org_a", name: "A" }])).toEqual({
      kind: "auto",
      organizationId: "org_a"
    });
  });

  it("TEST-SYNCMOB-016 asks the user to choose between several companies", () => {
    const options = [
      { id: "org_a", name: "A" },
      { id: "org_b", name: "B" }
    ];
    expect(chooseCompany(options)).toEqual({ kind: "choose", options });
  });
});
