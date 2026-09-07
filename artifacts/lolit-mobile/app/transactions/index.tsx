import { useAuth } from "@clerk/clerk-expo";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQueryClient } from "@tanstack/react-query";

import { useColors } from "@/hooks/useColors";
import {
  useGetTransactions,
  getGetTransactionsQueryKey,
  useGetSellerPayoutSummary,
  getGetSellerPayoutSummaryQueryKey,
  useConfirmDelivery,
  useDisputeTransaction,
} from "@workspace/api-client-react";

const STATUS_LABELS: Record<string, string> = {
  PENDING: "Függőben",
  PAYMENT_PENDING: "Fizetés folyamatban",
  PAID_PENDING_CONFIRMATION: "Visszaigazolásra vár",
  AWAITING_SHIPMENT: "Szállításra vár",
  SHIPPED: "Szállítás alatt",
  DELIVERED: "Kézbesítve",
  CONFIRMED: "Visszaigazolva",
  COMPLETED: "Befejezve",
  DISPUTED: "Vita folyamatban",
  REFUNDED: "Visszatérítve",
  CANCELLED: "Törölve",
};

const STATUS_COLORS: Record<string, string> = {
  PAID_PENDING_CONFIRMATION: "#F59E0B",
  CONFIRMED: "#10B981",
  COMPLETED: "#10B981",
  DISPUTED: "#EF4444",
  CANCELLED: "#6B7280",
  REFUNDED: "#6B7280",
};

function formatPrice(n: number) {
  return n.toLocaleString("hu-HU") + " Ft";
}

type TxItem = {
  id: string;
  status: string;
  totalAmount: number;
  listingPrice: number;
  ilolitFee: number;
  createdAt: string;
  paidAt?: string | null;
  listing?: { title?: string } | null;
  buyer?: { username?: string } | null;
  seller?: { username?: string } | null;
};

