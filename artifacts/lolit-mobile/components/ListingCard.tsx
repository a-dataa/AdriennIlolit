import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { router } from "expo-router";
import React from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { useColors } from "@/hooks/useColors";
import { getImageUrl, ListingImageLike } from "@/utils/imageUrl";

interface ListingCardProps {
  id: string;
  title: string;
  price: number;
  images: ListingImageLike[];
  condition?: string;
  listingType?: string;
  sellerName?: string;
  isFavorited?: boolean;
  onFavoritePress?: () => void;
}

const CONDITION_LABELS: Record<string, string> = {
  NEW: "Új",
  LIKE_NEW: "Újszerű",
  GOOD: "Jó",
  FAIR: "Megfelelő",
  POOR: "Kopott",
};

export function ListingCard({
  id,
  title,
  price,
  images,
  condition,
  listingType,
  isFavorited,
  onFavoritePress,
}: ListingCardProps) {
  const colors = useColors();
  const s = styles(colors);

  return (
    <Pressable
      style={({ pressed }) => [s.card, pressed && s.cardPressed]}
      onPress={() => router.push(`/listing/${id}`)}
      testID={`listing-card-${id}`}
    >
      <View style={s.imageContainer}>
        {images && images.length > 0 && getImageUrl(images[0]) ? (
          <Image
            source={{ uri: getImageUrl(images[0]) }}
            style={s.image}
            contentFit="cover"
            transition={150}
          />
        ) : (
          <View style={[s.image, s.imagePlaceholder]}>
            <Ionicons name="image-outline" size={32} color={colors.mutedForeground} />
          </View>
        )}
        {listingType === "AUCTION" && (
          <View style={[s.badge, { backgroundColor: colors.secondary }]}>
            <Text style={s.badgeText}>Licit</Text>
          </View>
        )}
        {listingType === "NEGOTIABLE" && (
          <View style={[s.badge, { backgroundColor: colors.ilolit }]}>
            <Text style={s.badgeText}>Deal</Text>
          </View>
        )}
        <Pressable
          style={s.favoriteBtn}
          onPress={onFavoritePress}
          hitSlop={8}
        >
          <Ionicons
            name={isFavorited ? "heart" : "heart-outline"}
            size={20}
            color={isFavorited ? "#EF4444" : "#FFFFFF"}
          />
        </Pressable>
      </View>

      <View style={s.info}>
        <Text style={s.price} numberOfLines={1}>
          {price.toLocaleString("hu-HU")} Ft
        </Text>
        <Text style={s.title} numberOfLines={2}>
          {title}
        </Text>
        {condition && (
          <Text style={s.condition}>
            {CONDITION_LABELS[condition] ?? condition}
          </Text>
        )}
      </View>
    </Pressable>
  );
}

function styles(colors: ReturnType<typeof useColors>) {
  return StyleSheet.create({
    card: {
      flex: 1,
      backgroundColor: colors.card,
      borderRadius: 12,
      overflow: "hidden",
      borderWidth: 1,
      borderColor: colors.border,
    },
    cardPressed: {
      opacity: 0.92,
      transform: [{ scale: 0.98 }],
    },
    imageContainer: {
      position: "relative",
      aspectRatio: 1,
      width: "100%",
    },
    image: {
      width: "100%",
      height: "100%",
    },
    imagePlaceholder: {
      backgroundColor: colors.muted,
      alignItems: "center",
      justifyContent: "center",
    },
    badge: {
      position: "absolute",
      top: 6,
      left: 6,
      paddingHorizontal: 6,
      paddingVertical: 2,
      borderRadius: 4,
    },
    badgeText: {
      color: "#FFFFFF",
      fontSize: 10,
      fontWeight: "700" as const,
      fontFamily: "Inter_700Bold",
    },
    favoriteBtn: {
      position: "absolute",
      top: 6,
      right: 6,
      width: 30,
      height: 30,
      borderRadius: 15,
      backgroundColor: "rgba(0,0,0,0.35)",
      alignItems: "center",
      justifyContent: "center",
    },
    info: {
      padding: 8,
    },
    price: {
      fontSize: 15,
      fontWeight: "700" as const,
      fontFamily: "Inter_700Bold",
      color: colors.foreground,
    },
    title: {
      fontSize: 12,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
      marginTop: 2,
    },
    condition: {
      fontSize: 11,
      fontFamily: "Inter_500Medium",
      color: colors.mutedForeground,
      marginTop: 4,
    },
  });
}
