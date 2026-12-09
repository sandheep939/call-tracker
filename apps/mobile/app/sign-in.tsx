import { Redirect } from "expo-router";
import { ScrollView, Text, View } from "react-native";

import { Button, ButtonText } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { CompanyPicker } from "@/features/auth/components/company-picker";
import { SignInForm } from "@/features/auth/components/sign-in-form";
import { useSignInFlow } from "@/features/auth/use-sign-in-flow";
import { authClient } from "@/lib/auth-client";

export default function SignInScreen() {
  const { step, error, signIn, selectCompany, resolveCompany, signOut } =
    useSignInFlow();
  const { data: session } = authClient.useSession();

  if (session?.session.activeOrganizationId) {
    return <Redirect href="/call-log" />;
  }
  const isSignedInWithoutCompany =
    Boolean(session) && step.kind === "credentials";

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerClassName="items-center p-4"
    >
      <Card className="w-full max-w-xl">
        <CardHeader>
          <Text className="text-2xl font-bold text-foreground">Sign in</Text>
          <Text className="text-muted-foreground">
            Use the account your company admin created for you.
          </Text>
        </CardHeader>
        <CardContent className="gap-4">
          {isSignedInWithoutCompany ? (
            <Button onPress={resolveCompany}>
              <ButtonText>Continue as {session?.user.email}</ButtonText>
            </Button>
          ) : null}
          {step.kind === "credentials" && !session ? (
            <SignInForm error={error} onSubmit={signIn} />
          ) : null}
          {step.kind === "choose" ? (
            <CompanyPicker options={step.options} onSelect={selectCompany} />
          ) : null}
          {step.kind === "no-company" ? (
            <View className="gap-3">
              <Text className="text-foreground">
                You are not a member of any company yet. Ask your admin to add
                you, then sign in again.
              </Text>
              <Button variant="outline" onPress={signOut}>
                <ButtonText className="text-foreground">Sign out</ButtonText>
              </Button>
            </View>
          ) : null}
          {step.kind !== "credentials" && error ? (
            <Text
              accessibilityRole="alert"
              className="text-sm text-destructive"
            >
              {error}
            </Text>
          ) : null}
        </CardContent>
      </Card>
    </ScrollView>
  );
}
