import { useAuth, useUser } from "@clerk/clerk-expo";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { Image } from "expo-image";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useQueryClient } from "@tanstack/react-query";

import { useColors } from "@/hooks/useColors";
import { HU_COUNTIES } from "@/constants/beauty";
import {
  useGetMyBeautyProvider,
  useRegisterBeautyProvider,
  useSyncUser,
  useGetUploadUrl,
  getGetMyBeautyProviderQueryKey,
} from "@workspace/api-client-react";

export default function BeautyRegisterScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { isSignedIn } = useAuth();
  const { user } = useUser();
  const queryClient = useQueryClient();

  const { data: myProvider, isLoading: loadingMine } = useGetMyBeautyProvider({
    query: { enabled: isSignedIn === true, queryKey: getGetMyBeautyProviderQueryKey() },
  });

  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [region, setRegion] = useState("");
  const [showRegions, setShowRegions] = useState(false);
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [instagramHandle, setInstagramHandle] = useState("");
  const [profileImageUrl, setProfileImageUrl] = useState<string | undefined>(undefined);
  const [uploading, setUploading] = useState(false);

  const { mutateAsync: syncUser } = useSyncUser();
  const { mutateAsync: registerProvider, isPending } = useRegisterBeautyProvider();
  const { mutateAsync: getUploadUrl } = useGetUploadUrl();

  useEffect(() => {
    if (!loadingMine && myProvider) {
      router.replace("/beauty/dashboard");
    }
  }, [loadingMine, myProvider]);

  const s = styles(colors, insets);

  if (!isSignedIn) {
    return (
      <View style={[s.container, s.centered]}>
        <Ionicons name="person-outline" size={48} color={colors.mutedForeground} />
        <Text style={s.authTitle}>Jelentkezz be a regisztrációhoz</Text>
        <Pressable style={s.authBtn} onPress={() => router.push("/sign-in")}>
          <Text style={s.authBtnText}>Bejelentkezés</Text>
        </Pressable>
      </View>
    );
  }

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
    });
    if (result.canceled || result.assets.length === 0) return;
    try {
      setUploading(true);
      const uri = result.assets[0].uri;
      const ext = uri.split(".").pop()?.toLowerCase() ?? "jpg";
      const mime = ext === "png" ? "image/png" : "image/jpeg";
      const presign = await getUploadUrl({ data: { filename: `beauty-profile-${Date.now()}.${ext}`, contentType: mime, folder: "beauty" } });
      const p = presign as unknown as { uploadUrl: string; url: string };
      await fetch(p.uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": mime },
        body: await (await fetch(uri)).blob(),
      });
      setProfileImageUrl(p.url);
    } catch {
      Alert.alert("Hiba", "Nem sikerült feltölteni a képet.");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async () => {
    if (!displayName.trim() || displayName.trim().length < 2) {
      Alert.alert("Hiányzó adat", "Adj meg egy érvényes márkanevet!");
      return;
    }
    if (!region) {
      Alert.alert("Hiányzó adat", "Válassz megyét!");
      return;
    }
    if (user) {
      try {
        await syncUser({
          data: {
            clerkId: user.id,
            email: user.primaryEmailAddress?.emailAddress || "",
            username: user.username || undefined,
            fullName: user.fullName || undefined,
            avatarUrl: user.imageUrl || undefined,
          },
        });
      } catch {}
    }
    try {
      await registerProvider({
        data: {
          displayName: displayName.trim(),
          bio: bio.trim() || undefined,
          profileImageUrl,
          region,
          county: region,
          address: address.trim() || undefined,
          phone: phone.trim() || undefined,
          instagramHandle: instagramHandle.trim() || undefined,
        },
      });
      await queryClient.invalidateQueries({ queryKey: getGetMyBeautyProviderQueryKey() });
      router.replace("/beauty/dashboard");
    } catch {
      Alert.alert("Hiba", "Nem sikerült létrehozni a szolgáltatói profilt. Próbáld újra.");
    }
  };

  if (loadingMine) {
    return (
      <View style={[s.container, s.centered]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <KeyboardAwareScrollView
      style={s.container}
      contentContainerStyle={s.scroll}
      keyboardShouldPersistTaps="handled"
      bottomOffset={20}
    >
      <View style={s.headerRow}>
        <Pressable style={s.headerBackBtn} onPress={() => router.back()} hitSlop={8}>
          <Ionicons name="arrow-back" size={22} color={colors.foreground} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={s.screenTitle}>Legyél Beauty Lolit szolgáltató</Text>
          <Text style={s.screenSubtitle}>Hozz létre profilt és fogadj foglalásokat.</Text>
        </View>
      </View>

      <View style={s.imageSection}>
        <Pressable style={s.avatarWrap} onPress={pickImage} disabled={uploading}>
          {profileImageUrl ? (
            <Image source={{ uri: profileImageUrl }} style={s.avatar} contentFit="cover" />
          ) : (
            <View style={[s.avatar, s.avatarPlaceholder]}>
              {uploading ? (
                <ActivityIndicator color={colors.primaryForeground} />
              ) : (
                <Ionicons name="camera-outline" size={26} color={colors.primaryForeground} />
              )}
            </View>
          )}
        </Pressable>
        <Text style={s.avatarLabel}>Profilkép</Text>
      </View>

      <View style={s.section}>
        <Text style={s.label}>Márkanév / szolgáltató neve *</Text>
        <TextInput
          style={s.input}
          value={displayName}
          onChangeText={setDisplayName}
          placeholder="pl. Anna Beauty Studio"
          placeholderTextColor={colors.mutedForeground}
        />

        <Text style={s.label}>Bemutatkozás</Text>
        <TextInput
          style={[s.input, s.textArea]}
          value={bio}
          onChangeText={setBio}
          placeholder="Mesélj magadról és a szolgáltatásaidról..."
          placeholderTextColor={colors.mutedForeground}
          multiline
          numberOfLines={4}
          textAlignVertical="top"
        />

        <Text style={s.label}>Megye *</Text>
        <Pressable style={s.input} onPress={() => setShowRegions((v) => !v)}>
          <Text style={region ? s.selectValue : s.selectPlaceholder}>
            {region || "Válassz megyét"}
          </Text>
        </Pressable>
        {showRegions && (
          <ScrollView style={s.regionList} nestedScrollEnabled>
            {HU_COUNTIES.map((c) => (
              <Pressable
                key={c}
                style={s.regionItem}
                onPress={() => {
                  setRegion(c);
                  setShowRegions(false);
                }}
              >
                <Text style={s.regionItemText}>{c}</Text>
              </Pressable>
            ))}
          </ScrollView>
        )}

        <Text style={s.label}>Cím</Text>
        <TextInput
          style={s.input}
          value={address}
          onChangeText={setAddress}
          placeholder="pl. Budapest, Váci út 1."
          placeholderTextColor={colors.mutedForeground}
        />

        <Text style={s.label}>Telefonszám</Text>
        <TextInput
          style={s.input}
          value={phone}
          onChangeText={setPhone}
          placeholder="+36 30 123 4567"
          placeholderTextColor={colors.mutedForeground}
          keyboardType="phone-pad"
        />

        <Text style={s.label}>Instagram</Text>
        <TextInput
          style={s.input}
          value={instagramHandle}
          onChangeText={setInstagramHandle}
          placeholder="@felhasznalonev"
          placeholderTextColor={colors.mutedForeground}
        />
      </View>

      <Pressable
        style={[s.submitBtn, isPending && s.submitBtnDisabled]}
        onPress={handleSubmit}
        disabled={isPending}
      >
        {isPending ? (
          <ActivityIndicator color={colors.primaryForeground} />
        ) : (
          <Text style={s.submitBtnText}>Profil létrehozása</Text>
        )}
      </Pressable>
    </KeyboardAwareScrollView>
  );
}

function styles(colors: ReturnType<typeof useColors>, insets: { top: number; bottom: number }) {
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    centered: { alignItems: "center", justifyContent: "center", gap: 16 },
    scroll: { paddingBottom: (Platform.OS === "web" ? 34 : insets.bottom) + 20 },
    headerRow: {
      flexDirection: "row", alignItems: "center", gap: 10,
      paddingHorizontal: 16, paddingTop: topPad + 16, paddingBottom: 8,
    },
    headerBackBtn: {
      width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center",
      backgroundColor: colors.muted,
    },
    screenTitle: {
      fontSize: 20, fontFamily: "Inter_700Bold", color: colors.foreground,
    },
    screenSubtitle: {
      fontSize: 13, fontFamily: "Inter_400Regular", color: colors.mutedForeground,
      marginTop: 2,
    },
    imageSection: { alignItems: "center", gap: 6, paddingVertical: 12 },
    avatarWrap: {},
    avatar: { width: 84, height: 84, borderRadius: 42 },
    avatarPlaceholder: { backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" },
    avatarLabel: { fontSize: 12, fontFamily: "Inter_500Medium", color: colors.mutedForeground },
    section: {
      marginHorizontal: 16, marginBottom: 16,
      backgroundColor: colors.card, borderRadius: 14,
      borderWidth: 1, borderColor: colors.border, padding: 16, gap: 4,
    },
    label: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: colors.foreground, marginTop: 10, marginBottom: 6 },
    input: {
      borderWidth: 1, borderColor: colors.border, borderRadius: 10,
      paddingHorizontal: 14, paddingVertical: 11,
      fontSize: 15, fontFamily: "Inter_400Regular", color: colors.foreground,
      backgroundColor: colors.background,
    },
    textArea: { height: 90, paddingTop: 11 },
    selectValue: { fontSize: 15, fontFamily: "Inter_400Regular", color: colors.foreground },
    selectPlaceholder: { fontSize: 15, fontFamily: "Inter_400Regular", color: colors.mutedForeground },
    regionList: {
      maxHeight: 200, marginTop: 6, borderWidth: 1, borderColor: colors.border,
      borderRadius: 10, backgroundColor: colors.background,
    },
    regionItem: { paddingHorizontal: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.border },
    regionItemText: { fontSize: 13, fontFamily: "Inter_400Regular", color: colors.foreground },
    submitBtn: {
      marginHorizontal: 16, marginTop: 8,
      backgroundColor: colors.primary, borderRadius: 14,
      paddingVertical: 16, alignItems: "center",
    },
    submitBtnDisabled: { opacity: 0.6 },
    submitBtnText: { color: colors.primaryForeground, fontSize: 16, fontFamily: "Inter_600SemiBold" },
    authTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: colors.foreground },
    authBtn: { backgroundColor: colors.primary, borderRadius: 10, paddingHorizontal: 32, paddingVertical: 12 },
    authBtnText: { color: colors.primaryForeground, fontSize: 15, fontFamily: "Inter_600SemiBold" },
  });
}
