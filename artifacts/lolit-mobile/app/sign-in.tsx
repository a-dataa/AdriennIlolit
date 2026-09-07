import { useSignIn, useSignUp } from "@clerk/clerk-expo";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import * as React from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/useColors";

type Mode = "signin" | "signup";

export default function SignInScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [mode, setMode] = React.useState<Mode>("signin");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [code, setCode] = React.useState("");
  const [pendingVerification, setPendingVerification] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState("");

  const { signIn, setActive: setSignInActive, isLoaded: signInLoaded } = useSignIn();
  const { signUp, setActive: setSignUpActive, isLoaded: signUpLoaded } = useSignUp();

  const handleSignIn = async () => {
    if (!signInLoaded || !signIn) return;
    setLoading(true);
    setError("");
    try {
      const result = await signIn.create({ identifier: email, password });
      if (result.status === "complete") {
        await setSignInActive({ session: result.createdSessionId });
        router.replace("/");
      }
    } catch (e: unknown) {
      const msg = (e as { errors?: { message: string }[] })?.errors?.[0]?.message;
      setError(msg ?? "Bejelentkezési hiba. Ellenőrizd az adataidat.");
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async () => {
    if (!signUpLoaded || !signUp) return;
    setLoading(true);
    setError("");
    try {
      await signUp.create({ emailAddress: email, password });
      await signUp.prepareEmailAddressVerification({ strategy: "email_code" });
      setPendingVerification(true);
    } catch (e: unknown) {
      const msg = (e as { errors?: { message: string }[] })?.errors?.[0]?.message;
      setError(msg ?? "Regisztrációs hiba. Próbáld újra.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async () => {
    if (!signUpLoaded || !signUp) return;
    setLoading(true);
    setError("");
    try {
      const result = await signUp.attemptEmailAddressVerification({ code });
      if (result.status === "complete") {
        await setSignUpActive({ session: result.createdSessionId });
        router.replace("/");
      }
    } catch (e: unknown) {
      const msg = (e as { errors?: { message: string }[] })?.errors?.[0]?.message;
      setError(msg ?? "Érvénytelen kód. Próbáld újra.");
    } finally {
      setLoading(false);
    }
  };

  const s = styles(colors, insets);

  if (pendingVerification) {
    return (
      <KeyboardAvoidingView style={s.container} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
          <View style={s.header}>
            <Text style={s.logo}>Lolit</Text>
            <Text style={s.subtitle}>Erősítsd meg az e-mail címed</Text>
          </View>
          <View style={s.form}>
            <Text style={s.label}>Megerősítő kód</Text>
            <TextInput
              style={s.input}
              value={code}
              onChangeText={setCode}
              placeholder="6 jegyű kód"
              placeholderTextColor={colors.mutedForeground}
              keyboardType="number-pad"
              autoFocus
            />
            {!!error && <Text style={s.errorText}>{error}</Text>}
            <Pressable style={[s.btn, loading && s.btnDisabled]} onPress={handleVerify} disabled={loading}>
              {loading
                ? <ActivityIndicator color={colors.primaryForeground} />
                : <Text style={s.btnText}>Megerősítés</Text>}
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }

  return (
    <KeyboardAvoidingView style={s.container} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
        <View style={s.header}>
          <View style={s.logoContainer}>
            <Text style={s.logo}>Lolit</Text>
          </View>
          <Text style={s.subtitle}>Magyar piactér</Text>
        </View>

        <View style={s.form}>
          <View style={s.tabs}>
            <Pressable
              style={[s.tab, mode === "signin" && s.tabActive]}
              onPress={() => { setMode("signin"); setError(""); }}
            >
              <Text style={[s.tabText, mode === "signin" && s.tabTextActive]}>Bejelentkezés</Text>
            </Pressable>
            <Pressable
              style={[s.tab, mode === "signup" && s.tabActive]}
              onPress={() => { setMode("signup"); setError(""); }}
            >
              <Text style={[s.tabText, mode === "signup" && s.tabTextActive]}>Regisztráció</Text>
            </Pressable>
          </View>

          <Text style={s.label}>E-mail cím</Text>
          <TextInput
            style={s.input}
            value={email}
            onChangeText={setEmail}
            placeholder="pelda@email.hu"
            placeholderTextColor={colors.mutedForeground}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />

          <Text style={s.label}>Jelszó</Text>
          <TextInput
            style={s.input}
            value={password}
            onChangeText={setPassword}
            placeholder="Jelszó"
            placeholderTextColor={colors.mutedForeground}
            secureTextEntry
          />

          {!!error && <Text style={s.errorText}>{error}</Text>}

          <Pressable
            style={[s.btn, loading && s.btnDisabled]}
            onPress={mode === "signin" ? handleSignIn : handleSignUp}
            disabled={loading}
          >
            {loading
              ? <ActivityIndicator color={colors.primaryForeground} />
              : <Text style={s.btnText}>{mode === "signin" ? "Bejelentkezés" : "Regisztráció"}</Text>}
          </Pressable>
        </View>

        <Text style={s.footer}>
          A belépéssel elfogadod a{" "}
          <Text style={{ color: colors.primary }}>Felhasználási feltételeket</Text>.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function styles(colors: ReturnType<typeof useColors>, insets: { top: number; bottom: number }) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    scroll: {
      flexGrow: 1,
      paddingTop: insets.top + 40,
      paddingBottom: insets.bottom + 20,
      paddingHorizontal: 24,
    },
    header: { alignItems: "center", marginBottom: 40 },
    logoContainer: {
      width: 72,
      height: 72,
      borderRadius: 20,
      backgroundColor: colors.primary,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 12,
    },
    logo: {
      fontSize: 28,
      fontWeight: "700" as const,
      fontFamily: "Inter_700Bold",
      color: colors.primaryForeground,
    },
    subtitle: {
      fontSize: 14,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
      marginTop: 4,
    },
    form: {
      backgroundColor: colors.card,
      borderRadius: 16,
      padding: 20,
      borderWidth: 1,
      borderColor: colors.border,
      gap: 4,
    },
    tabs: {
      flexDirection: "row",
      backgroundColor: colors.muted,
      borderRadius: 8,
      padding: 3,
      marginBottom: 16,
    },
    tab: {
      flex: 1,
      paddingVertical: 8,
      borderRadius: 6,
      alignItems: "center",
    },
    tabActive: { backgroundColor: colors.card },
    tabText: {
      fontSize: 14,
      fontFamily: "Inter_500Medium",
      color: colors.mutedForeground,
    },
    tabTextActive: { color: colors.foreground, fontFamily: "Inter_600SemiBold" },
    label: {
      fontSize: 13,
      fontFamily: "Inter_500Medium",
      color: colors.foreground,
      marginTop: 12,
      marginBottom: 6,
    },
    input: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 10,
      paddingHorizontal: 14,
      paddingVertical: 12,
      fontSize: 15,
      fontFamily: "Inter_400Regular",
      color: colors.foreground,
      backgroundColor: colors.background,
    },
    errorText: {
      fontSize: 13,
      color: colors.destructive,
      fontFamily: "Inter_400Regular",
      marginTop: 8,
      textAlign: "center",
    },
    btn: {
      backgroundColor: colors.primary,
      borderRadius: 10,
      paddingVertical: 14,
      alignItems: "center",
      marginTop: 16,
    },
    btnDisabled: { opacity: 0.6 },
    btnText: {
      color: colors.primaryForeground,
      fontSize: 16,
      fontFamily: "Inter_600SemiBold",
    },
    footer: {
      textAlign: "center",
      fontSize: 12,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
      marginTop: 24,
    },
  });
}
