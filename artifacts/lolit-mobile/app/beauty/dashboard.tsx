import { useAuth } from "@clerk/clerk-expo";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQueryClient } from "@tanstack/react-query";

import { useColors } from "@/hooks/useColors";
import {
  BEAUTY_SERVICE_TYPES,
  BOOKING_STATUS_COLORS,
  BOOKING_STATUS_LABELS,
  DAY_LABELS,
} from "@/constants/beauty";
import {
  useGetMyBeautyProvider,
  useGetMyBeautyBookings,
  useRespondToBeautyBooking,
  useCompleteBeautyBooking,
  useCreateBeautyServiceOffering,
  useDeleteBeautyServiceOffering,
  useUpdateBeautyServiceOffering,
  useGetBeautyTimeSlots,
  useReplaceBeautyTimeSlots,
  useUpdateBeautyProvider,
  getGetMyBeautyProviderQueryKey,
  getGetMyBeautyBookingsQueryKey,
  getGetBeautyTimeSlotsQueryKey,
} from "@workspace/api-client-react";

type Booking = {
  id: string;
  status: string;
  bookingDate: string;
  bookingTime: string;
  totalPrice: number;
  customerNotes?: string | null;
  customer?: { fullName?: string; username?: string } | null;
  serviceOffering?: { name: string } | null;
};

type Service = {
  id: string;
  name: string;
  serviceType: string;
  price: number;
  durationMinutes: number;
  isAvailable: boolean;
};

type TimeSlot = { id: string; dayOfWeek: number | null; startTime: string; endTime: string };

type Tab = "bookings" | "services" | "schedule";

