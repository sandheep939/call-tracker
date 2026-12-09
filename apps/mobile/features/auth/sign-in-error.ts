type AuthError = { status?: number; code?: string } | null | undefined;

/** Maps a Better Auth sign-in error to a message without revealing which part was wrong. */
export function describeSignInError(error: AuthError): string {
  const isWrongCredentials =
    error?.status === 401 || error?.code === "INVALID_EMAIL_OR_PASSWORD";
  return isWrongCredentials
    ? "Wrong email or password."
    : "Could not sign in. Check your connection and try again.";
}
