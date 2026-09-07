import { useAuth } from "@clerk/clerk-expo";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { Image } from "expo-image";
import { router } from "expo-router";
import React, { useState } from "react";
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
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";

import { useColors } from "@/hooks/useColors";
import {
  useGetCategories,
  useCreateListing,
  useGetUploadUrl,
  ListingInputCondition,
  ListingInputListingType,
} from "@workspace/api-client-react";

const CONDITIONS: { value: ListingInputCondition; label: string }[] = [
  { value: "NEW_WITH_TAG", label: "Mintha új lenne" },
  { value: "NEW_WITHOUT_TAG", label: "Újszerű" },
  { value: "VERY_GOOD", label: "Jó állapotú" },
  { value: "GOOD", label: "Használt" },
  { value: "ACCEPTABLE", label: "Használható" },
];

export default function SellScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { isSignedIn } = useAuth();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [condition, setCondition] = useState<ListingInputCondition>("GOOD");
  const [categoryId, setCategoryId] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);

  const { data: categories } = useGetCategories();
  const { mutateAsync: createListing, isPending } = useCreateListing();
  const { mutateAsync: getUploadUrl } = useGetUploadUrl();

  const s = styles(colors, insets);

  if (!isSignedIn) {
    return (
      <View style={[s.container, s.centered]}>
        <Ionicons name="person-outline" size={48} color={colors.mutedForeground} />
        <Text style={s.authTitle}>Jelentkezz be a hirdetéshez</Text>
        <Pressable style={s.authBtn} onPress={() => router.push("/sign-in")}>
          <Text style={s.authBtnText}>Bejelentkezés</Text>
        </Pressable>
      </View>
    );
  }

  const pickImages = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      quality: 0.8,
      selectionLimit: 6,
    });
    if (!result.canceled) {
      setImages((prev) => [...prev, ...result.assets.map((a) => a.uri)].slice(0, 6));
    }
  };

  const removeImage = (uri: string) => setImages((prev) => prev.filter((i) => i !== uri));

  const handleSubmit = async () => {
    if (!title.trim()) { Alert.alert("Hiányzó adat", "Adj meg egy címet!"); return; }
    if (!price || isNaN(Number(price))) { Alert.alert("Hiányzó adat", "Adj meg egy érvényes árat!"); return; }
    if (!categoryId) { Alert.alert("Hiányzó adat", "Válassz kategóriát!"); return; }

    try {
      setUploading(true);
      const uploadedUrls: string[] = [];

      for (const uri of images) {
        try {
          const ext = uri.split(".").pop()?.toLowerCase() ?? "jpg";
          const mime = ext === "png" ? "image/png" : "image/jpeg";
          const presign = await getUploadUrl({ data: { filename: `listing-${Date.now()}.${ext}`, contentType: mime } });
          const p = presign as unknown as { uploadUrl: string; url: string };
          await fetch(p.uploadUrl, {
            method: "PUT",
            headers: { "Content-Type": mime },
            body: await (await fetch(uri)).blob(),
          });
          uploadedUrls.push(p.url);
        } catch (err) {
          console.error("Image upload failed", err);
          Alert.alert("Hiba", "Nem sikerült feltölteni az egyik képet. Próbáld újra.");
          return;
        }
      }

      await createListing({
        data: {
          title: title.trim(),
          description: description.trim() || "Nincs leírás megadva.",
          price: Math.round(Number(price)),
          condition,
          categoryId,
          images: uploadedUrls,
          listingType: "DIRECT" as ListingInputListingType,
        },
      });

      Alert.alert("Siker!", "Hirdetésed feladva.", [
        { text: "OK", onPress: () => { setTitle(""); setDescription(""); setPrice(""); setImages([]); setCategoryId(""); router.replace("/(tabs)/profile"); } },
      ]);
    } catch {
      Alert.alert("Hiba", "Nem sikerült feladni a hirdetést. Próbáld újra.");
    } finally {
      setUploading(false);
    }
  };

  const cats = (categories as unknown as { id: string; name: string; icon: string }[] | undefined) ?? [];

  return (
    <KeyboardAwareScrollView
      style={s.container}
      contentContainerStyle={s.scroll}
      keyboardShouldPersistTaps="handled"
      bottomOffset={20}
    >
      <Text style={s.screenTitle}>Hirdetés feladása</Text>

      <View style={s.imageSection}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.imageRow}>
          <Pressable style={s.addImageBtn} onPress={pickImages}>
            <Ionicons name="camera-outline" size={28} color={colors.primary} />
            <Text style={s.addImageText}>Fotó hozzáadás</Text>
          </Pressable>
          {images.map((uri) => (
            <View key={uri} style={s.imageThumbWrapper}>
              <Image source={{ uri }} style={s.imageThumb} contentFit="cover" />
              <Pressable style={s.removeImgBtn} onPress={() => removeImage(uri)}>
                <Ionicons name="close" size={14} color="#fff" />
              </Pressable>
            </View>
          ))}
        </ScrollView>
      </View>

      <View style={s.section}>
        <Text style={s.label}>Cím *</Text>
        <TextInput
          style={s.input}
          value={title}
          onChangeText={setTitle}
          placeholder="Mi adod el?"
          placeholderTextColor={colors.mutedForeground}
          maxLength={100}
        />

        <Text style={s.label}>Leírás</Text>
        <TextInput
          style={[s.input, s.textArea]}
          value={description}
          onChangeText={setDescription}
          placeholder="Részletes leírás a termékről..."
          placeholderTextColor={colors.mutedForeground}
          multiline
          numberOfLines={4}
          textAlignVertical="top"
          maxLength={2000}
        />

        <Text style={s.label}>Ár (Ft) *</Text>
        <TextInput
          style={s.input}
          value={price}
          onChangeText={setPrice}
          placeholder="pl. 5000"
          placeholderTextColor={colors.mutedForeground}
          keyboardType="numeric"
        />
      </View>

      <View style={s.section}>
        <Text style={s.label}>Állapot</Text>
        <View style={s.chipGroup}>
          {CONDITIONS.map((c) => (
            <Pressable
              key={c.value}
              style={[s.chip, condition === c.value && s.chipActive]}
              onPress={() => setCondition(c.value)}
            >
              <Text style={[s.chipText, condition === c.value && s.chipTextActive]}>
                {c.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      <View style={s.section}>
        <Text style={s.label}>Kategória *</Text>
        <View style={s.chipGroup}>
          {cats.map((cat) => (
            <Pressable
              key={cat.id}
              style={[s.chip, categoryId === cat.id && s.chipActive]}
              onPress={() => setCategoryId(cat.id)}
            >
              <Text style={s.catEmoji}>{cat.icon}</Text>
              <Text style={[s.chipText, categoryId === cat.id && s.chipTextActive]}>
                {cat.name}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      <Pressable
        style={[s.submitBtn, (isPending || uploading) && s.submitBtnDisabled]}
        onPress={handleSubmit}
        disabled={isPending || uploading}
      >
        {(isPending || uploading) ? (
          <ActivityIndicator color={colors.primaryForeground} />
        ) : (
          <Text style={s.submitBtnText}>Hirdetés feladása</Text>
        )}
      </Pressable>
    </KeyboardAwareScrollView>
  );
}

function styles(colors: ReturnType<typeof useColors>, insets: { top: number; bottom: number }) {
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    centered: { alignItems: "center", justifyContent: "center", gap: 16 },
    scroll: { paddingBottom: (Platform.OS === "web" ? 34 : insets.bottom) + 20 },
    screenTitle: {
      fontSize: 22,
      fontFamily: "Inter_700Bold",
      color: colors.foreground,
      paddingHorizontal: 16,
      paddingTop: topPad + 16,
      paddingBottom: 8,
    },
    imageSection: { paddingVertical: 8 },
    imageRow: { paddingHorizontal: 16, gap: 10, flexDirection: "row", alignItems: "center" },
    addImageBtn: {
      width: 90, height: 90, borderRadius: 12,
      borderWidth: 2, borderColor: colors.primary, borderStyle: "dashed",
      alignItems: "center", justifyContent: "center", gap: 4,
    },
    addImageText: { fontSize: 10, fontFamily: "Inter_500Medium", color: colors.primary },
    imageThumbWrapper: { position: "relative" },
    imageThumb: { width: 90, height: 90, borderRadius: 12 },
    removeImgBtn: {
      position: "absolute", top: -5, right: -5,
      width: 20, height: 20, borderRadius: 10,
      backgroundColor: colors.destructive, alignItems: "center", justifyContent: "center",
    },
    section: {
      marginHorizontal: 16,
      marginBottom: 16,
      backgroundColor: colors.card,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 16,
      gap: 4,
    },
    label: {
      fontSize: 13, fontFamily: "Inter_600SemiBold", color: colors.foreground, marginTop: 10, marginBottom: 6,
    },
    input: {
      borderWidth: 1, borderColor: colors.border, borderRadius: 10,
      paddingHorizontal: 14, paddingVertical: 11,
      fontSize: 15, fontFamily: "Inter_400Regular", color: colors.foreground,
      backgroundColor: colors.background,
    },
    textArea: { height: 90, paddingTop: 11 },
    chipGroup: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 4 },
    chip: {
      flexDirection: "row", alignItems: "center",
      paddingHorizontal: 12, paddingVertical: 7,
      borderRadius: 20, borderWidth: 1, borderColor: colors.border,
      backgroundColor: colors.background, gap: 4,
    },
    chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
    chipText: { fontSize: 12, fontFamily: "Inter_500Medium", color: colors.foreground },
    chipTextActive: { color: colors.primaryForeground },
    catEmoji: { fontSize: 14 },
    submitBtn: {
      marginHorizontal: 16, marginTop: 8,
      backgroundColor: colors.primary, borderRadius: 14,
      paddingVertical: 16, alignItems: "center",
    },
    submitBtnDisabled: { opacity: 0.6 },
    submitBtnText: { color: colors.primaryForeground, fontSize: 16, fontFamily: "Inter_600SemiBold" },
    authTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: colors.foreground },
    authBtn: {
      backgroundColor: colors.primary, borderRadius: 10,
      paddingHorizontal: 32, paddingVertical: 12,
    },
    authBtnText: { color: colors.primaryForeground, fontSize: 15, fontFamily: "Inter_600SemiBold" },
  });
}
