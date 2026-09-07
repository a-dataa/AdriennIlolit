import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ListingCard } from "@/components/ListingCard";
import { SkeletonCard } from "@/components/SkeletonCard";
import { useColors } from "@/hooks/useColors";
import { ListingImageLike } from "@/utils/imageUrl";
import { useGetListings } from "@workspace/api-client-react";

interface BrowseCat {
  id: string;
  slug: string;
  name: string;
  icon: string;
  count: string;
  color: string;
  subcategories: string[];
}

const BROWSE_CATEGORIES: BrowseCat[] = [
  {
    id: "noi", slug: "noi-ruha", name: "Női", icon: "👗", count: "1 245 780", color: "#FFD6E0",
    subcategories: ["Alkalmi ruhák","Alsóneműk","Cipők","Dzsekik és kabátok","Farmerek","Felsők","Kiegészítők","Nadrágok","Pólók","Pulóverek és kardigánok","Ruhák","Sapkák","Sportruházat","Szandálok","Szoknyák","Táskák","Zoknik és harisnyák"],
  },
  {
    id: "ferfi", slug: "ferfi-ruha", name: "Férfi", icon: "👔", count: "680 450", color: "#B5D8FF",
    subcategories: ["Cipők","Dzsekik és kabátok","Farmerek","Felsők","Ingék","Kiegészítők","Nadrágok","Öltönyök és zakók","Pólók","Pulóverek","Rövidnadrágok","Sapkák","Sportcipők","Sportruházat"],
  },
  {
    id: "gyerek", slug: "gyerekruha", name: "Gyerek", icon: "👶", count: "245 320", color: "#FFB5B5",
    subcategories: ["Babaholmik","Bébi méret (56-80)","Gyerekcipők","Gyerekjátékok","Gyerekruhák (86-164)","Iskolatáskák","Játékok","Kiegészítők","Könyvek","Lányok (86-164)","Pelenkák és tisztálkodás","Sportfelszerelés"],
  },
  {
    id: "otthon", slug: "lakberendezes", name: "Az Otthonodba", icon: "🏠", count: "320 100", color: "#D4F5D4",
    subcategories: ["Asztali díszek","Bútorok","Dekoráció","Díszpárnák","Edények","Fürdőszoba kiegészítők","Gyertyák","Képek és keretek","Konyhai eszközök","Lámpák","Poharak és pohárszék","Szőnyegek","Törölközők","Vázák","Világítás"],
  },
  {
    id: "elektronika", slug: "elektronika", name: "Elektronikai Cikkek", icon: "📱", count: "520 890", color: "#E0D4FF",
    subcategories: ["Fejhallgatók","Fényképezőgépek","Hangszórók","Játék konzolok","Kábelek és töltők","Laptopok","Okosórák","Okostelefonok","Számítógépes kiegészítők","Számítógépek","Tabletek","Telefontokok","TV-k és monitorok","Videójátékok"],
  },
  {
    id: "konyvek", slug: "hobbi-jatek-es-konyv", name: "Könyvek", icon: "📚", count: "185 340", color: "#FFF5D4",
    subcategories: ["Antikváriumi könyvek","Gyerekkönyvek","Idegen nyelvű könyvek","Ismeretterjesztő könyvek","Kalandregények","Képregények","Krimik","Művészeti könyvek","Novellák","Önfejlesztő könyvek","Regények","Sci-fi és fantasy","Szakácskönyvek","Szépirodalom","Tankönyvek","Történelem","Verseskötetek"],
  },
  {
    id: "hobbi-sport", slug: "sport-es-szabadido", name: "Hobbi, Sport", icon: "🎯", count: "195 670", color: "#D4F0FF",
    subcategories: ["Fitness eszközök","Focifelszerelés","Horgászfelszerelés","Jógaszőnyegek","Kerékpárok","Kézműves kellékek","Labdák","Sífelszerelés","Sportcipők","Sportruházat","Súlyzók","Szörf és vízi sport","Táborozás","Tenisz","Tollaslabda","Túrafelszerelés","Úszás"],
  },
];

const SORTS = [
  { value: "newest", label: "Legújabb" },
  { value: "price_asc", label: "Ár ↑" },
  { value: "price_desc", label: "Ár ↓" },
  { value: "popular", label: "Népszerű" },
];

