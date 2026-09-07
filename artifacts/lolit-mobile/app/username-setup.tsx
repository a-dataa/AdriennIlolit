import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useQueryClient } from "@tanstack/react-query";
import { useGetUsernameSuggestions, useSetUsername, getGetMeQueryKey } from "@workspace/api-client-react";

const PURPLE = "#7C5BF0";

function debounce<T extends (...args: any[]) => void>(fn: T, ms: number): T {
  let timer: ReturnType<typeof setTimeout>;
  return ((...args: any[]) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  }) as T;
}

export default function UsernameSetupScreen() {
  const { data: suggestionsData, isLoading: loadingSuggestions, refetch } =
    useGetUsernameSuggestions();

  const setUsernameMutation = useSetUsername();
  const queryClient = useQueryClient();

  const [selected, setSelected] = useState<string | null>(null);
  const [custom, setCustom] = useState("");
  const [customStatus, setCustomStatus] = useState<"idle" | "checking" | "available" | "taken" | "invalid">("idle");

  const activeUsername = custom.trim() !== "" ? custom.trim() : selected;

  const checkAvailability = useCallback(
    debounce(async (val: string) => {
      if (!val) { setCustomStatus("idle"); return; }
      if (!/^[a-zA-Z0-9_]{3,30}$/.test(val)) { setCustomStatus("invalid"); return; }
      setCustomStatus("checking");
      try {
        const baseUrl = process.env.EXPO_PUBLIC_DOMAIN
          ? `https://${process.env.EXPO_PUBLIC_DOMAIN}`
          : "";
        const res = await fetch(`${baseUrl}/api/users/${encodeURIComponent(val)}`);
        setCustomStatus(res.status === 404 ? "available" : "taken");
      } catch {
        setCustomStatus("idle");
      }
    }, 400),
    [],
  );

  useEffect(() => {
    if (custom.trim()) {
      setCustomStatus("checking");
      checkAvailability(custom.trim());
    } else {
      setCustomStatus("idle");
    }
  }, [custom]);

  const canSave = custom.trim() ? customStatus === "available" : !!selected;

  async function handleSave() {
    const username = activeUsername;
    if (!username) return;
    try {
      await setUsernameMutation.mutateAsync({ data: { username } });
      await queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
      router.replace("/(tabs)");
    } catch (err: any) {
      Alert.alert(
        "Hiba",
        err?.response?.data?.error ?? "Nem sikerült a mentés. Próbáld újra!",
      );
    }
  }

  return (
    <ScrollView
      style={s.container}
      contentContainerStyle={s.inner}
      keyboardShouldPersistTaps="handled"
    >
      <View style={s.iconWrap}>
        <Ionicons name="sparkles" size={36} color={PURPLE} />
      </View>

      <Text style={s.title}>Válassz felhasználónevet!</Text>
      <Text style={s.subtitle}>
        Ez lesz a nyilvános azonosítód a Loloit piactéren.{"\n"}
        Valódi neved nem jelenik meg másoknak.
      </Text>

      <View style={s.section}>
        <View style={s.sectionHeader}>
          <Text style={s.sectionTitle}>Javasolt nevek</Text>
          <TouchableOpacity onPress={() => refetch()} style={s.refreshBtn} disabled={loadingSuggestions}>
            <Ionicons name="refresh" size={16} color={PURPLE} style={loadingSuggestions ? { opacity: 0.4 } : {}} />
            <Text style={s.refreshText}>Új javaslatok</Text>
          </TouchableOpacity>
        </View>

        {loadingSuggestions
          ? Array.from({ length: 5 }).map((_, i) => (
              <View key={i} style={s.skeletonRow} />
            ))
          : (suggestionsData?.suggestions ?? []).map((name) => {
              const isSelected = selected === name && custom === "";
              return (
                <TouchableOpacity
                  key={name}
                  style={[s.suggestionRow, isSelected && s.suggestionRowSelected]}
                  onPress={() => { setSelected(name); setCustom(""); }}
                >
                  <Text style={[s.suggestionText, isSelected && s.suggestionTextSelected]}>
                    @{name}
                  </Text>
                  {isSelected && <Ionicons name="checkmark-circle" size={18} color={PURPLE} />}
                </TouchableOpacity>
              );
            })}
      </View>

      <View style={s.section}>
        <Text style={s.sectionTitle}>Vagy írj sajátot</Text>
        <View style={s.inputRow}>
          <Text style={s.atSign}>@</Text>
          <TextInput
            style={s.input}
            value={custom}
            onChangeText={(v) => { setCustom(v); setSelected(null); }}
            placeholder="sajat_nev_42"
            placeholderTextColor="#9CA3AF"
            autoCapitalize="none"
            autoCorrect={false}
            maxLength={30}
          />
        </View>
        {custom.trim() !== "" && (
          <Text style={[s.statusText, {
            color:
              customStatus === "available" ? "#10B981" :
              customStatus === "taken" ? "#EF4444" :
              customStatus === "invalid" ? "#F59E0B" :
              "#9CA3AF",
          }]}>
            {customStatus === "checking" && "Ellenőrzés..."}
            {customStatus === "available" && "✓ Szabad!"}
            {customStatus === "taken" && "✗ Ez a név már foglalt"}
            {customStatus === "invalid" && "3-30 karakter, csak betű, szám és _"}
          </Text>
        )}
        <Text style={s.hint}>3-30 karakter, csak betűk, számok és _ (aláhúzás)</Text>
      </View>

      <TouchableOpacity
        style={[s.saveBtn, (!canSave || setUsernameMutation.isPending) && s.saveBtnDisabled]}
        onPress={handleSave}
        disabled={!canSave || setUsernameMutation.isPending}
      >
        {setUsernameMutation.isPending ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={s.saveBtnText}>Tovább a Loloitra →</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FAFAFA" },
  inner: { padding: 24, paddingTop: 60, paddingBottom: 48 },
  iconWrap: {
    width: 64, height: 64, borderRadius: 18,
    backgroundColor: "#EDE9FE",
    alignItems: "center", justifyContent: "center",
    alignSelf: "center", marginBottom: 16,
  },
  title: { fontSize: 24, fontWeight: "700", color: "#1F2937", textAlign: "center", marginBottom: 8 },
  subtitle: { fontSize: 14, color: "#6B7280", textAlign: "center", lineHeight: 20, marginBottom: 32 },
  section: { marginBottom: 24 },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  sectionTitle: { fontSize: 14, fontWeight: "600", color: "#1F2937" },
  refreshBtn: { flexDirection: "row", alignItems: "center", gap: 4 },
  refreshText: { fontSize: 12, color: PURPLE },
  skeletonRow: { height: 44, borderRadius: 10, backgroundColor: "#E5E7EB", marginBottom: 8 },
  suggestionRow: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 14, paddingVertical: 12,
    borderRadius: 10, borderWidth: 1, borderColor: "#E5E7EB",
    backgroundColor: "#fff", marginBottom: 8,
  },
  suggestionRowSelected: { borderColor: PURPLE, backgroundColor: "#EDE9FE" },
  suggestionText: { fontSize: 14, fontFamily: "monospace", color: "#374151" },
  suggestionTextSelected: { color: PURPLE, fontWeight: "600" },
  inputRow: { flexDirection: "row", alignItems: "center", borderWidth: 1, borderColor: "#E5E7EB", borderRadius: 10, backgroundColor: "#fff", paddingHorizontal: 12 },
  atSign: { fontSize: 16, color: "#9CA3AF", marginRight: 4 },
  input: { flex: 1, height: 44, fontSize: 14, color: "#1F2937", fontFamily: "monospace" },
  statusText: { fontSize: 12, marginTop: 6 },
  hint: { fontSize: 11, color: "#9CA3AF", marginTop: 4 },
  saveBtn: {
    backgroundColor: PURPLE, borderRadius: 12,
    paddingVertical: 14, alignItems: "center",
    marginTop: 8,
  },
  saveBtnDisabled: { opacity: 0.4 },
  saveBtnText: { color: "#fff", fontSize: 16, fontWeight: "600" },
});