export default function BeautyDashboardScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { isSignedIn } = useAuth();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<Tab>("bookings");

  const { data: myProvider, isLoading: loadingMine } = useGetMyBeautyProvider({
    query: { enabled: isSignedIn === true, queryKey: getGetMyBeautyProviderQueryKey() },
  });
  const provider = myProvider as unknown as { id: string; displayName: string } | undefined;

  useEffect(() => {
    if (isSignedIn && !loadingMine && !provider) {
      router.replace("/beauty/register");
    }
  }, [isSignedIn, loadingMine, provider]);

  const s = styles(colors, insets);

  if (!isSignedIn) {
    return (
      <View style={[s.container, s.centered]}>
        <Ionicons name="storefront-outline" size={48} color={colors.mutedForeground} />
        <Text style={s.authTitle}>Jelentkezz be a szolgáltatói irányítópulthoz</Text>
        <Pressable style={s.authBtn} onPress={() => router.push("/sign-in")}>
          <Text style={s.authBtnText}>Bejelentkezés</Text>
        </Pressable>
      </View>
    );
  }

  if (loadingMine || !provider) {
    return (
      <View style={[s.container, s.centered]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  return (
    <View style={s.container}>
      <View style={{ paddingTop: topPad + 16, paddingHorizontal: 16, paddingBottom: 4 }}>
        <View style={s.headerRow}>
          <Pressable style={s.headerBackBtn} onPress={() => router.back()} hitSlop={8}>
            <Ionicons name="arrow-back" size={22} color={colors.foreground} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={s.screenTitle}>{provider.displayName}</Text>
            <Text style={s.screenSubtitle}>Szolgáltatói irányítópult</Text>
          </View>
        </View>
      </View>

      <View style={s.tabRow}>
        {([
          { key: "bookings", label: "Foglalások" },
          { key: "services", label: "Szolgáltatások" },
          { key: "schedule", label: "Beosztás" },
        ] as { key: Tab; label: string }[]).map((t) => (
          <Pressable key={t.key} style={[s.tabBtn, tab === t.key && s.tabBtnActive]} onPress={() => setTab(t.key)}>
            <Text style={[s.tabBtnText, tab === t.key && s.tabBtnTextActive]}>{t.label}</Text>
          </Pressable>
        ))}
      </View>

      {tab === "bookings" && <BookingsTab providerId={provider.id} colors={colors} insets={insets} />}
      {tab === "services" && <ServicesTab providerId={provider.id} colors={colors} insets={insets} />}
      {tab === "schedule" && <ScheduleTab providerId={provider.id} colors={colors} insets={insets} />}
    </View>
  );
}

function BookingsTab({
  providerId,
  colors,
  insets,
}: {
  providerId: string;
  colors: ReturnType<typeof useColors>;
  insets: { top: number; bottom: number };
}) {
  const queryClient = useQueryClient();
  const s = styles(colors, insets);

  const { data, isLoading, refetch } = useGetMyBeautyBookings(
    { role: "provider" },
    { query: { queryKey: getGetMyBeautyBookingsQueryKey({ role: "provider" }) } },
  );
  const bookings = ((data as unknown as Booking[] | undefined) ?? []).sort(
    (a, b) => (a.bookingDate + a.bookingTime < b.bookingDate + b.bookingTime ? 1 : -1),
  );

  const { mutateAsync: respond } = useRespondToBeautyBooking();
  const { mutateAsync: complete } = useCompleteBeautyBooking();

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: getGetMyBeautyBookingsQueryKey({ role: "provider" }) });
    refetch();
  };

  const handleRespond = async (id: string, action: "confirm" | "reject") => {
    try {
      await respond({ id, data: { action } });
      invalidate();
    } catch {
      Alert.alert("Hiba", "Nem sikerült frissíteni a foglalást.");
    }
  };

  const handleComplete = async (id: string) => {
    try {
      await complete({ id });
      invalidate();
    } catch {
      Alert.alert("Hiba", "Nem sikerült teljesítettre állítani a foglalást.");
    }
  };

  if (isLoading) {
    return (
      <View style={s.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (bookings.length === 0) {
    return (
      <View style={s.centered}>
        <Ionicons name="calendar-outline" size={40} color={colors.mutedForeground} />
        <Text style={s.emptyText}>Még nincs foglalásod.</Text>
      </View>
    );
  }

  return (
    <FlatList
      data={bookings}
      keyExtractor={(b) => b.id}
      contentContainerStyle={s.list}
      renderItem={({ item }) => (
        <View style={s.card}>
          <View style={s.cardHeader}>
            <Text style={s.providerName}>{item.customer?.fullName ?? item.customer?.username ?? "Vásárló"}</Text>
            <View style={[s.statusBadge, { backgroundColor: BOOKING_STATUS_COLORS[item.status] ?? colors.muted }]}>
              <Text style={s.statusBadgeText}>{BOOKING_STATUS_LABELS[item.status] ?? item.status}</Text>
            </View>
          </View>
          <Text style={s.serviceName}>{item.serviceOffering?.name ?? "Szolgáltatás"}</Text>
          <Text style={s.meta}>{item.bookingDate} · {item.bookingTime}</Text>
          <Text style={s.price}>{item.totalPrice.toLocaleString("hu-HU")} Ft</Text>
          {item.customerNotes ? <Text style={s.notes}>Megjegyzés: {item.customerNotes}</Text> : null}

          <View style={s.actionsRow}>
            {item.status === "PENDING" && (
              <>
                <Pressable style={s.acceptBtn} onPress={() => handleRespond(item.id, "confirm")}>
                  <Text style={s.acceptBtnText}>Elfogadás</Text>
                </Pressable>
                <Pressable style={s.rejectBtn} onPress={() => handleRespond(item.id, "reject")}>
                  <Text style={s.rejectBtnText}>Elutasítás</Text>
                </Pressable>
              </>
            )}
            {item.status === "CONFIRMED" && (
              <Pressable style={s.acceptBtn} onPress={() => handleComplete(item.id)}>
                <Text style={s.acceptBtnText}>Teljesítve</Text>
              </Pressable>
            )}
          </View>
        </View>
      )}
    />
  );
}

function ServicesTab({
  providerId,
  colors,
  insets,
}: {
  providerId: string;
  colors: ReturnType<typeof useColors>;
  insets: { top: number; bottom: number };
}) {
  const s = styles(colors, insets);
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [serviceType, setServiceType] = useState(BEAUTY_SERVICE_TYPES[0].value);
  const [price, setPrice] = useState("");
  const [duration, setDuration] = useState("60");

  const { data: myProvider, refetch } = useGetMyBeautyProvider({
    query: { queryKey: getGetMyBeautyProviderQueryKey() },
  });
  const provider = myProvider as unknown as { services?: Service[] } | undefined;
  const services = provider?.services ?? [];

  const { mutateAsync: createService, isPending } = useCreateBeautyServiceOffering();
  const { mutateAsync: deleteService } = useDeleteBeautyServiceOffering();
  const { mutateAsync: updateService } = useUpdateBeautyServiceOffering();

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: getGetMyBeautyProviderQueryKey() });
    refetch();
  };

  const handleToggleAvailable = async (svc: Service) => {
    // Optimistic update
    queryClient.setQueryData(getGetMyBeautyProviderQueryKey(), (old: any) => {
      if (!old) return old;
      const patchServices = (arr: any[]) => arr?.map((s: any) => s.id === svc.id ? { ...s, isAvailable: !svc.isAvailable } : s);
      if (Array.isArray(old)) return patchServices(old);
      return { ...old, services: patchServices(old.services ?? []) };
    });
    try {
      await updateService({ id: svc.id, data: { serviceType: svc.serviceType, name: svc.name, price: svc.price, durationMinutes: svc.durationMinutes, isAvailable: !svc.isAvailable } });
      invalidate();
    } catch {
      invalidate(); // revert on error
      Alert.alert("Hiba", "Nem sikerült frissíteni a szolgáltatást.");
    }
  };

  const handleCreate = async () => {
    if (!name.trim() || !price || isNaN(Number(price))) {
      Alert.alert("Hiányzó adat", "Adj meg nevet és érvényes árat!");
      return;
    }
    try {
      await createService({
        id: providerId,
        data: {
          serviceType,
          name: name.trim(),
          price: Math.round(Number(price)),
          durationMinutes: Number(duration) || 60,
        },
      });
      setModalOpen(false);
      setName("");
      setPrice("");
      setDuration("60");
      invalidate();
    } catch {
      Alert.alert("Hiba", "Nem sikerült létrehozni a szolgáltatást.");
    }
  };

  const handleDelete = (id: string) => {
    Alert.alert("Szolgáltatás törlése", "Biztosan törlöd ezt a szolgáltatást?", [
      { text: "Mégse", style: "cancel" },
      {
        text: "Törlés",
        style: "destructive",
        onPress: async () => {
          try {
            await deleteService({ id });
            invalidate();
          } catch {
            Alert.alert("Hiba", "Nem sikerült törölni a szolgáltatást.");
          }
        },
      },
    ]);
  };

  return (
    <View style={{ flex: 1 }}>
      <FlatList
        data={services}
        keyExtractor={(sv) => sv.id}
        contentContainerStyle={s.list}
        ListHeaderComponent={
          <Pressable style={s.addBtn} onPress={() => setModalOpen(true)}>
            <Ionicons name="add-circle-outline" size={18} color={colors.primary} />
            <Text style={s.addBtnText}>Új szolgáltatás</Text>
          </Pressable>
        }
        ListEmptyComponent={
          <View style={s.centered}>
            <Text style={s.emptyText}>Még nincs szolgáltatásod.</Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={s.card}>
            <View style={s.cardHeader}>
              <Text style={s.serviceName}>{item.name}</Text>
              <Pressable onPress={() => handleDelete(item.id)} hitSlop={8}>
                <Ionicons name="trash-outline" size={18} color={colors.destructive} />
              </Pressable>
            </View>
            <Text style={s.meta}>{item.durationMinutes} perc</Text>
            <Text style={s.price}>{item.price.toLocaleString("hu-HU")} Ft</Text>
            <View style={s.availRow}>
              <Text style={[s.availLabel, { color: item.isAvailable ? colors.primary : colors.mutedForeground }]}>
                {item.isAvailable ? "Elérhető" : "Nem elérhető"}
              </Text>
              <Switch
                value={item.isAvailable}
                onValueChange={() => handleToggleAvailable(item)}
                trackColor={{ false: colors.border, true: colors.primary + "66" }}
                thumbColor={item.isAvailable ? colors.primary : colors.mutedForeground}
              />
            </View>
          </View>
        )}
      />

      <Modal visible={modalOpen} transparent animationType="fade" onRequestClose={() => setModalOpen(false)}>
        <View style={s.modalOverlay}>
          <View style={s.modalCard}>
            <View style={s.modalHeaderRow}>
              <Text style={s.modalTitle}>Új szolgáltatás</Text>
              <Pressable style={s.modalCloseBtn} onPress={() => setModalOpen(false)} hitSlop={8}>
                <Ionicons name="close" size={22} color={colors.mutedForeground} />
              </Pressable>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <Text style={s.fieldLabel}>Kategória</Text>
              <Text style={s.fieldHint}>Csúsztasd oldalra a további kategóriákért →</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chipRow}>
                {BEAUTY_SERVICE_TYPES.map((t) => (
                  <Pressable
                    key={t.value}
                    style={[s.chip, serviceType === t.value && s.chipActive]}
                    onPress={() => setServiceType(t.value)}
                  >
                    <Text style={s.chipEmoji}>{t.icon}</Text>
                    <Text style={[s.chipText, serviceType === t.value && s.chipTextActive]}>{t.label}</Text>
                  </Pressable>
                ))}
              </ScrollView>

              <Text style={s.fieldLabel}>Szolgáltatás neve</Text>
              <Text style={s.fieldHint}>Ha nem illik egy kategóriába se, adj neki saját nevet</Text>
              <TextInput
                style={s.modalInput}
                value={name}
                onChangeText={setName}
                placeholder="pl. Géllakk manikűr"
                placeholderTextColor={colors.mutedForeground}
              />

              <Text style={s.fieldLabel}>Ár (Ft)</Text>
              <TextInput
                style={s.modalInput}
                value={price}
                onChangeText={setPrice}
                placeholder="pl. 8000"
                placeholderTextColor={colors.mutedForeground}
                keyboardType="numeric"
              />

              <Text style={s.fieldLabel}>Időtartam (perc)</Text>
              <Text style={s.fieldHint}>Írd be, hány percig tart a szolgáltatás</Text>
              <TextInput
                style={s.modalInput}
                value={duration}
                onChangeText={setDuration}
                placeholder="pl. 60"
                placeholderTextColor={colors.mutedForeground}
                keyboardType="numeric"
              />
              <View style={s.durationChipRow}>
                {[15, 30, 45, 60, 90, 120].map((d) => (
                  <Pressable
                    key={d}
                    style={[s.durationChip, duration === String(d) && s.chipActive]}
                    onPress={() => setDuration(String(d))}
                  >
                    <Text style={[s.chipText, duration === String(d) && s.chipTextActive]}>{d} p</Text>
                  </Pressable>
                ))}
              </View>
            </ScrollView>
            <View style={s.modalActionsRow}>
              <Pressable style={s.modalCancelBtn} onPress={() => setModalOpen(false)}>
                <Text style={s.modalCancelBtnText}>Mégse</Text>
              </Pressable>
              <Pressable style={s.modalSubmitBtn} onPress={handleCreate} disabled={isPending}>
                {isPending ? (
                  <ActivityIndicator color={colors.primaryForeground} />
                ) : (
                  <Text style={s.modalSubmitBtnText}>Létrehozás</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const INTERVAL_OPTIONS = [15, 30, 60];

type Range = { localId: string; dayOfWeek: number; startTime: string; endTime: string };

let rangeIdCounter = 0;
function newRangeId() {
  rangeIdCounter += 1;
  return `r${rangeIdCounter}`;
}

function ScheduleTab({
  providerId,
  colors,
  insets,
}: {
  providerId: string;
  colors: ReturnType<typeof useColors>;
  insets: { top: number; bottom: number };
}) {
  const s = styles(colors, insets);
  const queryClient = useQueryClient();

  const { data, isLoading, refetch } = useGetBeautyTimeSlots(providerId, {
    query: { queryKey: getGetBeautyTimeSlotsQueryKey(providerId) },
  });
  const slots = (data as unknown as TimeSlot[] | undefined) ?? [];

  const { data: myProvider, refetch: refetchProvider } = useGetMyBeautyProvider({
    query: { queryKey: getGetMyBeautyProviderQueryKey() },
  });
  const provider = myProvider as unknown as
    | { displayName: string; region: string; slotIntervalMinutes?: number }
    | undefined;
  const { mutateAsync: updateProvider, isPending: savingInterval } = useUpdateBeautyProvider();

  const [localRanges, setLocalRanges] = useState<Range[]>([]);
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    if (!initialized && !isLoading) {
      setLocalRanges(
        slots
          .filter((sl) => sl.dayOfWeek !== null)
          .map((sl) => ({
            localId: newRangeId(),
            dayOfWeek: sl.dayOfWeek as number,
            startTime: sl.startTime,
            endTime: sl.endTime,
          })),
      );
      setInitialized(true);
    }
  }, [isLoading, initialized, slots]);

  const { mutateAsync: replaceSlots, isPending } = useReplaceBeautyTimeSlots();

  const dayRanges = (day: number) => localRanges.filter((r) => r.dayOfWeek === day);

  const toggleDay = (day: number) => {
    const has = dayRanges(day).length > 0;
    if (has) {
      setLocalRanges((prev) => prev.filter((r) => r.dayOfWeek !== day));
    } else {
      setLocalRanges((prev) => [
        ...prev,
        { localId: newRangeId(), dayOfWeek: day, startTime: "09:00", endTime: "17:00" },
      ]);
    }
  };

  const addRange = (day: number) => {
    setLocalRanges((prev) => [
      ...prev,
      { localId: newRangeId(), dayOfWeek: day, startTime: "09:00", endTime: "17:00" },
    ]);
  };

  const removeRange = (localId: string) => {
    setLocalRanges((prev) => prev.filter((r) => r.localId !== localId));
  };

  const updateRangeTime = (localId: string, field: "startTime" | "endTime", value: string) => {
    setLocalRanges((prev) => prev.map((r) => (r.localId === localId ? { ...r, [field]: value } : r)));
  };

  const handleSave = async () => {
    try {
      await replaceSlots({
        id: providerId,
        data: { slots: localRanges.map(({ dayOfWeek, startTime, endTime }) => ({ dayOfWeek, startTime, endTime })) },
      });
      queryClient.invalidateQueries({ queryKey: getGetBeautyTimeSlotsQueryKey(providerId) });
      refetch();
      Alert.alert("Kész", "A beosztásod frissült.");
    } catch {
      Alert.alert("Hiba", "Nem sikerült menteni a beosztást.");
    }
  };

  const handleIntervalChange = async (minutes: number) => {
    try {
      if (!provider) return;
      await updateProvider({
        id: providerId,
        data: {
          displayName: provider.displayName,
          region: provider.region,
          slotIntervalMinutes: minutes as 15 | 30 | 60,
        },
      });
      queryClient.invalidateQueries({ queryKey: getGetMyBeautyProviderQueryKey() });
      refetchProvider();
    } catch {
      Alert.alert("Hiba", "Nem sikerült frissíteni az időköz beállítást.");
    }
  };

  if (isLoading) {
    return (
      <View style={s.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={s.list}>
      <View style={s.dayRow}>
        <Text style={s.dayLabel}>Foglalási időköz</Text>
        <Text style={s.fieldHint}>
          Ennyi percenként ajánljunk foglalható időpontot a vásárlóknak (pl. 30 perces időközönként).
        </Text>
        <View style={s.durationChipRow}>
          {INTERVAL_OPTIONS.map((m) => (
            <Pressable
              key={m}
              style={[s.durationChip, provider?.slotIntervalMinutes === m && s.chipActive]}
              onPress={() => handleIntervalChange(m)}
              disabled={savingInterval}
            >
              <Text style={[s.chipText, provider?.slotIntervalMinutes === m && s.chipTextActive]}>{m} perc</Text>
            </Pressable>
          ))}
        </View>
      </View>

      {DAY_LABELS.map((label, day) => {
        const ranges = dayRanges(day);
        const isOpen = ranges.length > 0;
        return (
          <View key={day} style={s.dayRow}>
            <View style={s.dayHeader}>
              <Text style={s.dayLabel}>{label}</Text>
              <Switch value={isOpen} onValueChange={() => toggleDay(day)} trackColor={{ true: colors.primary }} />
            </View>
            {isOpen && (
              <>
                {ranges.map((r) => (
                  <View key={r.localId} style={s.timeInputRow}>
                    <TextInput
                      style={s.timeInput}
                      value={r.startTime}
                      onChangeText={(v) => updateRangeTime(r.localId, "startTime", v)}
                      placeholder="09:00"
                      placeholderTextColor={colors.mutedForeground}
                    />
                    <Text style={s.timeDash}>–</Text>
                    <TextInput
                      style={s.timeInput}
                      value={r.endTime}
                      onChangeText={(v) => updateRangeTime(r.localId, "endTime", v)}
                      placeholder="17:00"
                      placeholderTextColor={colors.mutedForeground}
                    />
                    {ranges.length > 1 && (
                      <Pressable onPress={() => removeRange(r.localId)} hitSlop={8}>
                        <Ionicons name="trash-outline" size={18} color={colors.destructive} />
                      </Pressable>
                    )}
                  </View>
                ))}
                <Pressable style={s.addRangeBtn} onPress={() => addRange(day)}>
                  <Ionicons name="add-circle-outline" size={16} color={colors.primary} />
                  <Text style={s.addRangeBtnText}>Új idősáv ezen a napon</Text>
                </Pressable>
              </>
            )}
          </View>
        );
      })}
      <Pressable style={[s.saveBtn, isPending && s.submitBtnDisabled]} onPress={handleSave} disabled={isPending}>
        {isPending ? (
          <ActivityIndicator color={colors.primaryForeground} />
        ) : (
          <Text style={s.saveBtnText}>Beosztás mentése</Text>
        )}
      </Pressable>
    </ScrollView>
  );
}

function styles(colors: ReturnType<typeof useColors>, insets: { top: number; bottom: number }) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    centered: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, padding: 24 },
    emptyText: { fontSize: 14, fontFamily: "Inter_400Regular", color: colors.mutedForeground },
    screenTitle: { fontSize: 20, fontFamily: "Inter_700Bold", color: colors.foreground },
    screenSubtitle: { fontSize: 13, fontFamily: "Inter_400Regular", color: colors.mutedForeground, marginTop: 2 },
    tabRow: { flexDirection: "row", paddingHorizontal: 16, gap: 8, marginTop: 12, marginBottom: 8 },
    tabBtn: { flex: 1, alignItems: "center", paddingVertical: 9, borderRadius: 10, backgroundColor: colors.muted },
    tabBtnActive: { backgroundColor: colors.primary },
    tabBtnText: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: colors.mutedForeground },
    tabBtnTextActive: { color: colors.primaryForeground },
    list: { padding: 16, gap: 12, paddingBottom: (Platform.OS === "web" ? 34 : insets.bottom) + 90 },
    card: { backgroundColor: colors.card, borderRadius: 14, borderWidth: 1, borderColor: colors.border, padding: 14, gap: 4 },
    cardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
    providerName: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: colors.foreground },
    statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
    statusBadgeText: { fontSize: 11, fontFamily: "Inter_700Bold", color: "#fff" },
    serviceName: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: colors.foreground },
    meta: { fontSize: 12, fontFamily: "Inter_400Regular", color: colors.mutedForeground },
    price: { fontSize: 14, fontFamily: "Inter_700Bold", color: colors.foreground, marginTop: 2 },
    availRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 6 },
    availLabel: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
    notes: { fontSize: 12, fontFamily: "Inter_400Regular", color: colors.mutedForeground, fontStyle: "italic" },
    actionsRow: { flexDirection: "row", gap: 8, marginTop: 8 },
    acceptBtn: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 8, backgroundColor: colors.ilolit },
    acceptBtnText: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: "#fff" },
    rejectBtn: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 8, borderWidth: 1, borderColor: colors.destructive },
    rejectBtnText: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: colors.destructive },
    addBtn: { flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 10, marginBottom: 6 },
    addBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: colors.primary },
    modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", alignItems: "center", justifyContent: "center", padding: 24 },
    modalCard: { width: "100%", backgroundColor: colors.card, borderRadius: 16, padding: 20, gap: 10, maxHeight: "85%" },
    modalTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: colors.foreground },
    chipRow: { gap: 8, paddingVertical: 4 },
    chip: {
      flexDirection: "row", alignItems: "center", gap: 4,
      paddingHorizontal: 10, paddingVertical: 6, borderRadius: 16,
      borderWidth: 1, borderColor: colors.border,
    },
    chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
    chipEmoji: { fontSize: 12 },
    chipText: { fontSize: 11, fontFamily: "Inter_500Medium", color: colors.foreground },
    chipTextActive: { color: colors.primaryForeground },
    modalInput: {
      borderWidth: 1, borderColor: colors.border, borderRadius: 10,
      paddingHorizontal: 12, paddingVertical: 10,
      fontSize: 14, fontFamily: "Inter_400Regular", color: colors.foreground,
    },
    modalActionsRow: { flexDirection: "row", gap: 10, marginTop: 4 },
    modalCancelBtn: { flex: 1, alignItems: "center", paddingVertical: 12, borderRadius: 10, borderWidth: 1, borderColor: colors.border },
    modalCancelBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: colors.foreground },
    modalSubmitBtn: { flex: 1, alignItems: "center", paddingVertical: 12, borderRadius: 10, backgroundColor: colors.primary },
    modalSubmitBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: colors.primaryForeground },
    submitBtnDisabled: { opacity: 0.6 },
    dayRow: {
      backgroundColor: colors.card, borderRadius: 12, borderWidth: 1, borderColor: colors.border,
      padding: 14, marginBottom: 10, gap: 10,
    },
    dayHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
    dayLabel: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: colors.foreground },
    timeInputRow: { flexDirection: "row", alignItems: "center", gap: 8 },
    timeInput: {
      flex: 1, borderWidth: 1, borderColor: colors.border, borderRadius: 8,
      paddingHorizontal: 10, paddingVertical: 8,
      fontSize: 13, fontFamily: "Inter_400Regular", color: colors.foreground, textAlign: "center",
    },
    timeDash: { fontSize: 14, color: colors.mutedForeground },
    saveBtn: { backgroundColor: colors.primary, borderRadius: 14, paddingVertical: 15, alignItems: "center", marginTop: 4 },
    saveBtnText: { color: colors.primaryForeground, fontSize: 15, fontFamily: "Inter_600SemiBold" },
    authTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: colors.foreground },
    authBtn: { backgroundColor: colors.primary, borderRadius: 10, paddingHorizontal: 32, paddingVertical: 12 },
    authBtnText: { color: colors.primaryForeground, fontSize: 15, fontFamily: "Inter_600SemiBold" },
    headerRow: { flexDirection: "row", alignItems: "center", gap: 10 },
    headerBackBtn: {
      width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center",
      backgroundColor: colors.muted,
    },
    fieldLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: colors.foreground, marginTop: 10, marginBottom: 2 },
    fieldHint: { fontSize: 11, fontFamily: "Inter_400Regular", color: colors.mutedForeground, marginBottom: 6 },
    modalHeaderRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
    modalCloseBtn: {
      width: 30, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center",
      backgroundColor: colors.muted,
    },
    durationChipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 8 },
    durationChip: {
      paddingHorizontal: 12, paddingVertical: 7, borderRadius: 16,
      borderWidth: 1, borderColor: colors.border,
    },
    addRangeBtn: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 2 },
    addRangeBtnText: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: colors.primary },
  });
}