export default function SearchScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ q?: string; category?: string }>();
  const inputRef = useRef<TextInput>(null);

  const [query, setQuery] = useState(params.q ?? "");
  const [activeQuery, setActiveQuery] = useState(params.q ?? "");
  const [activeCategorySlug, setActiveCategorySlug] = useState(params.category ?? "");
  const [sortBy, setSortBy] = useState<"newest" | "price_asc" | "price_desc" | "popular">("newest");
  const [refreshing, setRefreshing] = useState(false);

  const showBrowser = activeQuery === "" && activeCategorySlug === "";

  useEffect(() => {
    if (params.q) { setQuery(params.q); setActiveQuery(params.q); }
    if (params.category) setActiveCategorySlug(params.category);
  }, [params.q, params.category]);

  const { data, isLoading, refetch } = useGetListings({
    search: activeQuery || undefined,
    categorySlug: activeCategorySlug || undefined,
    sortBy,
    limit: 24,
    page: 1,
  });

  const listings = (data as unknown as { items?: { id: string; title: string; price: number; images: ListingImageLike[]; condition: string; listingType: string }[] } | undefined)?.items ?? [];

  const handleSearch = () => setActiveQuery(query);

  const clearAll = () => {
    setQuery("");
    setActiveQuery("");
    setActiveCategorySlug("");
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const goCategory = (slug: string) => {
    setActiveCategorySlug(slug);
    setQuery("");
    setActiveQuery("");
  };

  const goSubcategory = (slug: string, sub: string) => {
    setActiveCategorySlug(slug);
    setQuery(sub);
    setActiveQuery(sub);
  };

  const s = styles(colors, insets);

  return (
    <View style={s.container}>
      {/* Search header */}
      <View style={s.searchHeader}>
        {(!showBrowser) && (
          <Pressable onPress={clearAll} style={s.backBtn}>
            <Ionicons name="arrow-back" size={22} color={colors.foreground} />
          </Pressable>
        )}
        <View style={s.searchBar}>
          <Ionicons name="search" size={16} color={colors.mutedForeground} />
          <TextInput
            ref={inputRef}
            style={s.searchInput}
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={handleSearch}
            placeholder="Keresés a Loliten..."
            placeholderTextColor={colors.mutedForeground}
            returnKeyType="search"
            autoCapitalize="none"
          />
          {query.length > 0 && (
            <Pressable onPress={() => { setQuery(""); setActiveQuery(""); }}>
              <Ionicons name="close-circle" size={16} color={colors.mutedForeground} />
            </Pressable>
          )}
        </View>
      </View>

      {showBrowser ? (
        /* ── Category browser ── */
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={s.browserContent}
        >
          <Text style={s.browserTitle}>Kategóriák</Text>
          {BROWSE_CATEGORIES.map((cat) => (
            <Pressable
              key={cat.id}
              style={[s.catCard, { backgroundColor: cat.color + "44" }]}
              onPress={() => goCategory(cat.slug)}
              android_ripple={{ color: cat.color }}
            >
              {/* Header row */}
              <View style={s.catHeader}>
                <View style={[s.catIconWrap, { backgroundColor: cat.color }]}>
                  <Text style={s.catIcon}>{cat.icon}</Text>
                </View>
                <View style={s.catMeta}>
                  <Text style={[s.catName, { color: colors.foreground }]}>{cat.name}</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.mutedForeground} />
              </View>

              {/* Subcategories */}
              <View style={s.subGrid}>
                {cat.subcategories.slice(0, 8).map((sub) => (
                  <Pressable
                    key={sub}
                    style={s.subChip}
                    onPress={(e) => { e.stopPropagation?.(); goSubcategory(cat.slug, sub); }}
                    hitSlop={4}
                  >
                    <Text style={[s.subText, { color: colors.mutedForeground }]} numberOfLines={1}>{sub}</Text>
                  </Pressable>
                ))}
                {cat.subcategories.length > 8 && (
                  <Text style={[s.subMore, { color: colors.primary }]}>
                    +{cat.subcategories.length - 8} további...
                  </Text>
                )}
              </View>
            </Pressable>
          ))}
        </ScrollView>
      ) : (
        /* ── Search results ── */
        <>
          {/* Active category pill + sort chips */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={s.filtersRow}
          >
            {activeCategorySlug ? (
              <Pressable style={[s.filterChip, s.filterChipActive]} onPress={() => setActiveCategorySlug("")}>
                <Text style={[s.filterChipText, s.filterChipTextActive]}>
                  {BROWSE_CATEGORIES.find((c) => c.slug === activeCategorySlug)?.icon ?? ""}{" "}
                  {BROWSE_CATEGORIES.find((c) => c.slug === activeCategorySlug)?.name ?? activeCategorySlug}
                </Text>
                <Ionicons name="close" size={12} color="#fff" style={{ marginLeft: 4 }} />
              </Pressable>
            ) : null}
            <View style={s.divider} />
            {SORTS.map((s_) => (
              <Pressable
                key={s_.value}
                style={[s.filterChip, sortBy === s_.value && s.filterChipActive]}
                onPress={() => setSortBy(s_.value as typeof sortBy)}
              >
                <Text style={[s.filterChipText, sortBy === s_.value && s.filterChipTextActive]}>
                  {s_.label}
                </Text>
              </Pressable>
            ))}
          </ScrollView>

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
                  <Ionicons name="search-outline" size={48} color={colors.mutedForeground} />
                  <Text style={s.emptyText}>Nincs találat</Text>
                  <Text style={s.emptySubText}>Próbálj más keresési feltételt</Text>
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
        </>
      )}
    </View>
  );
}

