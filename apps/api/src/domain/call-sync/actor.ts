/**
 * The authenticated caller, resolved on the server from the session. The
 * company (organization) id never comes from the request body.
 */
export type Actor = {
  userId: string;
  organizationId: string;
  role: string;
};
