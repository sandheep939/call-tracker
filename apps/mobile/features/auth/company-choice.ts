export type CompanyOption = { id: string; name: string };

export type CompanyChoice =
  | { kind: "no-company" }
  | { kind: "auto"; organizationId: string }
  | { kind: "choose"; options: CompanyOption[] };

/** Decides what to do after sign-in based on the user's companies. */
export function chooseCompany(companies: CompanyOption[]): CompanyChoice {
  if (companies.length === 0) return { kind: "no-company" };
  if (companies.length === 1) {
    return { kind: "auto", organizationId: companies[0].id };
  }
  return { kind: "choose", options: companies };
}
