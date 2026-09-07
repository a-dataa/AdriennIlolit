import { useAuth } from "@clerk/clerk-expo";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { router } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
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

import { useColors } from "@/hooks/useColors";
import { BEAUTY_SERVICE_TYPES, HU_COUNTIES } from "@/constants/beauty";
import { useGetBeautyProviders } from "@workspace/api-client-react";

type Provider = {
  id: string;
  displayName: string;
  profileImageUrl?: string | null;
  isVerified: boolean;
  county?: string | null;
  region: string;
  rating: number;
  totalReviews: number;
};

export default function BeautyHomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { isSignedIn } = useAuth();

  const [search, setSearch] = useState("");
  const [serviceType, setServiceType] = useState<string | undefined>(undefined);
  const [region, setRegion] = useState<string | undefined>(undefined);
  const [showRegions, setShowRegions] = useState(false);

  const { data, isLoading } = useGetBeautyProviders({
    search: search || undefined,
    serviceType,
    region,
    page: 1,
    limit: 30,
  });

  const providers = useMemo(
    () => ((data as unknown as { items?: Provider[] } | undefined)?.items ?? []),
    [data],
  );

  const s = styles(colors, insets);
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  return (
    <View style={s.container}>
      <View style={[s.header, { paddingTop: topPad + 16 }]}>
        <View style={s.titleRow}>
          <Text style={s.screenTitle}>Beauty Lolit</Text>
          <Pressable
            style={s.becomeProviderBtn}
            onPress={() => router.push(isSignedIn ? "/beauty/register" : "/sign-in")}
          >
            <Ionicons name="sparkles-outline" size={14} color={colors.primary} />
            <Text style={s.becomeProviderText}>Szolgáltató leszek</Text>
          </Pressable>
        </View>
        <View style={s.searchBar}>
          <Ionicons name="search" size={18} color={colors.mutedForeground} />
          <TextInput
            style={s.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Keresés szolgáltató szerint..."
            placeholderTextColor={colors.mutedForeground}
          />
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={s.chipRow}
        >
          <Pressable
            style={[s.chip, !serviceType && s.chipActive]}
            onPress={() => setServiceType(undefined)}
          >
            <Text style={[s.chipText, !serviceType && s.chipTextActive]}>Összes</Text>
          </Pressable>
          {BEAUTY_SERVICE_TYPES.map((t) => (
            <Pressable
              key={t.value}
              style={[s.chip, serviceType === t.value && s.chipActive]}
              onPress={() => setServiceType(serviceType === t.value ? undefined : t.value)}
            >
              <Text style={s.chipEmoji}>{t.icon}</Text>
              <Text style={[s.chipText, serviceType === t.value && s.chipTextActive]}>
                {t.label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        <Pressable style={s.regionSelector} onPress={() => setShowRegions((v) => !v)}>
          <Ionicons name="location-outline" size={15} color={colors.mutedForeground} />
          <Text style={s.regionSelectorText}>{region ?? "Összes megye"}</Text>
          <Ionicons
            name={showRegions ? "chevron-up" : "chevron-down"}
            size={15}
            color={colors.mutedForeground}
          />
        </Pressable>
        {showRegions && (
          <ScrollView style={s.regionList} nestedScrollEnabled>
            <Pressable
              style={s.regionItem}
              onPress={() => {
                setRegion(undefined);
                setShowRegions(false);
              }}
            >
              <Text style={s.regionItemText}>Összes megye</Text>
            </Pressable>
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
      </View>

      {isLoading ? (
        <View style={s.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : providers.length === 0 ? (
        <View style={s.centered}>
          <Ionicons name="sparkles-outline" size={48} color={colors.mutedForeground} />
          <Text style={s.emptyText}>Nincs találat a keresésre.</Text>
        </View>
      ) : (
        <FlatList
          data={providers}
          keyExtractor={(p) => p.id}
          numColumns={2}
          columnWrapperStyle={s.gridRow}
          contentContainerStyle={s.grid}
          renderItem={({ item }) => (
            <Pressable style={s.card} onPress={() => router.push(`/beauty/${item.id}` as never)}>
              {item.profileImageUrl ? (
                <Image source={{ uri: item.profileImageUrl }} style={s.cardImg} contentFit="cover" />
              ) : (
                <View style={[s.cardImg, s.cardImgPlaceholder]}>
                  <Ionicons name="person" size={28} color={colors.primaryForeground} />
                </View>
              )}
              <View style={s.cardBody}>
                <View style={s.cardNameRow}>
                  <Text style={s.cardName} numberOfLines={1}>{item.displayName}</Text>
                  {item.isVerified && (
                    <Ionicons name="checkmark-circle" size={14} color={colors.ilolit} />
                  )}
                </View>
                <Text style={s.cardRegion} numberOfLines={1}>
                  {item.county ?? item.region}
                </Text>
                {item.totalReviews > 0 && (
                  <View style={s.ratingRow}>
                    <Ionicons name="star" size={12} color={colors.secondary} />
                    <Text style={s.ratingText}>
                      {item.rating.toFixed(1)} ({item.totalReviews})
                    </Text>
                  </View>
                )}
              </View>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}

function styles(colors: ReturnType<typeof useColors>, insets: { top: number; bottom: number }) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    centered: { flex: 1, alignItems: "center", justifyContent: "center", gap: 10 },
    emptyText: { fontSize: 14, fontFamily: "Inter_400Regular", color: colors.mutedForeground },
    header: { paddingHorizontal: 16, paddingBottom: 10, gap: 10 },
    titleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
    screenTitle: { fontSize: 22, fontFamily: "Inter_700Bold", color: colors.foreground },
    becomeProviderBtn: {
      flexDirection: "row", alignItems: "center", gap: 4,
      paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20,
      backgroundColor: colors.muted, borderWidth: 1, borderColor: colors.primary,
    },
    becomeProviderText: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: colors.primary },
    searchBar: {
      flexDirection: "row", alignItems: "center", gap: 8,
      borderWidth: 1, borderColor: colors.border, borderRadius: 12,
      paddingHorizontal: 12, paddingVertical: 10, backgroundColor: colors.card,
    },
    searchInput: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular", color: colors.foreground },
    chipRow: { gap: 8, paddingVertical: 2 },
    chip: {
      flexDirection: "row", alignItems: "center", gap: 4,
      paddingHorizontal: 12, paddingVertical: 7,
      borderRadius: 20, borderWidth: 1, borderColor: colors.border,
      backgroundColor: colors.card,
    },
    chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
    chipEmoji: { fontSize: 13 },
    chipText: { fontSize: 12, fontFamily: "Inter_500Medium", color: colors.foreground },
    chipTextActive: { color: colors.primaryForeground },
    regionSelector: {
      flexDirection: "row", alignItems: "center", gap: 6,
      alignSelf: "flex-start",
      paddingHorizontal: 10, paddingVertical: 6,
      borderRadius: 10, borderWidth: 1, borderColor: colors.border,
    },
    regionSelectorText: { fontSize: 12, fontFamily: "Inter_500Medium", color: colors.foreground },
    regionList: {
      maxHeight: 220, borderWidth: 1, borderColor: colors.border,
      borderRadius: 10, backgroundColor: colors.card,
    },
    regionItem: { paddingHorizontal: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.border },
    regionItemText: { fontSize: 13, fontFamily: "Inter_400Regular", color: colors.foreground },
    grid: { paddingHorizontal: 12, paddingBottom: (Platform.OS === "web" ? 34 : insets.bottom) + 90 },
    gridRow: { gap: 10 },
    card: {
      flex: 1, marginBottom: 12,
      backgroundColor: colors.card, borderRadius: 14,
      borderWidth: 1, borderColor: colors.border, overflow: "hidden",
    },
    cardImg: { width: "100%", height: 120 },
    cardImgPlaceholder: { backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" },
    cardBody: { padding: 10, gap: 3 },
    cardNameRow: { flexDirection: "row", alignItems: "center", gap: 4 },
    cardName: { flex: 1, fontSize: 13, fontFamily: "Inter_600SemiBold", color: colors.foreground },
    cardRegion: { fontSize: 11, fontFamily: "Inter_400Regular", color: colors.mutedForeground },
    ratingRow: { flexDirection: "row", alignItems: "center", gap: 3 },
    ratingText: { fontSize: 11, fontFamily: "Inter_400Regular", color: colors.mutedForeground },
  });
}
