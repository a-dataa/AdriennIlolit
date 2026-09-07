import { useAuth } from "@clerk/clerk-expo";
import { Ionicons } from "@expo/vector-icons";
import * as WebBrowser from "expo-web-browser";
import { router, useLocalSearchParams } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  useGetListing,
  getGetListingQueryKey,
  useCreateTransaction,
  useInitiatePayment,
} from "@workspace/api-client-react";
import { useColors } from "@/hooks/useColors";
import { getImageUrl, ListingImageLike } from "@/utils/imageUrl";
import { Image } from "expo-image";

function formatPrice(n: number) {
  return n.toLocaleString("hu-HU") + " Ft";
}

export default function MobileCheckoutScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { id: listingId } = useLocalSearchParams<{ id: string }>();
  const { isSignedIn } = useAuth();
  const [loading, setLoading] = useState(false);

  const { data: listing, isLoading } = useGetListing(listingId ?? "", {
    query: { enabled: !!listingId, queryKey: getGetListingQueryKey(listingId ?? "") },
  });
  const l = listing as unknown as {
    id: string; title: string; price: number;
    images: ListingImageLike[];
  } | undefined;

  const createTx = useCreateTransaction();
  const initiatePayment = useInitiatePayment();

  const ilolitFee = l ? Math.max(200, Math.min(5000, l.price * 0.05)) : 0;
  const shippingFee = 990;
  const total = l ? l.price + ilolitFee + shippingFee : 0;

  const handlePay = async () => {
    if (!isSignedIn) { router.push("/sign-in"); return; }
    if (!l) return;
    setLoading(true);
    try {
      const tx = await createTx.mutateAsync({
        data: {
          listingId: l.id,
          isIlolitActive: true,
          paymentMethod: "card",
          shippingAddress: "Budapest",
        },
      });
      const txId = (tx as unknown as { id: string }).id;

      const paymentData = await initiatePayment.mutateAsync({ id: txId, data: { channel: "mobile" } });
      const url = (paymentData as unknown as { checkoutUrl: string }).checkoutUrl;

      const browserResult = await WebBrowser.openBrowserAsync(url);
      if (browserResult.type === "cancel" || browserResult.type === "dismiss") {
        Alert.alert(
          "Fizetés megszakítva",
          "Ha már fizettél, a tranzakciód hamarosan frissül.",
          [{ text: "OK" }],
        );
      }
      router.replace("/(tabs)");
    } catch {
      Alert.alert("Hiba", "Nem sikerült megindítani a fizetést. Próbáld újra.");
    } finally {
      setLoading(false);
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
      <View style={[s.header, { paddingTop: insets.top + 8 }]}>
        <Pressable style={s.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={colors.foreground} />
        </Pressable>
        <Text style={s.headerTitle}>Pénztár</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={s.scroll}>
        <View style={s.productCard}>
          <Image
            source={{ uri: getImageUrl(l.images?.[0]) }}
            style={s.productImg}
            contentFit="cover"
          />
          <View style={s.productInfo}>
            <Text style={s.productTitle} numberOfLines={2}>{l.title}</Text>
            <Text style={s.productPrice}>{formatPrice(l.price)}</Text>
          </View>
        </View>

        <View style={s.ilolitBox}>
          <Ionicons name="shield-checkmark" size={22} color={colors.ilolit} />
          <View style={{ flex: 1 }}>
            <Text style={[s.ilolitTitle, { color: colors.ilolit }]}>Ilolit védelem aktív</Text>
            <Text style={s.ilolitDesc}>
              Pénzed letétben van, amíg visszaigazolod a csomagot.
            </Text>
          </View>
        </View>

        <View style={s.summaryCard}>
          <View style={s.summaryRow}>
            <Text style={s.summaryLabel}>Termék ára</Text>
            <Text style={s.summaryValue}>{formatPrice(l.price)}</Text>
          </View>
          <View style={s.summaryRow}>
            <Text style={[s.summaryLabel, { color: colors.ilolit }]}>Ilolit díj</Text>
            <Text style={[s.summaryValue, { color: colors.ilolit }]}>{formatPrice(ilolitFee)}</Text>
          </View>
          <View style={s.summaryRow}>
            <Text style={[s.summaryLabel, { color: colors.mutedForeground }]}>Szállítás</Text>
            <Text style={[s.summaryValue, { color: colors.mutedForeground }]}>{formatPrice(shippingFee)}</Text>
          </View>
          <View style={[s.summaryRow, s.totalRow]}>
            <Text style={s.totalLabel}>Összesen</Text>
            <Text style={s.totalValue}>{formatPrice(total)}</Text>
          </View>
        </View>

        <Text style={s.hint}>
          A fizetés biztonságos Stripe oldalon történik. Visszatérés után láthatod a megrendelésed.
        </Text>
      </ScrollView>

      <View style={[s.bottomBar, { paddingBottom: insets.bottom + 8 }]}>
        <Pressable
          style={[s.payBtn, loading && { opacity: 0.6 }]}
          onPress={handlePay}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Ionicons name="card-outline" size={20} color="#fff" />
              <Text style={s.payBtnText}>Fizetés ({formatPrice(total)})</Text>
            </>
          )}
        </Pressable>
      </View>
    </View>
  );
}

