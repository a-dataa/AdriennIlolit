import { useAuth } from "@clerk/clerk-expo";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/useColors";
import { getImageUrl, ListingImageLike } from "@/utils/imageUrl";
import {
  useGetListing,
  useAddFavorite,
  useRemoveFavorite,
  useCheckFavorite,
  useCreateConversation,
  getCheckFavoriteQueryKey,
  getGetListingQueryKey,
} from "@workspace/api-client-react";

const { width: SCREEN_W } = Dimensions.get("window");

const CONDITION_LABELS: Record<string, string> = {
  NEW: "Új",
  LIKE_NEW: "Újszerű",
  GOOD: "Jó",
  FAIR: "Megfelelő",
  POOR: "Kopott",
};

export default function ListingDetailScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { isSignedIn } = useAuth();
  const [activeImg, setActiveImg] = useState(0);
  const [contactLoading, setContactLoading] = useState(false);

  const { data: listing, isLoading } = useGetListing(id ?? "", {
    query: { enabled: !!id, queryKey: getGetListingQueryKey(id ?? "") },
  });
  const l = listing as unknown as {
    id: string; title: string; price: number; description?: string;
    images: ListingImageLike[]; condition: string; listingType: string;
    shippingType?: string; isBundleEnabled?: boolean;
    seller?: { id: string; username?: string; displayName?: string; avatarUrl?: string; avgRating?: number; reviewCount?: number };
    category?: { name: string; icon: string };
    createdAt: string;
  } | undefined;

  const { data: favStatus, refetch: refetchFav } = useCheckFavorite(id ?? "", {
    query: { enabled: !!id && isSignedIn === true, queryKey: getCheckFavoriteQueryKey(id ?? "") },
  });
  const isFav = (favStatus as unknown as { isFavorited?: boolean } | undefined)?.isFavorited ?? false;

  const { mutateAsync: addFav } = useAddFavorite();
  const { mutateAsync: removeFav } = useRemoveFavorite();
  const { mutateAsync: createConv } = useCreateConversation();

  const toggleFav = async () => {
    if (!isSignedIn) { router.push("/sign-in"); return; }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      if (isFav) {
        await removeFav({ listingId: id ?? "" });
      } else {
        await addFav({ listingId: id ?? "" });
      }
      refetchFav();
    } catch {}
  };

  const handleContact = async () => {
    if (!isSignedIn) { router.push("/sign-in"); return; }
    setContactLoading(true);
    try {
      const conv = await createConv({ data: { listingId: id ?? "", message: "Szia! Érdeklődöm a hirdetésed iránt." } });
      const c = conv as unknown as { id: string };
      router.push(`/conversation/${c.id}`);
    } catch {
    } finally {
      setContactLoading(false);
    }
  };

  const s = styles(colors, insets);

  if (isLoading || !l) {
    return (
      <View style={[s.container, s.centered]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={s.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.scroll}>
        <View style={s.imageArea}>
          {l.images.length > 0 ? (
            <FlatList
              data={l.images}
              keyExtractor={(_, i) => String(i)}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={(e) => {
                const idx = Math.round(e.nativeEvent.contentOffset.x / SCREEN_W);
                setActiveImg(idx);
              }}
              renderItem={({ item }) => (
                <Image source={{ uri: getImageUrl(item) }} style={{ width: SCREEN_W, height: SCREEN_W }} contentFit="cover" />
              )}
            />
          ) : (
            <View style={[{ width: SCREEN_W, height: SCREEN_W }, s.imgPlaceholder]}>
              <Ionicons name="image-outline" size={64} color={colors.mutedForeground} />
            </View>
          )}
          {l.images.length > 1 && (
            <View style={s.dotRow}>
              {l.images.map((_, i) => (
                <View key={i} style={[s.dot, i === activeImg && s.dotActive]} />
              ))}
            </View>
          )}
          <Pressable style={[s.backBtn, { top: Platform.OS === "web" ? 67 : insets.top + 8 }]} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={22} color="#fff" />
          </Pressable>
          <Pressable style={[s.favBtn, { top: Platform.OS === "web" ? 67 : insets.top + 8 }]} onPress={toggleFav}>
            <Ionicons name={isFav ? "heart" : "heart-outline"} size={22} color={isFav ? "#EF4444" : "#fff"} />
          </Pressable>
        </View>

        <View style={s.content}>
          <View style={s.priceRow}>
            <Text style={s.price}>{l.price.toLocaleString("hu-HU")} Ft</Text>
            {l.listingType === "AUCTION" && (
              <View style={[s.typeBadge, { backgroundColor: colors.secondary }]}>
                <Text style={s.typeBadgeText}>Lolit Licit</Text>
              </View>
            )}
            {l.listingType === "NEGOTIABLE" && (
              <View style={[s.typeBadge, { backgroundColor: colors.ilolit }]}>
                <Text style={s.typeBadgeText}>Lolit Deal</Text>
              </View>
            )}
          </View>
          <Text style={s.title}>{l.title}</Text>
          <View style={s.metaRow}>
            <View style={s.metaChip}>
              <Text style={s.metaChipText}>{CONDITION_LABELS[l.condition] ?? l.condition}</Text>
            </View>
            {l.category && (
              <View style={s.metaChip}>
                <Text>{l.category.icon}</Text>
                <Text style={s.metaChipText}>{l.category.name}</Text>
              </View>
            )}
            <View style={s.metaChip}>
              <Ionicons name="shield-checkmark-outline" size={13} color={colors.ilolit} />
              <Text style={[s.metaChipText, { color: colors.ilolit }]}>Ilolit védett</Text>
            </View>
          </View>

          {l.description ? (
            <View style={s.descSection}>
              <Text style={s.sectionLabel}>Leírás</Text>
              <Text style={s.desc}>{l.description}</Text>
            </View>
          ) : null}

          {l.seller && (
            <Pressable
              style={s.sellerCard}
              onPress={() => l.seller?.username && router.push(`/user/${l.seller.username}` as never)}
            >
              {l.seller.avatarUrl ? (
                <Image source={{ uri: l.seller.avatarUrl }} style={s.sellerAvatar} contentFit="cover" />
              ) : (
                <View style={[s.sellerAvatar, s.sellerAvatarPlaceholder]}>
                  <Ionicons name="person" size={20} color={colors.primaryForeground} />
                </View>
              )}
              <View style={s.sellerInfo}>
                <Text style={s.sellerName}>
                  {l.seller.displayName ?? l.seller.username ?? "Eladó"}
                </Text>
                {(l.seller.avgRating ?? 0) > 0 && (
                  <View style={s.ratingRow}>
                    <Ionicons name="star" size={12} color={colors.secondary} />
                    <Text style={s.ratingText}>
                      {l.seller.avgRating?.toFixed(1)} ({l.seller.reviewCount})
                    </Text>
                  </View>
                )}
              </View>
              <Ionicons name="chevron-forward" size={16} color={colors.mutedForeground} />
            </Pressable>
          )}
          {l.listingType === "DIRECT" && (() => {
            const ilolitFee = Math.max(200, Math.min(5000, Math.round(l.price * 0.05)));
            const shippingFee = 990;
            const total = l.price + ilolitFee + shippingFee;
            return (
              <View style={[s.feeCard, { borderColor: colors.border, backgroundColor: colors.card }]}>
                <View style={s.feeRow}>
                  <Text style={[s.feeLabel, { color: colors.mutedForeground }]}>Termék ára</Text>
                  <Text style={[s.feeValue, { color: colors.foreground }]}>{l.price.toLocaleString("hu-HU")} Ft</Text>
                </View>
                <View style={s.feeRow}>
                  <Text style={[s.feeLabel, { color: colors.ilolit }]}>Ilolit díj</Text>
                  <Text style={[s.feeValue, { color: colors.ilolit }]}>{ilolitFee.toLocaleString("hu-HU")} Ft</Text>
                </View>
                <View style={s.feeRow}>
                  <Text style={[s.feeLabel, { color: colors.mutedForeground }]}>Szállítás (becslés)</Text>
                  <Text style={[s.feeValue, { color: colors.mutedForeground }]}>{shippingFee.toLocaleString("hu-HU")} Ft</Text>
                </View>
                <View style={[s.feeRow, s.feeTotalRow, { borderTopColor: colors.border }]}>
                  <Text style={[s.feeLabel, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>Összesen</Text>
                  <Text style={[s.feeValue, { color: colors.primary, fontFamily: "Inter_700Bold", fontSize: 16 }]}>{total.toLocaleString("hu-HU")} Ft</Text>
                </View>
              </View>
            );
          })()}
        </View>
      </ScrollView>

      <View style={[s.bottomBar, { paddingBottom: Platform.OS === "web" ? 34 : insets.bottom + 8 }]}>
        <Pressable style={s.messageBtn} onPress={handleContact} disabled={contactLoading}>
          {contactLoading ? (
            <ActivityIndicator color={colors.primaryForeground} />
          ) : (
            <>
              <Ionicons name="chatbubble-outline" size={18} color={colors.primaryForeground} />
              <Text style={s.messageBtnText}>Üzenet</Text>
            </>
          )}
        </Pressable>
        <Pressable
          style={s.buyBtn}
          onPress={() => {
            if (!isSignedIn) { router.push("/sign-in"); return; }
            if (l.listingType === "DIRECT") router.push(`/listing/checkout/${l.id}` as never);
          }}
        >
          <Text style={s.buyBtnText}>
            {l.listingType === "AUCTION" ? "Licitelés" : l.listingType === "NEGOTIABLE" ? "Ajánlat" : "Megveszem"}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

function styles(colors: ReturnType<typeof useColors>, insets: { top: number; bottom: number }) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    centered: { flex: 1, alignItems: "center", justifyContent: "center" },
    scroll: { paddingBottom: 100 },
    imageArea: { position: "relative" },
    imgPlaceholder: { backgroundColor: colors.muted, alignItems: "center", justifyContent: "center" },
    dotRow: {
      position: "absolute", bottom: 10, left: 0, right: 0,
      flexDirection: "row", justifyContent: "center", gap: 5,
    },
    dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "rgba(255,255,255,0.5)" },
    dotActive: { backgroundColor: "#fff", width: 16 },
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
    content: { padding: 16, gap: 12 },
    priceRow: { flexDirection: "row", alignItems: "center", gap: 10 },
    price: { fontSize: 24, fontFamily: "Inter_700Bold", color: colors.foreground },
    typeBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
    typeBadgeText: { color: "#fff", fontSize: 11, fontFamily: "Inter_700Bold" },
    title: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: colors.foreground },
    metaRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
    metaChip: {
      flexDirection: "row", alignItems: "center", gap: 4,
      paddingHorizontal: 10, paddingVertical: 5,
      borderRadius: 8, borderWidth: 1, borderColor: colors.border,
      backgroundColor: colors.muted,
    },
    metaChipText: { fontSize: 12, fontFamily: "Inter_500Medium", color: colors.mutedForeground },
    descSection: { gap: 6 },
    sectionLabel: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: colors.foreground },
    desc: { fontSize: 14, fontFamily: "Inter_400Regular", color: colors.mutedForeground, lineHeight: 21 },
    sellerCard: {
      flexDirection: "row", alignItems: "center", gap: 12,
      backgroundColor: colors.card, borderRadius: 14,
      borderWidth: 1, borderColor: colors.border, padding: 14,
    },
    sellerAvatar: { width: 44, height: 44, borderRadius: 22 },
    sellerAvatarPlaceholder: { backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" },
    sellerInfo: { flex: 1, gap: 2 },
    sellerName: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: colors.foreground },
    ratingRow: { flexDirection: "row", alignItems: "center", gap: 3 },
    ratingText: { fontSize: 12, fontFamily: "Inter_400Regular", color: colors.mutedForeground },
    feeCard: {
      borderWidth: 1, borderRadius: 14, padding: 14, gap: 10,
    },
    feeRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
    feeLabel: { fontSize: 13, fontFamily: "Inter_400Regular" },
    feeValue: { fontSize: 13, fontFamily: "Inter_500Medium" },
    feeTotalRow: { paddingTop: 10, borderTopWidth: 1, marginTop: 4 },
    bottomBar: {
      flexDirection: "row", gap: 10,
      paddingHorizontal: 16, paddingTop: 10,
      borderTopWidth: 1, borderTopColor: colors.border,
      backgroundColor: colors.background,
    },
    messageBtn: {
      flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center",
      gap: 6, borderRadius: 12, paddingVertical: 14,
      borderWidth: 2, borderColor: colors.primary,
      backgroundColor: colors.primary,
    },
    messageBtnText: { color: colors.primaryForeground, fontSize: 15, fontFamily: "Inter_600SemiBold" },
    buyBtn: {
      flex: 1.5, alignItems: "center", justifyContent: "center",
      backgroundColor: colors.secondary, borderRadius: 12, paddingVertical: 14,
    },
    buyBtnText: { color: colors.secondaryForeground, fontSize: 15, fontFamily: "Inter_700Bold" },
  });
}
