import { useAuth } from "@clerk/clerk-expo";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/useColors";
import { BOOKING_STATUS_COLORS, BOOKING_STATUS_LABELS } from "@/constants/beauty";
import {
  useGetMyBeautyBookings,
  useCancelBeautyBooking,
  useCreateBeautyReview,
  getGetMyBeautyBookingsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

type Booking = {
  id: string;
  status: string;
  bookingDate: string;
  bookingTime: string;
  totalPrice: number;
  customerNotes?: string | null;
  providerNotes?: string | null;
  provider?: { displayName: string; address?: string | null } | null;
  serviceOffering?: { name: string } | null;
};

export default function BeautyMyBookingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { isSignedIn } = useAuth();
  const queryClient = useQueryClient();

  const [reviewBooking, setReviewBooking] = useState<Booking | null>(null);
  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState("");

  const { data, isLoading, refetch } = useGetMyBeautyBookings(
    { role: "customer" },
    { query: { enabled: isSignedIn === true, queryKey: getGetMyBeautyBookingsQueryKey({ role: "customer" }) } },
  );
  const bookings = ((data as unknown as Booking[] | undefined) ?? []).sort(
    (a, b) => (a.bookingDate + a.bookingTime < b.bookingDate + b.bookingTime ? 1 : -1),
  );

  const { mutateAsync: cancelBooking } = useCancelBeautyBooking();
  const { mutateAsync: createReview, isPending: reviewPending } = useCreateBeautyReview();

  const s = styles(colors, insets);

  if (!isSignedIn) {
    return (
      <View style={[s.container, s.centered]}>
        <Ionicons name="calendar-outline" size={48} color={colors.mutedForeground} />
        <Text style={s.authTitle}>Jelentkezz be a foglalásaid megtekintéséhez</Text>
        <Pressable style={s.authBtn} onPress={() => router.push("/sign-in")}>
          <Text style={s.authBtnText}>Bejelentkezés</Text>
        </Pressable>
      </View>
    );
  }

  const handleCancel = (id: string) => {
    Alert.alert("Foglalás lemondása", "Biztosan lemondod ezt a foglalást?", [
      { text: "Mégse", style: "cancel" },
      {
        text: "Lemondás",
        style: "destructive",
        onPress: async () => {
          try {
            await cancelBooking({ id });
            queryClient.invalidateQueries({ queryKey: getGetMyBeautyBookingsQueryKey({ role: "customer" }) });
            refetch();
          } catch {
            Alert.alert("Hiba", "Nem sikerült lemondani a foglalást.");
          }
        },
      },
    ]);
  };

  const submitReview = async () => {
    if (!reviewBooking) return;
    try {
      await createReview({ id: reviewBooking.id, data: { rating, reviewText: reviewText.trim() || undefined } });
      setReviewBooking(null);
      setRating(5);
      setReviewText("");
      refetch();
    } catch {
      Alert.alert("Hiba", "Nem sikerült elküldeni az értékelést.");
    }
  };

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  return (
    <View style={s.container}>
      <Text style={[s.screenTitle, { paddingTop: topPad + 16 }]}>Foglalásaim</Text>
      {isLoading ? (
        <View style={s.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : bookings.length === 0 ? (
        <View style={s.centered}>
          <Ionicons name="calendar-outline" size={48} color={colors.mutedForeground} />
          <Text style={s.emptyText}>Még nincs egy foglalásod sem.</Text>
        </View>
      ) : (
        <FlatList
          data={bookings}
          keyExtractor={(b) => b.id}
          contentContainerStyle={s.list}
          renderItem={({ item }) => (
            <View style={s.card}>
              <View style={s.cardHeader}>
                <Text style={s.providerName}>{item.provider?.displayName ?? "Szolgáltató"}</Text>
                <View style={[s.statusBadge, { backgroundColor: BOOKING_STATUS_COLORS[item.status] ?? colors.muted }]}>
                  <Text style={s.statusBadgeText}>{BOOKING_STATUS_LABELS[item.status] ?? item.status}</Text>
                </View>
              </View>
              <Text style={s.serviceName}>{item.serviceOffering?.name ?? "Szolgáltatás"}</Text>
              <Text style={s.meta}>{item.bookingDate} · {item.bookingTime}</Text>
              <Text style={s.price}>{item.totalPrice.toLocaleString("hu-HU")} Ft</Text>
              {item.customerNotes ? <Text style={s.notes}>Megjegyzésed: {item.customerNotes}</Text> : null}
              {item.providerNotes ? <Text style={s.notes}>Szolgáltató megjegyzése: {item.providerNotes}</Text> : null}

              <View style={s.actionsRow}>
                {(item.status === "PENDING" || item.status === "CONFIRMED") && (
                  <Pressable style={s.cancelBtn} onPress={() => handleCancel(item.id)}>
                    <Text style={s.cancelBtnText}>Lemondás</Text>
                  </Pressable>
                )}
                {item.status === "COMPLETED" && (
                  <Pressable style={s.reviewBtn} onPress={() => setReviewBooking(item)}>
                    <Text style={s.reviewBtnText}>Értékelés írása</Text>
                  </Pressable>
                )}
              </View>
            </View>
          )}
        />
      )}

      <Modal visible={!!reviewBooking} transparent animationType="fade" onRequestClose={() => setReviewBooking(null)}>
        <View style={s.modalOverlay}>
          <View style={s.modalCard}>
            <Text style={s.modalTitle}>Értékelés</Text>
            <View style={s.starsRow}>
              {[1, 2, 3, 4, 5].map((n) => (
                <Pressable key={n} onPress={() => setRating(n)}>
                  <Ionicons name={n <= rating ? "star" : "star-outline"} size={28} color={colors.secondary} />
                </Pressable>
              ))}
            </View>
            <TextInput
              style={s.modalInput}
              value={reviewText}
              onChangeText={setReviewText}
              placeholder="Írd le a tapasztalataidat (opcionális)"
              placeholderTextColor={colors.mutedForeground}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
            <View style={s.modalActionsRow}>
              <Pressable style={s.modalCancelBtn} onPress={() => setReviewBooking(null)}>
                <Text style={s.modalCancelBtnText}>Mégse</Text>
              </Pressable>
              <Pressable style={s.modalSubmitBtn} onPress={submitReview} disabled={reviewPending}>
                {reviewPending ? (
                  <ActivityIndicator color={colors.primaryForeground} />
                ) : (
                  <Text style={s.modalSubmitBtnText}>Küldés</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function styles(colors: ReturnType<typeof useColors>, insets: { top: number; bottom: number }) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    centered: { flex: 1, alignItems: "center", justifyContent: "center", gap: 16 },
    emptyText: { fontSize: 14, fontFamily: "Inter_400Regular", color: colors.mutedForeground },
    screenTitle: { fontSize: 22, fontFamily: "Inter_700Bold", color: colors.foreground, paddingHorizontal: 16, paddingBottom: 8 },
    list: { padding: 16, gap: 12, paddingBottom: (Platform.OS === "web" ? 34 : insets.bottom) + 90 },
    card: {
      backgroundColor: colors.card, borderRadius: 14,
      borderWidth: 1, borderColor: colors.border, padding: 14, gap: 4,
    },
    cardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
    providerName: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: colors.foreground },
    statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
    statusBadgeText: { fontSize: 11, fontFamily: "Inter_700Bold", color: "#fff" },
    serviceName: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: colors.foreground, marginTop: 2 },
    meta: { fontSize: 12, fontFamily: "Inter_400Regular", color: colors.mutedForeground },
    price: { fontSize: 14, fontFamily: "Inter_700Bold", color: colors.foreground, marginTop: 2 },
    notes: { fontSize: 12, fontFamily: "Inter_400Regular", color: colors.mutedForeground, fontStyle: "italic" },
    actionsRow: { flexDirection: "row", gap: 8, marginTop: 8 },
    cancelBtn: {
      paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8,
      borderWidth: 1, borderColor: colors.destructive,
    },
    cancelBtnText: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: colors.destructive },
    reviewBtn: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8, backgroundColor: colors.primary },
    reviewBtnText: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: colors.primaryForeground },
    authTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: colors.foreground },
    authBtn: { backgroundColor: colors.primary, borderRadius: 10, paddingHorizontal: 32, paddingVertical: 12 },
    authBtnText: { color: colors.primaryForeground, fontSize: 15, fontFamily: "Inter_600SemiBold" },
    modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", alignItems: "center", justifyContent: "center", padding: 24 },
    modalCard: { width: "100%", backgroundColor: colors.card, borderRadius: 16, padding: 20, gap: 12 },
    modalTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: colors.foreground },
    starsRow: { flexDirection: "row", gap: 6, justifyContent: "center" },
    modalInput: {
      borderWidth: 1, borderColor: colors.border, borderRadius: 10,
      paddingHorizontal: 12, paddingVertical: 10, height: 90,
      fontSize: 14, fontFamily: "Inter_400Regular", color: colors.foreground,
    },
    modalActionsRow: { flexDirection: "row", gap: 10 },
    modalCancelBtn: { flex: 1, alignItems: "center", paddingVertical: 12, borderRadius: 10, borderWidth: 1, borderColor: colors.border },
    modalCancelBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: colors.foreground },
    modalSubmitBtn: { flex: 1, alignItems: "center", paddingVertical: 12, borderRadius: 10, backgroundColor: colors.primary },
    modalSubmitBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: colors.primaryForeground },
  });
}
