import { formOptions } from "@tanstack/react-form";
import { z } from "zod";

/** Mirrors the server's Better Auth rules (password 8 to 128 characters). */
export const signInSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Enter your email.")
    .pipe(z.email("Enter a valid email address.")),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128, "Password must be at most 128 characters.")
});

export type SignInValues = z.infer<typeof signInSchema>;

export const signInFormOptions = formOptions({
  validators: { onSubmit: signInSchema },
  defaultValues: { email: "", password: "" }
});