function styles(colors: ReturnType<typeof useColors>, insets: { top: number }) {
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    searchHeader: {
      flexDirection: "row",
      alignItems: "center",
      paddingTop: topPad + 8,
      paddingBottom: 10,
      paddingHorizontal: 12,
      gap: 8,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
      backgroundColor: colors.background,
    },
    backBtn: {
      width: 36, height: 36, borderRadius: 18,
      alignItems: "center", justifyContent: "center",
    },
    searchBar: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.muted,
      borderRadius: 10,
      paddingHorizontal: 10,
      gap: 8,
    },
    searchInput: {
      flex: 1,
      paddingVertical: 10,
      fontSize: 15,
      fontFamily: "Inter_400Regular",
      color: colors.foreground,
    },

    /* Category browser */
    browserContent: { padding: 14, paddingBottom: Platform.OS === "web" ? 34 : 110, gap: 12 },
    browserTitle: {
      fontSize: 20,
      fontFamily: "Inter_700Bold",
      color: colors.foreground,
      marginBottom: 4,
    },
    catCard: {
      borderRadius: 16,
      padding: 14,
      gap: 10,
    },
    catHeader: { flexDirection: "row", alignItems: "center", gap: 12 },
    catIconWrap: {
      width: 48, height: 48, borderRadius: 12,
      alignItems: "center", justifyContent: "center",
    },
    catIcon: { fontSize: 24 },
    catMeta: { flex: 1 },
    catName: { fontSize: 16, fontFamily: "Inter_700Bold" },
    catCount: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 1 },
    subGrid: { flexDirection: "row", flexWrap: "wrap", gap: 0 },
    subChip: { width: "50%", paddingVertical: 3, paddingRight: 8 },
    subText: { fontSize: 12, fontFamily: "Inter_400Regular" },
    subMore: { fontSize: 12, fontFamily: "Inter_500Medium", marginTop: 2, paddingLeft: 0 },

    /* Results */
    filtersRow: {
      paddingHorizontal: 12,
      paddingVertical: 10,
      gap: 6,
      flexDirection: "row",
      alignItems: "center",
    },
    filterChip: {
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.card,
      flexDirection: "row",
      alignItems: "center",
    },
    filterChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
    filterChipText: { fontSize: 12, fontFamily: "Inter_500Medium", color: colors.foreground },
    filterChipTextActive: { color: colors.primaryForeground },
    divider: { width: 1, height: 20, backgroundColor: colors.border, marginHorizontal: 4 },
    listContent: { paddingHorizontal: 12, paddingBottom: Platform.OS === "web" ? 34 : 100 },
    row: { gap: 8, marginBottom: 8, marginTop: 4 },
    cardWrapper: { flex: 1 },
    emptyState: { alignItems: "center", paddingVertical: 64, gap: 8 },
    emptyText: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: colors.foreground },
    emptySubText: { fontSize: 14, fontFamily: "Inter_400Regular", color: colors.mutedForeground },
  });
}
