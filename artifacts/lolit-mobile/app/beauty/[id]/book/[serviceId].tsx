import { useAuth } from "@clerk/clerk-expo";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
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
import {
  useGetBeautyProvider,
  useGetBeautyAvailability,
  useCreateBeautyBooking,
  getGetBeautyProviderQueryKey,
  getGetBeautyAvailabilityQueryKey,
} from "@workspace/api-client-react";

function toYmd(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function nextNDays(n: number) {
  const days: Date[] = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  for (let i = 0; i < n; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    days.push(d);
  }
  return days;
}

const WEEKDAY_SHORT = ["V", "H", "K", "Sz", "Cs", "P", "Sz"];

export default function BeautyBookingScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { id, serviceId } = useLocalSearchParams<{ id: string; serviceId: string }>();
  const { isSignedIn } = useAuth();

  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [success, setSuccess] = useState(false);

  const { data: providerData, isLoading: loadingProvider } = useGetBeautyProvider(id ?? "", {
    query: { enabled: !!id, queryKey: getGetBeautyProviderQueryKey(id ?? "") },
  });
  const provider = providerData as unknown as
    | { id: string; displayName: string; services?: { id: string; name: string; price: number; durationMinutes: number }[] }
    | undefined;
  const service = provider?.services?.find((sv) => sv.id === serviceId);

  const dateStr = selectedDate ? toYmd(selectedDate) : "";
  const { data: availability, isLoading: loadingAvailability } = useGetBeautyAvailability(
    id ?? "",
    { date: dateStr, serviceOfferingId: serviceId ?? "" },
    {
      query: {
        enabled: !!id && !!serviceId && !!dateStr,
        queryKey: getGetBeautyAvailabilityQueryKey(id ?? "", { date: dateStr, serviceOfferingId: serviceId ?? "" }),
      },
    },
  );
  const slots = (availability as unknown as string[] | undefined) ?? [];

  const { mutateAsync: createBooking, isPending } = useCreateBeautyBooking();

  const days = useMemo(() => nextNDays(21), []);

  const s = styles(colors, insets);

  if (!isSignedIn) {
    return (
      <View style={[s.container, s.centered]}>
        <Ionicons name="calendar-outline" size={48} color={colors.mutedForeground} />
        <Text style={s.authTitle}>Jelentkezz be a foglaláshoz</Text>
        <Pressable style={s.authBtn} onPress={() => router.push("/sign-in")}>
          <Text style={s.authBtnText}>Bejelentkezés</Text>
        </Pressable>
      </View>
    );
  }

  if (loadingProvider || !provider || !service) {
    return (
      <View style={[s.container, s.centered]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (success) {
    return (
      <View style={[s.container, s.centered]}>
        <Ionicons name="checkmark-circle" size={64} color={colors.ilolit} />
        <Text style={s.successTitle}>Foglalási kérés elküldve!</Text>
        <Text style={s.successSubtitle}>
          {provider.displayName} hamarosan visszaigazolja a foglalásodat.
        </Text>
        <Pressable style={s.successBtn} onPress={() => router.replace("/beauty/bookings")}>
          <Text style={s.successBtnText}>Foglalásaim megtekintése</Text>
        </Pressable>
      </View>
    );
  }

  const handleConfirm = async () => {
    if (!selectedDate || !selectedTime) return;
    try {
      await createBooking({
        data: {
          providerId: id ?? "",
          serviceOfferingId: serviceId ?? "",
          bookingDate: dateStr,
          bookingTime: selectedTime,
          customerNotes: notes.trim() || undefined,
        },
      });
      setSuccess(true);
    } catch {
      Alert.alert("Hiba", "Nem sikerült létrehozni a foglalást. Válassz másik időpontot.");
    }
  };

  return (
    <View style={s.container}>
      <View style={[s.header, { paddingTop: Platform.OS === "web" ? 67 : insets.top + 8 }]}>
        <Pressable style={s.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={colors.foreground} />
        </Pressable>
        <Text style={s.headerTitle}>Foglalás</Text>
      </View>

      <ScrollView contentContainerStyle={s.scroll}>
        <View style={s.serviceCard}>
          <Text style={s.serviceName}>{service.name}</Text>
          <Text style={s.serviceMeta}>{provider.displayName} · {service.durationMinutes} perc</Text>
          <Text style={s.servicePrice}>{service.price.toLocaleString("hu-HU")} Ft</Text>
        </View>

        <Text style={s.sectionLabel}>Válassz dátumot</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.dateRow}>
          {days.map((d) => {
            const active = selectedDate && toYmd(selectedDate) === toYmd(d);
            return (
              <Pressable
                key={toYmd(d)}
                style={[s.dateChip, active && s.dateChipActive]}
                onPress={() => {
                  setSelectedDate(d);
                  setSelectedTime(null);
                }}
              >
                <Text style={[s.dateChipDay, active && s.dateChipTextActive]}>{WEEKDAY_SHORT[d.getDay()]}</Text>
                <Text style={[s.dateChipNum, active && s.dateChipTextActive]}>{d.getDate()}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {selectedDate && (
          <>
            <Text style={s.sectionLabel}>Válassz időpontot</Text>
            {loadingAvailability ? (
              <ActivityIndicator color={colors.primary} style={{ marginVertical: 12 }} />
            ) : slots.length === 0 ? (
              <Text style={s.emptyText}>Nincs elérhető időpont ezen a napon.</Text>
            ) : (
              <View style={s.timeGrid}>
                {slots.map((t) => (
                  <Pressable
                    key={t}
                    style={[s.timeChip, selectedTime === t && s.timeChipActive]}
                    onPress={() => setSelectedTime(t)}
                  >
                    <Text style={[s.timeChipText, selectedTime === t && s.timeChipTextActive]}>{t}</Text>
                  </Pressable>
                ))}
              </View>
            )}
          </>
        )}

        <Text style={s.sectionLabel}>Megjegyzés (opcionális)</Text>
        <TextInput
          style={s.notesInput}
          value={notes}
          onChangeText={setNotes}
          placeholder="pl. Kérlek hívj fel érkezés előtt."
          placeholderTextColor={colors.mutedForeground}
          multiline
          numberOfLines={3}
          textAlignVertical="top"
        />
      </ScrollView>

      <View style={[s.bottomBar, { paddingBottom: Platform.OS === "web" ? 34 : insets.bottom + 8 }]}>
        <Pressable
          style={[s.confirmBtn, (!selectedDate || !selectedTime || isPending) && s.confirmBtnDisabled]}
          onPress={handleConfirm}
          disabled={!selectedDate || !selectedTime || isPending}
        >
          {isPending ? (
            <ActivityIndicator color={colors.primaryForeground} />
          ) : (
            <Text style={s.confirmBtnText}>Foglalás megerősítése</Text>
          )}
        </Pressable>
      </View>
    </View>
  );
}

function styles(colors: ReturnType<typeof useColors>, insets: { top: number; bottom: number }) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    centered: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, padding: 24 },
    header: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 16, paddingBottom: 10 },
    backBtn: { width: 32, height: 32, alignItems: "center", justifyContent: "center" },
    headerTitle: { fontSize: 18, fontFamily: "Inter_700Bold", color: colors.foreground },
    scroll: { padding: 16, gap: 4, paddingBottom: 120 },
    serviceCard: {
      backgroundColor: colors.card, borderRadius: 14, borderWidth: 1, borderColor: colors.border,
      padding: 14, gap: 3, marginBottom: 12,
    },
    serviceName: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: colors.foreground },
    serviceMeta: { fontSize: 12, fontFamily: "Inter_400Regular", color: colors.mutedForeground },
    servicePrice: { fontSize: 15, fontFamily: "Inter_700Bold", color: colors.primary, marginTop: 2 },
    sectionLabel: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: colors.foreground, marginTop: 14, marginBottom: 8 },
    emptyText: { fontSize: 13, fontFamily: "Inter_400Regular", color: colors.mutedForeground },
    dateRow: { gap: 8 },
    dateChip: {
      width: 48, alignItems: "center", paddingVertical: 10, borderRadius: 12,
      borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card,
    },
    dateChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
    dateChipDay: { fontSize: 11, fontFamily: "Inter_500Medium", color: colors.mutedForeground },
    dateChipNum: { fontSize: 15, fontFamily: "Inter_700Bold", color: colors.foreground, marginTop: 2 },
    dateChipTextActive: { color: colors.primaryForeground },
    timeGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    timeChip: {
      paddingHorizontal: 14, paddingVertical: 9, borderRadius: 10,
      borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card,
    },
    timeChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
    timeChipText: { fontSize: 13, fontFamily: "Inter_500Medium", color: colors.foreground },
    timeChipTextActive: { color: colors.primaryForeground },
    notesInput: {
      borderWidth: 1, borderColor: colors.border, borderRadius: 10,
      paddingHorizontal: 12, paddingVertical: 10, height: 80,
      fontSize: 14, fontFamily: "Inter_400Regular", color: colors.foreground,
      backgroundColor: colors.card,
    },
    bottomBar: {
      position: "absolute", left: 0, right: 0, bottom: 0,
      paddingHorizontal: 16, paddingTop: 10,
      borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.background,
    },
    confirmBtn: { backgroundColor: colors.primary, borderRadius: 14, paddingVertical: 16, alignItems: "center" },
    confirmBtnDisabled: { opacity: 0.5 },
    confirmBtnText: { color: colors.primaryForeground, fontSize: 16, fontFamily: "Inter_600SemiBold" },
    successTitle: { fontSize: 20, fontFamily: "Inter_700Bold", color: colors.foreground, textAlign: "center" },
    successSubtitle: { fontSize: 14, fontFamily: "Inter_400Regular", color: colors.mutedForeground, textAlign: "center" },
    successBtn: { backgroundColor: colors.primary, borderRadius: 12, paddingHorizontal: 24, paddingVertical: 14, marginTop: 8 },
    successBtnText: { color: colors.primaryForeground, fontSize: 14, fontFamily: "Inter_600SemiBold" },
    authTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: colors.foreground },
    authBtn: { backgroundColor: colors.primary, borderRadius: 10, paddingHorizontal: 32, paddingVertical: 12 },
    authBtnText: { color: colors.primaryForeground, fontSize: 15, fontFamily: "Inter_600SemiBold" },
  });
}
