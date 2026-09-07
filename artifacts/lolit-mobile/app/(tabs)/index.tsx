import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ListingCard } from "@/components/ListingCard";
import { SkeletonCard } from "@/components/SkeletonCard";
import { useColors } from "@/hooks/useColors";
import { ListingImageLike } from "@/utils/imageUrl";
import {
  useGetCategories,
  useGetFeaturedListings,
} from "@workspace/api-client-react";

export default function HomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [search, setSearch] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const { data: categories } = useGetCategories();
  const {
    data: featured,
    isLoading,
    refetch,
  } = useGetFeaturedListings({ limit: 20 });

  const handleRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const handleSearchSubmit = () => {
    if (search.trim()) {
      router.push(`/(tabs)/search?q=${encodeURIComponent(search.trim())}`);
    }
  };

  const s = styles(colors, insets);

  const listings = (featured as unknown as { id: string; title: string; price: number; images: ListingImageLike[]; condition: string; listingType: string }[] | undefined) ?? [];

  return (
    <View style={s.container}>
      <View style={s.header}>
        <Text style={s.logo}>Lolit</Text>
        <Pressable
          style={s.notifBtn}
          onPress={() => router.push("/(tabs)/profile")}
        >
          <Ionicons name="notifications-outline" size={22} color={colors.foreground} />
        </Pressable>
      </View>

      <FlatList
        data={listings}
        keyExtractor={(item) => item.id}
        numColumns={2}
        columnWrapperStyle={s.row}
        contentContainerStyle={s.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={colors.primary} />
        }
        ListHeaderComponent={
          <View>
            <View style={s.searchContainer}>
              <Ionicons name="search" size={18} color={colors.mutedForeground} style={s.searchIcon} />
              <TextInput
                style={s.searchInput}
                placeholder="Keresés a Loliten..."
                placeholderTextColor={colors.mutedForeground}
                value={search}
                onChangeText={setSearch}
                onSubmitEditing={handleSearchSubmit}
                returnKeyType="search"
              />
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={s.categoriesRow}
            >
              <Pressable
                style={[s.catPill, s.catPillAll]}
                onPress={() => router.push("/(tabs)/search")}
              >
                <Text style={s.catPillTextAll}>Mind</Text>
              </Pressable>
              {(categories as unknown as { id: string; name: string; icon: string; slug: string }[] | undefined)?.map((cat) => (
                <Pressable
                  key={cat.id}
                  style={s.catPill}
                  onPress={() => router.push(`/(tabs)/search?category=${cat.slug}`)}
                >
                  <Text style={s.catIcon}>{cat.icon}</Text>
                  <Text style={s.catPillText}>{cat.name}</Text>
                </Pressable>
              ))}
            </ScrollView>

            <Text style={s.sectionTitle}>Kiemelt hirdetések</Text>
          </View>
        }
        ListEmptyComponent={
          isLoading ? (
            <View style={s.row}>
              {[1, 2, 3, 4].map((i) => (
                <View key={i} style={s.cardWrapper}>
                  <SkeletonCard />
                </View>
              ))}
            </View>
          ) : (
            <View style={s.emptyState}>
              <Ionicons name="cube-outline" size={48} color={colors.mutedForeground} />
              <Text style={s.emptyText}>Nincs hirdetés</Text>
            </View>
          )
        }
        renderItem={({ item }) => (
          <View style={s.cardWrapper}>
            <ListingCard
              id={item.id}
              title={item.title}
              price={item.price}
              images={item.images}
              condition={item.condition}
              listingType={item.listingType}
            />
          </View>
        )}
      />
    </View>
  );
}

function styles(colors: ReturnType<typeof useColors>, insets: { top: number }) {
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingTop: topPad + 12,
      paddingBottom: 8,
      paddingHorizontal: 16,
      backgroundColor: colors.background,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    logo: {
      fontSize: 22,
      fontFamily: "Inter_700Bold",
      color: colors.primary,
    },
    notifBtn: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: colors.muted,
      alignItems: "center",
      justifyContent: "center",
    },
    searchContainer: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.muted,
      borderRadius: 12,
      marginHorizontal: 16,
      marginTop: 14,
      marginBottom: 4,
      paddingHorizontal: 12,
    },
    searchIcon: { marginRight: 8 },
    searchInput: {
      flex: 1,
      paddingVertical: 11,
      fontSize: 15,
      fontFamily: "Inter_400Regular",
      color: colors.foreground,
    },
    categoriesRow: {
      paddingHorizontal: 12,
      paddingVertical: 12,
      gap: 8,
      flexDirection: "row",
    },
    catPill: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 20,
      paddingHorizontal: 12,
      paddingVertical: 7,
      gap: 4,
    },
    catPillAll: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    catPillText: {
      fontSize: 13,
      fontFamily: "Inter_500Medium",
      color: colors.foreground,
    },
    catPillTextAll: {
      fontSize: 13,
      fontFamily: "Inter_600SemiBold",
      color: colors.primaryForeground,
    },
    catIcon: { fontSize: 14 },
    sectionTitle: {
      fontSize: 16,
      fontFamily: "Inter_700Bold",
      color: colors.foreground,
      paddingHorizontal: 16,
      paddingTop: 4,
      paddingBottom: 10,
    },
    listContent: {
      paddingHorizontal: 12,
      paddingBottom: Platform.OS === "web" ? 34 : 100,
    },
    row: { gap: 8, marginBottom: 8 },
    cardWrapper: { flex: 1 },
    emptyState: {
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 64,
      gap: 12,
    },
    emptyText: {
      fontSize: 15,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
    },
  });
}
