import { useAuth, useUser } from "@clerk/clerk-expo";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { router } from "expo-router";
import React from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQueryClient } from "@tanstack/react-query";

import { ListingCard } from "@/components/ListingCard";
import { useColors } from "@/hooks/useColors";
import { ListingImageLike } from "@/utils/imageUrl";
import {
  useGetMe,
  useGetDashboardStats,
  useGetMyFavorites,
  useUpdateMe,
  getGetMeQueryKey,
  getGetDashboardStatsQueryKey,
  getGetMyFavoritesQueryKey,
} from "@workspace/api-client-react";

type TabKey = "listings" | "favorites";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function debounce<T extends (...args: any[]) => void>(fn: T, ms: number): T {
  let timer: ReturnType<typeof setTimeout>;
  return ((...args: any[]) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  }) as T;
}

type UsernameStatus = "idle" | "checking" | "available" | "taken" | "invalid" | "same";

export default function ProfileScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { isSignedIn, signOut } = useAuth();
  const { user } = useUser();
  const [activeTab, setActiveTab] = React.useState<TabKey>("listings");
  const [usernameExpanded, setUsernameExpanded] = React.useState(false);
  const [newUsername, setNewUsername] = React.useState("");
  const [usernameStatus, setUsernameStatus] = React.useState<UsernameStatus>("idle");
  const [isSavingUsername, setIsSavingUsername] = React.useState(false);
  const queryClient = useQueryClient();
  const updateMe = useUpdateMe();

  const { data: me } = useGetMe({ query: { enabled: isSignedIn === true, queryKey: getGetMeQueryKey() } });
  const { data: stats } = useGetDashboardStats({ query: { enabled: isSignedIn === true, queryKey: getGetDashboardStatsQueryKey() } });
  const favParams = { page: 1, limit: 24 };
  const { data: favorites } = useGetMyFavorites(
    favParams,
    { query: { enabled: isSignedIn === true && activeTab === "favorites", queryKey: getGetMyFavoritesQueryKey(favParams) } }
  );

  const profile = me as unknown as {
    displayName?: string;
    username?: string;
    avatarUrl?: string;
    bio?: string;
    reviewCount?: number;
    avgRating?: number;
    listingCount?: number;
    soldCount?: number;
    usernameSet?: boolean;
    usernameChangedAt?: string | null;
    createdAt?: string;
  } | undefined;

  const dashStats = stats as unknown as {
    activeListings?: number;
    totalSales?: number;
    totalPurchases?: number;
    unreadMessages?: number;
  } | undefined;

  const favItems = (favorites as unknown as { items?: { id: string; title: string; price: number; images: ListingImageLike[]; condition: string; listingType: string }[] } | undefined)?.items ?? [];

  const cooldownDaysLeft = React.useMemo(() => {
    if (!profile?.usernameChangedAt) return null;
    const ref = new Date(profile.usernameChangedAt);
    const daysSince = (Date.now() - ref.getTime()) / (1000 * 60 * 60 * 24);
    if (daysSince >= 30) return null;
    return Math.ceil(30 - daysSince);
  }, [profile?.usernameChangedAt]);

  const checkAvailability = React.useCallback(
    debounce(async (val: string, currentUsername: string) => {
      if (!val) { setUsernameStatus("idle"); return; }
      if (val === currentUsername) { setUsernameStatus("same"); return; }
      if (!/^[a-zA-Z0-9_]{3,30}$/.test(val)) { setUsernameStatus("invalid"); return; }
      setUsernameStatus("checking");
      try {
        const baseUrl = process.env.EXPO_PUBLIC_DOMAIN
          ? `https://${process.env.EXPO_PUBLIC_DOMAIN}`
          : "";
        const res = await fetch(`${baseUrl}/api/users/${encodeURIComponent(val)}`);
        setUsernameStatus(res.status === 404 ? "available" : "taken");
      } catch {
        setUsernameStatus("idle");
      }
    }, 400),
    [],
  );

  React.useEffect(() => {
    if (!newUsername.trim()) {
      setUsernameStatus("idle");
      return;
    }
    setUsernameStatus("checking");
    checkAvailability(newUsername.trim(), profile?.username ?? "");
  }, [newUsername, profile?.username]);

  const canSaveUsername =
    newUsername.trim() !== "" &&
    usernameStatus === "available" &&
    !isSavingUsername &&
    cooldownDaysLeft === null;

  const handleSaveUsername = async () => {
    if (!canSaveUsername) return;
    setIsSavingUsername(true);
    try {
      await updateMe.mutateAsync({ data: { username: newUsername.trim() } });
      await queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
      setNewUsername("");
      setUsernameStatus("idle");
      setUsernameExpanded(false);
      Alert.alert("Siker", "Felhasználónév sikeresen módosítva!");
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { error?: string } } })?.response?.data?.error ??
        "Nem sikerült a módosítás. Próbáld újra!";
      Alert.alert("Hiba", msg);
    } finally {
      setIsSavingUsername(false);
    }
  };

  const s = styles(colors, insets);

  if (!isSignedIn) {
    return (
      <View style={[s.container, s.centered]}>
        <Ionicons name="person-circle-outline" size={64} color={colors.mutedForeground} />
        <Text style={s.authTitle}>Profilod megtekintéséhez jelentkezz be</Text>
        <Pressable style={s.authBtn} onPress={() => router.push("/sign-in")}>
          <Text style={s.authBtnText}>Bejelentkezés</Text>
        </Pressable>
      </View>
    );
  }

  const handleSignOut = () => {
    Alert.alert("Kijelentkezés", "Biztosan ki szeretnél jelentkezni?", [
      { text: "Mégse", style: "cancel" },
      { text: "Kijelentkezés", style: "destructive", onPress: () => signOut() },
    ]);
  };

  const avatarUri = profile?.avatarUrl ?? user?.imageUrl;
  const displayName = profile?.displayName ?? user?.fullName ?? profile?.username ?? user?.username ?? "Felhasználó";

  const statusColor =
    usernameStatus === "available" ? "#10B981" :
    usernameStatus === "taken" || usernameStatus === "invalid" ? "#EF4444" :
    "#9CA3AF";

  const statusLabel =
    usernameStatus === "checking" ? "Ellenőrzés..." :
    usernameStatus === "available" ? "✓ Szabad!" :
    usernameStatus === "taken" ? "✗ Ez a név már foglalt" :
    usernameStatus === "invalid" ? "3-30 karakter, csak betű, szám és _" :
    usernameStatus === "same" ? "Ez már a jelenlegi neved" :
    "";

  return (
    <ScrollView style={s.container} contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
      <View style={s.profileCard}>
        <View style={s.profileHeader}>
          {avatarUri ? (
            <Image source={{ uri: avatarUri }} style={s.avatar} contentFit="cover" />
          ) : (
            <View style={[s.avatar, s.avatarPlaceholder]}>
              <Ionicons name="person" size={36} color={colors.primaryForeground} />
            </View>
          )}
          <View style={s.profileInfo}>
            <Text style={s.displayName}>{displayName}</Text>
            {profile?.username && <Text style={s.username}>@{profile.username}</Text>}
            {(profile?.avgRating ?? 0) > 0 && (
              <View style={s.ratingRow}>
                <Ionicons name="star" size={14} color={colors.secondary} />
                <Text style={s.rating}>{profile?.avgRating?.toFixed(1)} ({profile?.reviewCount} értékelés)</Text>
              </View>
            )}
          </View>
          <Pressable style={s.signOutBtn} onPress={handleSignOut}>
            <Ionicons name="log-out-outline" size={22} color={colors.mutedForeground} />
          </Pressable>
        </View>

        <View style={s.statsRow}>
          <View style={s.statItem}>
            <Text style={s.statValue}>{dashStats?.activeListings ?? 0}</Text>
            <Text style={s.statLabel}>Aktív</Text>
          </View>
          <View style={s.statDivider} />
          <View style={s.statItem}>
            <Text style={s.statValue}>{dashStats?.totalSales ?? 0}</Text>
            <Text style={s.statLabel}>Eladva</Text>
          </View>
          <View style={s.statDivider} />
          <View style={s.statItem}>
            <Text style={s.statValue}>{dashStats?.totalPurchases ?? 0}</Text>
            <Text style={s.statLabel}>Vásárlás</Text>
          </View>
          <View style={s.statDivider} />
          <View style={s.statItem}>
            <Text style={s.statValue}>{dashStats?.unreadMessages ?? 0}</Text>
            <Text style={s.statLabel}>Üzenet</Text>
          </View>
        </View>
      </View>

      <View style={s.tabsContainer}>
        <Pressable
          style={[s.tabBtn, activeTab === "listings" && s.tabBtnActive]}
          onPress={() => setActiveTab("listings")}
        >
          <Ionicons name="grid-outline" size={16} color={activeTab === "listings" ? colors.primary : colors.mutedForeground} />
          <Text style={[s.tabBtnText, activeTab === "listings" && s.tabBtnTextActive]}>Hirdetések</Text>
        </Pressable>
        <Pressable
          style={[s.tabBtn, activeTab === "favorites" && s.tabBtnActive]}
          onPress={() => setActiveTab("favorites")}
        >
          <Ionicons name="heart-outline" size={16} color={activeTab === "favorites" ? colors.primary : colors.mutedForeground} />
          <Text style={[s.tabBtnText, activeTab === "favorites" && s.tabBtnTextActive]}>Kedvencek</Text>
        </Pressable>
      </View>

      {activeTab === "favorites" && (
        <View style={s.gridContainer}>
          {favItems.length === 0 ? (
            <View style={s.emptyState}>
              <Ionicons name="heart-outline" size={40} color={colors.mutedForeground} />
              <Text style={s.emptyText}>Nincs kedvenc hirdetés</Text>
            </View>
          ) : (
            <View style={s.grid}>
              {favItems.map((item) => (
                <View key={item.id} style={s.cardWrapper}>
                  <ListingCard
                    id={item.id}
                    title={item.title}
                    price={item.price}
                    images={item.images}
                    condition={item.condition}
                    listingType={item.listingType}
                    isFavorited
                  />
                </View>
              ))}
            </View>
          )}
        </View>
      )}

      {activeTab === "listings" && (
        <View style={{ paddingHorizontal: 16, gap: 12 }}>
          <Pressable style={s.menuRow} onPress={() => router.push("/transactions")}>
            <View style={s.menuIconWrap}>
              <Ionicons name="receipt-outline" size={20} color={colors.primary} />
            </View>
            <Text style={s.menuLabel}>Tranzakcióim</Text>
            <Ionicons name="chevron-forward" size={16} color={colors.mutedForeground} />
          </Pressable>

          <Pressable
            style={s.menuRow}
            onPress={() => setUsernameExpanded((v) => !v)}
          >
            <View style={s.menuIconWrap}>
              <Ionicons name="at-outline" size={20} color={colors.primary} />
            </View>
            <Text style={s.menuLabel}>Felhasználónév módosítása</Text>
            <Ionicons
              name={usernameExpanded ? "chevron-up" : "chevron-down"}
              size={16}
              color={colors.mutedForeground}
            />
          </Pressable>

          {usernameExpanded && (
            <View style={s.usernamePanel}>
              <Text style={s.usernameCurrent}>
                Jelenlegi: <Text style={{ color: colors.primary }}>@{profile?.username}</Text>
              </Text>

              {cooldownDaysLeft !== null ? (
                <View style={s.cooldownBanner}>
                  <Ionicons name="time-outline" size={16} color="#92400E" />
                  <Text style={s.cooldownText}>
                    A felhasználónevet legkorábban{" "}
                    <Text style={{ fontFamily: "Inter_700Bold" }}>{cooldownDaysLeft} nap</Text>
                    {" "}múlva módosíthatod.
                  </Text>
                </View>
              ) : (
                <>
                  <View style={s.inputRow}>
                    <Text style={s.atSign}>@</Text>
                    <TextInput
                      style={s.input}
                      value={newUsername}
                      onChangeText={(v) => setNewUsername(v.replace(/[^a-zA-Z0-9_]/g, ""))}
                      placeholder={profile?.username ?? "uj_nev_42"}
                      placeholderTextColor="#9CA3AF"
                      autoCapitalize="none"
                      autoCorrect={false}
                      maxLength={30}
                    />
                    {usernameStatus === "checking" && (
                      <ActivityIndicator size="small" color={colors.mutedForeground} style={{ marginLeft: 8 }} />
                    )}
                    {usernameStatus === "available" && (
                      <Ionicons name="checkmark-circle" size={18} color="#10B981" style={{ marginLeft: 8 }} />
                    )}
                    {(usernameStatus === "taken" || usernameStatus === "invalid") && (
                      <Ionicons name="close-circle" size={18} color="#EF4444" style={{ marginLeft: 8 }} />
                    )}
                  </View>
                  {newUsername.trim() !== "" && statusLabel !== "" && (
                    <Text style={[s.statusText, { color: statusColor }]}>{statusLabel}</Text>
                  )}
                  <Text style={s.hint}>3-30 karakter, betűk, számok és _. 30 naponként egyszer módosítható.</Text>
                  <Pressable
                    style={[s.saveBtn, !canSaveUsername && s.saveBtnDisabled]}
                    onPress={handleSaveUsername}
                    disabled={!canSaveUsername}
                  >
                    {isSavingUsername ? (
                      <ActivityIndicator color="#fff" size="small" />
                    ) : (
                      <Text style={s.saveBtnText}>Mentés</Text>
                    )}
                  </Pressable>
                </>
              )}
            </View>
          )}

          <View style={{ marginTop: 12, alignItems: "center", gap: 10 }}>
            <Ionicons name="bag-outline" size={40} color={colors.mutedForeground} />
            <Text style={s.emptyText}>Saját hirdetéseid</Text>
            <Pressable style={s.sellBtn} onPress={() => router.push("/(tabs)/sell")}>
              <Ionicons name="add" size={18} color={colors.primaryForeground} />
              <Text style={s.sellBtnText}>Új hirdetés</Text>
            </Pressable>
          </View>
        </View>
      )}
    </ScrollView>
  );
}

