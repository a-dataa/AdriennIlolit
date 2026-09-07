import { useAuth } from "@clerk/clerk-expo";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import React from "react";
import {
  ActivityIndicator,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/useColors";
import { BEAUTY_SERVICE_TYPE_LABELS } from "@/constants/beauty";
import {
  useGetBeautyProvider,
  useGetBeautyProviderReviews,
  useGetMyBeautyFavorites,
  useAddBeautyFavorite,
  useRemoveBeautyFavorite,
  getGetMyBeautyFavoritesQueryKey,
  getGetBeautyProviderQueryKey,
  getGetBeautyProviderReviewsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

type Service = {
  id: string;
  name: string;
  description?: string | null;
  price: number;
  durationMinutes: number;
  isAvailable: boolean;
  serviceType: string;
};

type Portfolio = { id: string; imageUrl: string; title?: string | null };

type Provider = {
  id: string;
  displayName: string;
  bio?: string | null;
  profileImageUrl?: string | null;
  isVerified: boolean;
  county?: string | null;
  region: string;
  address?: string | null;
  phone?: string | null;
  instagramHandle?: string | null;
  websiteUrl?: string | null;
  rating: number;
  totalReviews: number;
  completedBookings: number;
  services?: Service[];
  portfolio?: Portfolio[];
};

type Review = {
  id: string;
  rating: number;
  reviewText?: string | null;
  customer?: { fullName?: string; username?: string } | null;
};

export default function BeautyProviderProfileScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { isSignedIn } = useAuth();
  const queryClient = useQueryClient();

  const { data, isLoading } = useGetBeautyProvider(id ?? "", {
    query: { enabled: !!id, queryKey: getGetBeautyProviderQueryKey(id ?? "") },
  });
  const p = data as unknown as Provider | undefined;

  const { data: reviewsData } = useGetBeautyProviderReviews(id ?? "", { page: 1, limit: 20 }, {
    query: { enabled: !!id, queryKey: getGetBeautyProviderReviewsQueryKey(id ?? "", { page: 1, limit: 20 }) },
  });
  const reviews = ((reviewsData as unknown as { items?: Review[] } | undefined)?.items) ?? [];

  const { data: favorites, refetch: refetchFavs } = useGetMyBeautyFavorites({
    query: { enabled: isSignedIn === true, queryKey: getGetMyBeautyFavoritesQueryKey() },
  });
  const isFav = ((favorites as unknown as { id: string }[] | undefined) ?? []).some(
    (f) => f.id === id,
  );

  const { mutateAsync: addFav } = useAddBeautyFavorite();
  const { mutateAsync: removeFav } = useRemoveBeautyFavorite();

  const toggleFav = async () => {
    if (!isSignedIn) {
      router.push("/sign-in");
      return;
    }
    try {
      if (isFav) {
        await removeFav({ providerId: id ?? "" });
      } else {
        await addFav({ providerId: id ?? "" });
      }
      queryClient.invalidateQueries({ queryKey: getGetMyBeautyFavoritesQueryKey() });
      refetchFavs();
    } catch {}
  };

  const s = styles(colors, insets);

  if (isLoading || !p) {
    return (
      <View style={[s.container, s.centered]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={s.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.scroll}>
        <View style={s.heroArea}>
          {p.profileImageUrl ? (
            <Image source={{ uri: p.profileImageUrl }} style={s.heroImg} contentFit="cover" />
          ) : (
            <View style={[s.heroImg, s.heroImgPlaceholder]}>
              <Ionicons name="person" size={48} color={colors.primaryForeground} />
            </View>
          )}
          <Pressable
            style={[s.backBtn, { top: Platform.OS === "web" ? 67 : insets.top + 8 }]}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={22} color="#fff" />
          </Pressable>
          <Pressable
            style={[s.favBtn, { top: Platform.OS === "web" ? 67 : insets.top + 8 }]}
            onPress={toggleFav}
          >
            <Ionicons name={isFav ? "heart" : "heart-outline"} size={22} color={isFav ? "#EF4444" : "#fff"} />
          </Pressable>
        </View>

        <View style={s.content}>
          <View style={s.nameRow}>
            <Text style={s.name}>{p.displayName}</Text>
            {p.isVerified && <Ionicons name="checkmark-circle" size={18} color={colors.ilolit} />}
          </View>
          <Text style={s.regionText}>{[p.address, p.county ?? p.region].filter(Boolean).join(", ")}</Text>
          <View style={s.statsRow}>
            {p.totalReviews > 0 && (
              <View style={s.statChip}>
                <Ionicons name="star" size={13} color={colors.secondary} />
                <Text style={s.statChipText}>{p.rating.toFixed(1)} ({p.totalReviews})</Text>
              </View>
            )}
            <View style={s.statChip}>
              <Ionicons name="checkmark-done-outline" size={13} color={colors.mutedForeground} />
              <Text style={s.statChipText}>{p.completedBookings} teljesített foglalás</Text>
            </View>
          </View>

          {p.bio ? <Text style={s.bio}>{p.bio}</Text> : null}

          <View style={s.contactRow}>
            {p.phone && (
              <Pressable style={s.contactChip} onPress={() => Linking.openURL(`tel:${p.phone}`)}>
                <Ionicons name="call-outline" size={14} color={colors.primary} />
                <Text style={s.contactChipText}>{p.phone}</Text>
              </Pressable>
            )}
            {p.instagramHandle && (
              <Pressable
                style={s.contactChip}
                onPress={() => Linking.openURL(`https://instagram.com/${p.instagramHandle?.replace("@", "")}`)}
              >
                <Ionicons name="logo-instagram" size={14} color={colors.primary} />
                <Text style={s.contactChipText}>{p.instagramHandle}</Text>
              </Pressable>
            )}
            {p.websiteUrl && (
              <Pressable style={s.contactChip} onPress={() => Linking.openURL(p.websiteUrl!)}>
                <Ionicons name="globe-outline" size={14} color={colors.primary} />
                <Text style={s.contactChipText}>Weboldal</Text>
              </Pressable>
            )}
          </View>

          <Text style={s.sectionLabel}>Szolgáltatások</Text>
          <View style={s.serviceList}>
            {(p.services ?? []).filter((sv) => sv.isAvailable).map((sv) => (
              <View key={sv.id} style={s.serviceCard}>
                <View style={s.serviceInfo}>
                  <Text style={s.serviceName}>{sv.name}</Text>
                  <Text style={s.serviceMeta}>
                    {BEAUTY_SERVICE_TYPE_LABELS[sv.serviceType] ?? sv.serviceType} · {sv.durationMinutes} perc
                  </Text>
                  {sv.description ? <Text style={s.serviceDesc}>{sv.description}</Text> : null}
                </View>
                <View style={s.serviceAction}>
                  <Text style={s.servicePrice}>{sv.price.toLocaleString("hu-HU")} Ft</Text>
                  <Pressable
                    style={s.bookBtn}
                    onPress={() => router.push(`/beauty/${p.id}/book/${sv.id}` as never)}
                  >
                    <Text style={s.bookBtnText}>Foglalás</Text>
                  </Pressable>
                </View>
              </View>
            ))}
            {(p.services ?? []).filter((sv) => sv.isAvailable).length === 0 && (
              <Text style={s.emptyText}>Jelenleg nincs elérhető szolgáltatás.</Text>
            )}
          </View>

          {(p.portfolio ?? []).length > 0 && (
            <>
              <Text style={s.sectionLabel}>Portfólió</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.portfolioRow}>
                {(p.portfolio ?? []).map((ph) => (
                  <Image key={ph.id} source={{ uri: ph.imageUrl }} style={s.portfolioImg} contentFit="cover" />
                ))}
              </ScrollView>
            </>
          )}

          <Text style={s.sectionLabel}>Értékelések ({reviews.length})</Text>
          {reviews.length === 0 ? (
            <Text style={s.emptyText}>Még nincs értékelés.</Text>
          ) : (
            <View style={s.reviewList}>
              {reviews.map((r) => (
                <View key={r.id} style={s.reviewCard}>
                  <View style={s.reviewHeader}>
                    <Text style={s.reviewAuthor}>{r.customer?.fullName ?? r.customer?.username ?? "Vásárló"}</Text>
                    <View style={s.starsRow}>
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Ionicons
                          key={i}
                          name={i < r.rating ? "star" : "star-outline"}
                          size={12}
                          color={colors.secondary}
                        />
                      ))}
                    </View>
                  </View>
                  {r.reviewText ? <Text style={s.reviewText}>{r.reviewText}</Text> : null}
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

function styles(colors: ReturnType<typeof useColors>, insets: { top: number; bottom: number }) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    centered: { flex: 1, alignItems: "center", justifyContent: "center" },
    scroll: { paddingBottom: (Platform.OS === "web" ? 34 : insets.bottom) + 24 },
    heroArea: { position: "relative" },
    heroImg: { width: "100%", height: 220 },
    heroImgPlaceholder: { backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" },
    backBtn: {
      position: "absolute", left: 16,
      width: 36, height: 36, borderRadius: 18,
      backgroundColor: "rgba(0,0,0,0.4)", alignItems: "center", justifyContent: "center",
    },
    favBtn: {
      position: "absolute", right: 16,
      width: 36, height: 36, borderRadius: 18,
      backgroundColor: "rgba(0,0,0,0.4)", alignItems: "center", justifyContent: "center",
    },
    content: { padding: 16, gap: 10 },
    nameRow: { flexDirection: "row", alignItems: "center", gap: 6 },
    name: { fontSize: 20, fontFamily: "Inter_700Bold", color: colors.foreground },
    regionText: { fontSize: 13, fontFamily: "Inter_400Regular", color: colors.mutedForeground },
    statsRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 2 },
    statChip: {
      flexDirection: "row", alignItems: "center", gap: 4,
      paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8,
      backgroundColor: colors.muted,
    },
    statChipText: { fontSize: 12, fontFamily: "Inter_500Medium", color: colors.mutedForeground },
    bio: { fontSize: 14, fontFamily: "Inter_400Regular", color: colors.foreground, lineHeight: 21, marginTop: 4 },
    contactRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    contactChip: {
      flexDirection: "row", alignItems: "center", gap: 5,
      paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8,
      borderWidth: 1, borderColor: colors.border,
    },
    contactChipText: { fontSize: 12, fontFamily: "Inter_500Medium", color: colors.primary },
    sectionLabel: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: colors.foreground, marginTop: 8 },
    emptyText: { fontSize: 13, fontFamily: "Inter_400Regular", color: colors.mutedForeground },
    serviceList: { gap: 10 },
    serviceCard: {
      flexDirection: "row", justifyContent: "space-between", gap: 10,
      backgroundColor: colors.card, borderRadius: 14,
      borderWidth: 1, borderColor: colors.border, padding: 14,
    },
    serviceInfo: { flex: 1, gap: 2 },
    serviceName: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: colors.foreground },
    serviceMeta: { fontSize: 12, fontFamily: "Inter_400Regular", color: colors.mutedForeground },
    serviceDesc: { fontSize: 12, fontFamily: "Inter_400Regular", color: colors.mutedForeground, marginTop: 2 },
    serviceAction: { alignItems: "flex-end", gap: 6, justifyContent: "space-between" },
    servicePrice: { fontSize: 14, fontFamily: "Inter_700Bold", color: colors.foreground },
    bookBtn: { backgroundColor: colors.primary, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 7 },
    bookBtnText: { color: colors.primaryForeground, fontSize: 12, fontFamily: "Inter_600SemiBold" },
    portfolioRow: { gap: 8 },
    portfolioImg: { width: 110, height: 110, borderRadius: 10 },
    reviewList: { gap: 10 },
    reviewCard: {
      backgroundColor: colors.card, borderRadius: 12,
      borderWidth: 1, borderColor: colors.border, padding: 12, gap: 4,
    },
    reviewHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
    reviewAuthor: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: colors.foreground },
    starsRow: { flexDirection: "row", gap: 1 },
    reviewText: { fontSize: 13, fontFamily: "Inter_400Regular", color: colors.mutedForeground },
  });
}
