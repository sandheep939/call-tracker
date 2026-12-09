import { Text, View } from "react-native";

import { ButtonText } from "@/components/ui/button";
import { useAppForm } from "@/components/forms/form-core";
import {
  signInFormOptions,
  signInSchema,
  type SignInValues
} from "@/features/auth/sign-in.schema";

type Props = {
  error: string | null;
  onSubmit: (values: SignInValues) => Promise<void>;
};

export function SignInForm({ error, onSubmit }: Props) {
  const form = useAppForm({
    ...signInFormOptions,
    onSubmit: ({ value }) => onSubmit(signInSchema.parse(value))
  });

  return (
    <form.AppForm>
      <View className="gap-4">
        <form.AppField name="email">
          {(field) => (
            <field.FormInput
              labelProps={{ children: "Work email" }}
              placeholder="you@company.com"
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
            />
          )}
        </form.AppField>
        <form.AppField name="password">
          {(field) => (
            <field.FormInput
              isPasswordType
              labelProps={{ children: "Password" }}
              placeholder="Password"
              autoCapitalize="none"
              autoComplete="password"
            />
          )}
        </form.AppField>
        {error ? (
          <Text accessibilityRole="alert" className="text-sm text-destructive">
            {error}
          </Text>
        ) : null}
        <form.SubmitButton onPress={() => form.handleSubmit()}>
          <ButtonText>Sign in</ButtonText>
        </form.SubmitButton>
      </View>
    </form.AppForm>
  );
}
