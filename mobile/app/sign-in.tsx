import { AuthView } from "@clerk/expo/native-components";
import { useAuth } from "@clerk/expo";
import { Redirect } from "expo-router";
import { View } from "react-native";
import { colors } from "../src/theme";

/**
 * Clerk's own prebuilt authentication surface. No custom card, heading,
 * paragraph, field or error rendering lives here.
 */
export default function SignIn() {
  const { isLoaded, isSignedIn } = useAuth();
  if (isLoaded && isSignedIn) return <Redirect href="/(phone)" />;
  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <AuthView mode="signInOrUp" isDismissible={false} />
    </View>
  );
}
