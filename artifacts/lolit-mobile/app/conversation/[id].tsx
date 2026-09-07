import { useAuth } from "@clerk/clerk-expo";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { TextInput } from "react-native";

import { useColors } from "@/hooks/useColors";
import {
  useGetConversation,
  useSendMessage,
  useMarkConversationRead,
  getGetConversationQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

interface Msg {
  id: string;
  content: string;
  senderId: string;
  createdAt: string;
}

export default function ConversationScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { isSignedIn } = useAuth();
  const [text, setText] = useState("");
  const qc = useQueryClient();

  const { data: conv, isLoading } = useGetConversation(id ?? "", {
    query: { enabled: !!id && isSignedIn === true, refetchInterval: 5000, queryKey: getGetConversationQueryKey(id ?? "") },
  });

  const { mutateAsync: sendMsg, isPending: sending } = useSendMessage();
  const { mutateAsync: markRead } = useMarkConversationRead();

  const c = conv as unknown as {
    id: string;
    listing?: { title: string; images?: string[] };
    messages?: Msg[];
    participants?: { id: string; displayName?: string }[];
    currentUserId?: string;
  } | undefined;

  const messages = [...(c?.messages ?? [])].reverse();
  const currentUserId = c?.currentUserId;

  useEffect(() => {
    if (id && isSignedIn) {
      markRead({ id }).catch(() => {});
    }
  }, [id, isSignedIn]);

  const handleSend = async () => {
    const msg = text.trim();
    if (!msg || !id) return;
    setText("");
    try {
      await sendMsg({ id, data: { content: msg } });
      qc.invalidateQueries({ queryKey: getGetConversationQueryKey(id) });
    } catch {}
  };

  const s = styles(colors, insets);

  if (isLoading) {
    return (
      <View style={[s.container, s.centered]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={s.container}
      behavior="padding"
      keyboardVerticalOffset={0}
    >
      <View style={[s.header, { paddingTop: Platform.OS === "web" ? 67 : insets.top + 8 }]}>
        <Pressable onPress={() => router.back()} style={s.backBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.foreground} />
        </Pressable>
        <Text style={s.headerTitle} numberOfLines={1}>
          {c?.listing?.title ?? "Üzenet"}
        </Text>
      </View>

      <FlatList
        data={messages}
        keyExtractor={(item) => item.id}
        inverted
        contentContainerStyle={s.msgList}
        showsVerticalScrollIndicator={false}
        keyboardDismissMode="interactive"
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => {
          const isMine = item.senderId === currentUserId;
          return (
            <View style={[s.msgRow, isMine ? s.msgRowMine : s.msgRowTheirs]}>
              <View style={[s.bubble, isMine ? s.bubbleMine : s.bubbleTheirs]}>
                <Text style={[s.bubbleText, isMine ? s.bubbleTextMine : s.bubbleTextTheirs]}>
                  {item.content}
                </Text>
                <Text style={s.msgTime}>
                  {new Date(item.createdAt).toLocaleTimeString("hu-HU", { hour: "2-digit", minute: "2-digit" })}
                </Text>
              </View>
            </View>
          );
        }}
        ListEmptyComponent={
          <View style={s.emptyState}>
            <Ionicons name="chatbubble-outline" size={40} color={colors.mutedForeground} />
            <Text style={s.emptyText}>Kezdj el üzenetet váltani</Text>
          </View>
        }
      />

      <View style={[s.inputRow, { paddingBottom: Platform.OS === "web" ? 34 : insets.bottom + 8 }]}>
        <TextInput
          style={s.msgInput}
          value={text}
          onChangeText={setText}
          placeholder="Üzenet..."
          placeholderTextColor={colors.mutedForeground}
          multiline
          maxLength={1000}
        />
        <Pressable style={[s.sendBtn, (!text.trim() || sending) && s.sendBtnDisabled]} onPress={handleSend} disabled={!text.trim() || sending}>
          {sending ? (
            <ActivityIndicator size="small" color={colors.primaryForeground} />
          ) : (
            <Ionicons name="send" size={18} color={colors.primaryForeground} />
          )}
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

function styles(colors: ReturnType<typeof useColors>, insets: { top: number; bottom: number }) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    centered: { flex: 1, alignItems: "center", justifyContent: "center" },
    header: {
      flexDirection: "row", alignItems: "center",
      paddingHorizontal: 12, paddingBottom: 10, gap: 8,
      borderBottomWidth: 1, borderBottomColor: colors.border,
      backgroundColor: colors.background,
    },
    backBtn: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
    headerTitle: { flex: 1, fontSize: 16, fontFamily: "Inter_600SemiBold", color: colors.foreground },
    msgList: { paddingHorizontal: 12, paddingVertical: 16 },
    msgRow: { marginBottom: 8 },
    msgRowMine: { alignItems: "flex-end" },
    msgRowTheirs: { alignItems: "flex-start" },
    bubble: {
      maxWidth: "75%", borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10,
    },
    bubbleMine: { backgroundColor: colors.primary, borderBottomRightRadius: 4 },
    bubbleTheirs: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderBottomLeftRadius: 4 },
    bubbleText: { fontSize: 15, fontFamily: "Inter_400Regular", lineHeight: 21 },
    bubbleTextMine: { color: colors.primaryForeground },
    bubbleTextTheirs: { color: colors.foreground },
    msgTime: { fontSize: 10, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.6)", marginTop: 4, alignSelf: "flex-end" },
    emptyState: { alignItems: "center", paddingVertical: 60, gap: 10 },
    emptyText: { fontSize: 14, fontFamily: "Inter_400Regular", color: colors.mutedForeground },
    inputRow: {
      flexDirection: "row", alignItems: "flex-end", gap: 8,
      paddingHorizontal: 12, paddingTop: 8,
      borderTopWidth: 1, borderTopColor: colors.border,
      backgroundColor: colors.background,
    },
    msgInput: {
      flex: 1, minHeight: 42, maxHeight: 120,
      borderWidth: 1, borderColor: colors.border, borderRadius: 21,
      paddingHorizontal: 16, paddingVertical: 10,
      fontSize: 15, fontFamily: "Inter_400Regular", color: colors.foreground,
      backgroundColor: colors.muted,
    },
    sendBtn: {
      width: 42, height: 42, borderRadius: 21,
      backgroundColor: colors.primary, alignItems: "center", justifyContent: "center",
    },
    sendBtnDisabled: { opacity: 0.5 },
  });
}
