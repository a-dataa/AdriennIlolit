import { useAuth } from "@clerk/clerk-expo";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { router } from "expo-router";
import React from "react";
import {
  ActivityIndicator,
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/useColors";
import { getImageUrl, ListingImageLike } from "@/utils/imageUrl";
import { useGetConversations, getGetConversationsQueryKey } from "@workspace/api-client-react";

interface ConvItem {
  id: string;
  listingId: string;
  listing?: { title: string; images?: ListingImageLike[] };
  otherUser?: { displayName?: string; username?: string; avatarUrl?: string };
  lastMessage?: string;
  lastMessageAt?: string;
  unreadCount?: number;
}

export default function MessagesScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { isSignedIn } = useAuth();

  const { data, isLoading, refetch } = useGetConversations(
    { query: { enabled: isSignedIn === true, queryKey: getGetConversationsQueryKey() } }
  );

  const conversations = (data as unknown as ConvItem[] | undefined) ?? [];

  const s = styles(colors, insets);

  if (!isSignedIn) {
    return (
      <View style={[s.container, s.centered]}>
        <Ionicons name="chatbubbles-outline" size={48} color={colors.mutedForeground} />
        <Text style={s.authTitle}>Üzenetek megtekintéséhez jelentkezz be</Text>
        <Pressable style={s.authBtn} onPress={() => router.push("/sign-in")}>
          <Text style={s.authBtnText}>Bejelentkezés</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={s.container}>
      <View style={s.header}>
        <Text style={s.headerTitle}>Üzenetek</Text>
      </View>

      <FlatList
        data={conversations}
        keyExtractor={(item) => item.id}
        contentContainerStyle={s.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={false} onRefresh={refetch} tintColor={colors.primary} />
        }
        ItemSeparatorComponent={() => <View style={s.separator} />}
        ListEmptyComponent={
          isLoading ? (
            <View style={s.centered}>
              <ActivityIndicator size="large" color={colors.primary} />
            </View>
          ) : (
            <View style={[s.centered, { paddingVertical: 60 }]}>
              <Ionicons name="chatbubbles-outline" size={48} color={colors.mutedForeground} />
              <Text style={s.emptyText}>Még nincs üzeneted</Text>
              <Text style={s.emptySubText}>Vásárolj valamit, és üzenj az eladónak!</Text>
            </View>
          )
        }
        renderItem={({ item }) => (
          <Pressable
            style={({ pressed }) => [s.convItem, pressed && s.convItemPressed]}
            onPress={() => router.push(`/conversation/${item.id}`)}
          >
            {getImageUrl(item.listing?.images?.[0]) ? (
              <Image source={{ uri: getImageUrl(item.listing?.images?.[0]) }} style={s.listingThumb} contentFit="cover" />
            ) : (
              <View style={[s.listingThumb, s.thumbPlaceholder]}>
                <Ionicons name="image-outline" size={20} color={colors.mutedForeground} />
              </View>
            )}

            <View style={s.convContent}>
              <View style={s.convRow}>
                <Text style={s.convTitle} numberOfLines={1}>
                  {item.listing?.title ?? "Hirdetés"}
                </Text>
                {item.lastMessageAt && (
                  <Text style={s.convTime}>
                    {new Date(item.lastMessageAt).toLocaleDateString("hu-HU", { month: "short", day: "numeric" })}
                  </Text>
                )}
              </View>
              <View style={s.convRow}>
                <Text style={s.convUser} numberOfLines={1}>
                  {item.otherUser?.displayName ?? item.otherUser?.username ?? "Felhasználó"}
                </Text>
                {(item.unreadCount ?? 0) > 0 && (
                  <View style={s.unreadBadge}>
                    <Text style={s.unreadText}>{item.unreadCount}</Text>
                  </View>
                )}
              </View>
              {item.lastMessage && (
                <Text style={s.convLastMsg} numberOfLines={1}>
                  {item.lastMessage}
                </Text>
              )}
            </View>
          </Pressable>
        )}
      />
    </View>
  );
}

function styles(colors: ReturnType<typeof useColors>, insets: { top: number }) {
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    centered: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, paddingHorizontal: 32 },
    header: {
      paddingTop: topPad + 12, paddingBottom: 10, paddingHorizontal: 16,
      borderBottomWidth: 1, borderBottomColor: colors.border,
      backgroundColor: colors.background,
    },
    headerTitle: { fontSize: 22, fontFamily: "Inter_700Bold", color: colors.foreground },
    listContent: { paddingBottom: Platform.OS === "web" ? 34 : 100 },
    separator: { height: 1, backgroundColor: colors.border, marginLeft: 76 },
    convItem: {
      flexDirection: "row", alignItems: "center",
      paddingVertical: 14, paddingHorizontal: 16, gap: 12,
      backgroundColor: colors.background,
    },
    convItemPressed: { backgroundColor: colors.muted },
    listingThumb: { width: 52, height: 52, borderRadius: 10 },
    thumbPlaceholder: {
      backgroundColor: colors.muted, alignItems: "center", justifyContent: "center",
    },
    convContent: { flex: 1, gap: 2 },
    convRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
    convTitle: { flex: 1, fontSize: 14, fontFamily: "Inter_600SemiBold", color: colors.foreground },
    convTime: { fontSize: 11, fontFamily: "Inter_400Regular", color: colors.mutedForeground },
    convUser: { flex: 1, fontSize: 13, fontFamily: "Inter_500Medium", color: colors.mutedForeground },
    convLastMsg: { fontSize: 13, fontFamily: "Inter_400Regular", color: colors.mutedForeground },
    unreadBadge: {
      minWidth: 20, height: 20, borderRadius: 10,
      backgroundColor: colors.primary, alignItems: "center", justifyContent: "center",
      paddingHorizontal: 4,
    },
    unreadText: { color: colors.primaryForeground, fontSize: 11, fontFamily: "Inter_700Bold" },
    authTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: colors.foreground, textAlign: "center" },
    authBtn: {
      backgroundColor: colors.primary, borderRadius: 10, paddingHorizontal: 32, paddingVertical: 12,
    },
    authBtnText: { color: colors.primaryForeground, fontSize: 15, fontFamily: "Inter_600SemiBold" },
    emptyText: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: colors.foreground, textAlign: "center" },
    emptySubText: { fontSize: 13, fontFamily: "Inter_400Regular", color: colors.mutedForeground, textAlign: "center" },
  });
}