function styles(colors: ReturnType<typeof useColors>, insets: { top: number; bottom: number }) {
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    centered: { flex: 1, alignItems: "center", justifyContent: "center", gap: 16, paddingHorizontal: 32 },
    scroll: { paddingBottom: (Platform.OS === "web" ? 34 : insets.bottom) + 80 },
    profileCard: {
      margin: 16,
      backgroundColor: colors.card,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.border,
      overflow: "hidden",
      marginTop: topPad + 16,
    },
    profileHeader: {
      flexDirection: "row",
      alignItems: "center",
      padding: 16,
      gap: 12,
    },
    avatar: { width: 72, height: 72, borderRadius: 36 },
    avatarPlaceholder: { backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" },
    profileInfo: { flex: 1, gap: 2 },
    displayName: { fontSize: 18, fontFamily: "Inter_700Bold", color: colors.foreground },
    username: { fontSize: 13, fontFamily: "Inter_400Regular", color: colors.mutedForeground },
    ratingRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 2 },
    rating: { fontSize: 13, fontFamily: "Inter_500Medium", color: colors.foreground },
    signOutBtn: { padding: 8 },
    statsRow: {
      flexDirection: "row",
      borderTopWidth: 1,
      borderTopColor: colors.border,
      paddingVertical: 12,
    },
    statItem: { flex: 1, alignItems: "center", gap: 2 },
    statValue: { fontSize: 18, fontFamily: "Inter_700Bold", color: colors.primary },
    statLabel: { fontSize: 11, fontFamily: "Inter_400Regular", color: colors.mutedForeground },
    statDivider: { width: 1, backgroundColor: colors.border },
    tabsContainer: {
      flexDirection: "row",
      marginHorizontal: 16,
      backgroundColor: colors.muted,
      borderRadius: 10,
      padding: 3,
      marginBottom: 16,
    },
    tabBtn: {
      flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center",
      paddingVertical: 9, borderRadius: 8, gap: 6,
    },
    tabBtnActive: { backgroundColor: colors.card },
    tabBtnText: { fontSize: 13, fontFamily: "Inter_500Medium", color: colors.mutedForeground },
    tabBtnTextActive: { color: colors.primary, fontFamily: "Inter_600SemiBold" },
    gridContainer: { paddingHorizontal: 12 },
    grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    cardWrapper: { width: "48%" },
    emptyState: { alignItems: "center", paddingVertical: 40, gap: 10 },
    emptyText: { fontSize: 15, fontFamily: "Inter_500Medium", color: colors.mutedForeground },
    sellBtn: {
      flexDirection: "row", alignItems: "center", gap: 6,
      backgroundColor: colors.primary, borderRadius: 10,
      paddingHorizontal: 20, paddingVertical: 10,
    },
    sellBtnText: { color: colors.primaryForeground, fontSize: 14, fontFamily: "Inter_600SemiBold" },
    authTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: colors.foreground, textAlign: "center" },
    authBtn: { backgroundColor: colors.primary, borderRadius: 10, paddingHorizontal: 32, paddingVertical: 12 },
    authBtnText: { color: colors.primaryForeground, fontSize: 15, fontFamily: "Inter_600SemiBold" },
    menuRow: {
      flexDirection: "row", alignItems: "center", gap: 12,
      backgroundColor: colors.card, borderRadius: 12, padding: 14,
      borderWidth: 1, borderColor: colors.border, width: "100%",
    },
    menuIconWrap: {
      width: 36, height: 36, borderRadius: 10,
      backgroundColor: colors.primary + "18",
      alignItems: "center", justifyContent: "center",
    },
    menuLabel: { flex: 1, fontSize: 15, fontFamily: "Inter_500Medium", color: colors.foreground },
    usernamePanel: {
      backgroundColor: colors.card,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 16,
      gap: 12,
    },
    usernameCurrent: {
      fontSize: 13,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
    },
    cooldownBanner: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 8,
      backgroundColor: "#FEF3C7",
      borderRadius: 8,
      padding: 12,
    },
    cooldownText: {
      flex: 1,
      fontSize: 13,
      fontFamily: "Inter_400Regular",
      color: "#92400E",
      lineHeight: 18,
    },
    inputRow: {
      flexDirection: "row", alignItems: "center",
      borderWidth: 1, borderColor: colors.border,
      borderRadius: 10, backgroundColor: colors.background,
      paddingHorizontal: 12,
    },
    atSign: { fontSize: 16, color: "#9CA3AF", marginRight: 4 },
    input: {
      flex: 1, height: 44, fontSize: 14,
      color: colors.foreground, fontFamily: "monospace",
    },
    statusText: { fontSize: 12, fontFamily: "Inter_400Regular" },
    hint: { fontSize: 11, fontFamily: "Inter_400Regular", color: colors.mutedForeground },
    saveBtn: {
      backgroundColor: colors.primary, borderRadius: 10,
      paddingVertical: 12, alignItems: "center",
    },
    saveBtnDisabled: { opacity: 0.4 },
    saveBtnText: { color: colors.primaryForeground, fontSize: 14, fontFamily: "Inter_600SemiBold" },
  });
}