function styles(colors: ReturnType<typeof useColors>, insets: { top: number; bottom: number }) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    centered: { alignItems: "center", justifyContent: "center" },
    header: {
      flexDirection: "row", alignItems: "center", justifyContent: "space-between",
      paddingHorizontal: 16, paddingBottom: 12,
      borderBottomWidth: 1, borderBottomColor: colors.border,
    },
    backBtn: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
    headerTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold", color: colors.foreground },
    scroll: { padding: 16, gap: 16, paddingBottom: 40 },
    productCard: {
      flexDirection: "row", gap: 12, padding: 12,
      backgroundColor: colors.card, borderRadius: 14,
      borderWidth: 1, borderColor: colors.border,
    },
    productImg: { width: 72, height: 72, borderRadius: 10 },
    productInfo: { flex: 1, justifyContent: "center", gap: 4 },
    productTitle: { fontSize: 14, fontFamily: "Inter_500Medium", color: colors.foreground },
    productPrice: { fontSize: 16, fontFamily: "Inter_700Bold", color: colors.primary },
    ilolitBox: {
      flexDirection: "row", gap: 10, padding: 14,
      backgroundColor: colors.ilolit + "18",
      borderWidth: 1, borderColor: colors.ilolit + "40",
      borderRadius: 12,
    },
    ilolitTitle: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
    ilolitDesc: { fontSize: 12, fontFamily: "Inter_400Regular", color: colors.mutedForeground, marginTop: 2 },
    summaryCard: {
      backgroundColor: colors.card, borderRadius: 14,
      borderWidth: 1, borderColor: colors.border, padding: 14, gap: 10,
    },
    summaryRow: { flexDirection: "row", justifyContent: "space-between" },
    summaryLabel: { fontSize: 14, fontFamily: "Inter_400Regular", color: colors.foreground },
    summaryValue: { fontSize: 14, fontFamily: "Inter_500Medium", color: colors.foreground },
    totalRow: {
      paddingTop: 10, marginTop: 4,
      borderTopWidth: 1, borderTopColor: colors.border,
    },
    totalLabel: { fontSize: 16, fontFamily: "Inter_700Bold", color: colors.foreground },
    totalValue: { fontSize: 18, fontFamily: "Inter_700Bold", color: colors.primary },
    hint: {
      fontSize: 12, fontFamily: "Inter_400Regular",
      color: colors.mutedForeground, textAlign: "center", lineHeight: 18,
    },
    bottomBar: {
      paddingHorizontal: 16, paddingTop: 10,
      borderTopWidth: 1, borderTopColor: colors.border,
      backgroundColor: colors.background,
    },
    payBtn: {
      flexDirection: "row", alignItems: "center", justifyContent: "center",
      gap: 8, backgroundColor: colors.secondary,
      borderRadius: 14, paddingVertical: 16,
    },
    payBtnText: { color: "#fff", fontSize: 16, fontFamily: "Inter_700Bold" },
  });
}