export default function TransactionsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const { isSignedIn } = useAuth();
  const [role, setRole] = useState<"buyer" | "seller">("buyer");
  const [refreshing, setRefreshing] = useState(false);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [disputingId, setDisputingId] = useState<string | null>(null);

  const txParams = { role, limit: 50 };
  const { data, isLoading, refetch } = useGetTransactions(txParams, {
    query: { enabled: isSignedIn === true, queryKey: getGetTransactionsQueryKey(txParams) },
  });

  const { data: payoutData } = useGetSellerPayoutSummary({
    query: {
      enabled: isSignedIn === true && role === "seller",
      queryKey: getGetSellerPayoutSummaryQueryKey(),
    },
  });

  const confirm = useConfirmDelivery();
  const dispute = useDisputeTransaction();

  const items = (data as unknown as { items?: TxItem[] } | undefined)?.items ?? [];
  const payout = payoutData as unknown as {
    pendingEscrow?: number;
    confirmedPayout?: number;
    totalEarnings?: number;
  } | undefined;

  const onRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const handleConfirm = (tx: TxItem) => {
    Alert.alert(
      "Csomag megérkezett?",
      `Megerősíted, hogy a(z) "${tx.listing?.title ?? "termék"}" megérkezett és rendben volt? Az eladó megkapja a kifizetést.`,
      [
        { text: "Mégse", style: "cancel" },
        {
          text: "Igen, megérkezett",
          onPress: async () => {
            setConfirmingId(tx.id);
            try {
              await confirm.mutateAsync({ id: tx.id });
              await qc.invalidateQueries({ queryKey: getGetTransactionsQueryKey(txParams) });
              await qc.invalidateQueries({ queryKey: getGetSellerPayoutSummaryQueryKey() });
            } catch {
              Alert.alert("Hiba", "Visszaigazolás sikertelen. Kérjük próbáld újra.");
            } finally {
              setConfirmingId(null);
            }
          },
        },
      ],
    );
  };

  const handleDispute = (tx: TxItem) => {
    Alert.alert(
      "Probléma jelzése",
      `Problémát szeretnél jelezni a(z) "${tx.listing?.title ?? "termék"}" kapcsán? Az Ilolit csapata felveszi veled a kapcsolatot.`,
      [
        { text: "Mégse", style: "cancel" },
        {
          text: "Igen, problémám van",
          style: "destructive",
          onPress: async () => {
            setDisputingId(tx.id);
            try {
              await dispute.mutateAsync({ id: tx.id, data: { reason: "Nem kaptam meg / Hibás termék" } });
              await qc.invalidateQueries({ queryKey: getGetTransactionsQueryKey(txParams) });
            } catch {
              Alert.alert("Hiba", "Jelzés sikertelen. Kérjük próbáld újra.");
            } finally {
              setDisputingId(null);
            }
          },
        },
      ],
    );
  };

  const s = styles(colors, insets);

  if (!isSignedIn) {
    return (
      <View style={[s.container, s.centered]}>
        <Ionicons name="receipt-outline" size={48} color={colors.mutedForeground} />
        <Text style={s.emptyText}>Bejelentkezés szükséges</Text>
      </View>
    );
  }

  return (
    <View style={s.container}>
      <View style={s.header}>
        <Pressable onPress={() => router.back()} style={s.backBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.foreground} />
        </Pressable>
        <Text style={s.title}>Tranzakcióim</Text>
        <View style={{ width: 38 }} />
      </View>

      <View style={s.tabs}>
        <Pressable
          style={[s.tab, role === "buyer" && s.tabActive]}
          onPress={() => setRole("buyer")}
        >
          <Text style={[s.tabText, role === "buyer" && s.tabTextActive]}>Vásárlások</Text>
        </Pressable>
        <Pressable
          style={[s.tab, role === "seller" && s.tabActive]}
          onPress={() => setRole("seller")}
        >
          <Text style={[s.tabText, role === "seller" && s.tabTextActive]}>Eladások</Text>
        </Pressable>
      </View>

      {role === "seller" && payout && (
        <View style={s.payoutRow}>
          <View style={s.payoutCard}>
            <Text style={s.payoutLabel}>Letétben</Text>
            <Text style={[s.payoutValue, { color: "#F59E0B" }]}>{formatPrice(payout.pendingEscrow ?? 0)}</Text>
          </View>
          <View style={s.payoutCard}>
            <Text style={s.payoutLabel}>Folyamatban</Text>
            <Text style={[s.payoutValue, { color: "#10B981" }]}>{formatPrice(payout.confirmedPayout ?? 0)}</Text>
          </View>
          <View style={s.payoutCard}>
            <Text style={s.payoutLabel}>Összes</Text>
            <Text style={[s.payoutValue, { color: colors.primary }]}>{formatPrice(payout.totalEarnings ?? 0)}</Text>
          </View>
        </View>
      )}

      {isLoading ? (
        <View style={s.centered}>
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={s.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
          showsVerticalScrollIndicator={false}
        >
          {items.length === 0 ? (
            <View style={s.emptyState}>
              <Ionicons name="receipt-outline" size={40} color={colors.mutedForeground} />
              <Text style={s.emptyText}>Nincs megjeleníthető tranzakció</Text>
            </View>
          ) : (
            items.map((tx) => {
              const statusColor = STATUS_COLORS[tx.status] ?? colors.mutedForeground;
              const isConfirmable = role === "buyer" && tx.status === "PAID_PENDING_CONFIRMATION";
              const paidDate = tx.paidAt ? new Date(tx.paidAt) : null;
              const autoRelease = paidDate
                ? new Date(paidDate.getTime() + 14 * 24 * 60 * 60 * 1000)
                : null;

              return (
                <View key={tx.id} style={s.txCard}>
                  <View style={s.txTop}>
                    <View style={s.txInfo}>
                      <Text style={s.txTitle} numberOfLines={1}>
                        {tx.listing?.title ?? "Ismeretlen termék"}
                      </Text>
                      <Text style={s.txMeta}>
                        {new Date(tx.createdAt).toLocaleDateString("hu-HU")}
                        {role === "buyer" && tx.seller?.username ? ` · @${tx.seller.username}` : ""}
                        {role === "seller" && tx.buyer?.username ? ` · @${tx.buyer.username}` : ""}
                      </Text>
                    </View>
                    <View style={s.txRight}>
                      <Text style={s.txAmount}>{formatPrice(tx.totalAmount)}</Text>
                      <View style={[s.statusBadge, { backgroundColor: statusColor + "20" }]}>
                        <Text style={[s.statusText, { color: statusColor }]}>
                          {STATUS_LABELS[tx.status] ?? tx.status}
                        </Text>
                      </View>
                    </View>
                  </View>

                  {isConfirmable && autoRelease && (
                    <Text style={s.autoRelease}>
                      ⏱ Auto-felszabadítás: {autoRelease.toLocaleDateString("hu-HU")}
                    </Text>
                  )}

                  {tx.status === "COMPLETED" && (
                    <View style={s.confirmedBanner}>
                      <Ionicons name="checkmark-circle" size={14} color="#10B981" />
                      <Text style={s.confirmedText}>
                        {role === "buyer" ? "Visszaigazoltad a kézbesítést" : "Kifizetés elindult"}
                      </Text>
                    </View>
                  )}

                  {tx.status === "DISPUTED" && (
                    <View style={[s.confirmedBanner, { backgroundColor: "#FEF3C7" }]}>
                      <Ionicons name="warning-outline" size={14} color="#D97706" />
                      <Text style={[s.confirmedText, { color: "#D97706" }]}>
                        Vita folyamatban – Ilolit vizsgálja
                      </Text>
                    </View>
                  )}

                  {isConfirmable && (
                    <View style={s.actions}>
                      <Pressable
                        style={[s.actionBtn, s.confirmBtn, (confirmingId === tx.id || disputingId === tx.id) && s.actionDisabled]}
                        onPress={() => handleConfirm(tx)}
                        disabled={confirmingId === tx.id || disputingId === tx.id}
                      >
                        {confirmingId === tx.id ? (
                          <ActivityIndicator size="small" color="#fff" />
                        ) : (
                          <>
                            <Ionicons name="checkmark-circle-outline" size={16} color="#fff" />
                            <Text style={s.confirmBtnText}>Megérkezett</Text>
                          </>
                        )}
                      </Pressable>
                      <Pressable
                        style={[s.actionBtn, s.disputeBtn, (confirmingId === tx.id || disputingId === tx.id) && s.actionDisabled]}
                        onPress={() => handleDispute(tx)}
                        disabled={confirmingId === tx.id || disputingId === tx.id}
                      >
                        {disputingId === tx.id ? (
                          <ActivityIndicator size="small" color="#DC2626" />
                        ) : (
                          <>
                            <Ionicons name="warning-outline" size={16} color="#DC2626" />
                            <Text style={s.disputeBtnText}>Probléma</Text>
                          </>
                        )}
                      </Pressable>
                    </View>
                  )}
                </View>
              );
            })
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = (colors: ReturnType<typeof useColors>, insets: ReturnType<typeof useSafeAreaInsets>) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background, paddingTop: insets.top },
    centered: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
    header: {
      flexDirection: "row", alignItems: "center", justifyContent: "space-between",
      paddingHorizontal: 16, paddingVertical: 12,
      borderBottomWidth: 1, borderBottomColor: colors.border,
    },
    backBtn: { padding: 8, borderRadius: 20 },
    title: { fontSize: 18, fontWeight: "700", color: colors.foreground },
    tabs: {
      flexDirection: "row", borderBottomWidth: 1, borderBottomColor: colors.border,
    },
    tab: { flex: 1, paddingVertical: 12, alignItems: "center" },
    tabActive: { borderBottomWidth: 2, borderBottomColor: colors.primary },
    tabText: { fontSize: 14, color: colors.mutedForeground, fontWeight: "500" },
    tabTextActive: { color: colors.primary, fontWeight: "600" },
    payoutRow: {
      flexDirection: "row", gap: 8, padding: 12,
      borderBottomWidth: 1, borderBottomColor: colors.border,
    },
    payoutCard: {
      flex: 1, backgroundColor: colors.card, borderRadius: 10, padding: 10, alignItems: "center",
      borderWidth: 1, borderColor: colors.border,
    },
    payoutLabel: { fontSize: 11, color: colors.mutedForeground, marginBottom: 2 },
    payoutValue: { fontSize: 13, fontWeight: "700" },
    list: { padding: 12, gap: 10, paddingBottom: insets.bottom + 24 },
    emptyState: { alignItems: "center", gap: 8, paddingVertical: 60 },
    emptyText: { fontSize: 14, color: colors.mutedForeground },
    txCard: {
      backgroundColor: colors.card, borderRadius: 12, padding: 12,
      borderWidth: 1, borderColor: colors.border, gap: 8,
    },
    txTop: { flexDirection: "row", gap: 12 },
    txInfo: { flex: 1, gap: 2 },
    txTitle: { fontSize: 14, fontWeight: "600", color: colors.foreground },
    txMeta: { fontSize: 12, color: colors.mutedForeground },
    txRight: { alignItems: "flex-end", gap: 4 },
    txAmount: { fontSize: 14, fontWeight: "700", color: colors.foreground },
    statusBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
    statusText: { fontSize: 10, fontWeight: "600" },
    autoRelease: { fontSize: 11, color: colors.mutedForeground, paddingHorizontal: 2 },
    confirmedBanner: {
      flexDirection: "row", alignItems: "center", gap: 6,
      backgroundColor: "#D1FAE5", borderRadius: 8, padding: 8,
    },
    confirmedText: { fontSize: 12, color: "#065F46", fontWeight: "500" },
    actions: { flexDirection: "row", gap: 8 },
    actionBtn: {
      flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center",
      gap: 6, paddingVertical: 9, borderRadius: 10,
    },
    actionDisabled: { opacity: 0.5 },
    confirmBtn: { backgroundColor: "#10B981" },
    confirmBtnText: { color: "#fff", fontSize: 13, fontWeight: "600" },
    disputeBtn: { backgroundColor: "#FEE2E2", borderWidth: 1, borderColor: "#FECACA" },
    disputeBtnText: { color: "#DC2626", fontSize: 13, fontWeight: "600" },
  });
