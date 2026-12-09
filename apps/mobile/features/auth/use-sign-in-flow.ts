import { useRouter } from "expo-router";
import { useState } from "react";

import {
  chooseCompany,
  type CompanyOption
} from "@/features/auth/company-choice";
import { describeSignInError } from "@/features/auth/sign-in-error";
import type { SignInValues } from "@/features/auth/sign-in.schema";
import { registerCallSyncTask } from "@/features/call-sync/background-task";
import { authClient } from "@/lib/auth-client";

export type SignInStep =
  | { kind: "credentials" }
  | { kind: "choose"; options: CompanyOption[] }
  | { kind: "no-company" };

/** Sign-in, then pick the company whose calls this phone reports. */
export function useSignInFlow() {
  const router = useRouter();
  const [step, setStep] = useState<SignInStep>({ kind: "credentials" });
  const [error, setError] = useState<string | null>(null);

  async function selectCompany(organizationId: string) {
    const result = await authClient.organization.setActive({ organizationId });
    if (result.error) {
      setError("Could not select the company. Try again.");
      return;
    }
    await registerCallSyncTask();
    router.replace("/call-log");
  }

  async function resolveCompany() {
    const { data, error: listError } = await authClient.organization.list();
    if (listError || !data) {
      setError("Could not load your companies. Try again.");
      return;
    }
    const choice = chooseCompany(data.map(({ id, name }) => ({ id, name })));
    if (choice.kind === "auto") {
      await selectCompany(choice.organizationId);
      return;
    }
    setStep(choice);
  }

  async function signIn(values: SignInValues) {
    setError(null);
    const result = await authClient.signIn.email(values);
    if (result.error) {
      setError(describeSignInError(result.error));
      return;
    }
    await resolveCompany();
  }

  async function signOut() {
    await authClient.signOut();
    setStep({ kind: "credentials" });
  }

  return { step, error, signIn, selectCompany, resolveCompany, signOut };
}
