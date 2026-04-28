import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { useScreenProtection } from "../../shared/hooks/useScreenProtection";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";

import { withOpacity } from "@amanecer/shared-utils";
import { useTranslation } from "react-i18next";

import { useCoachStore } from "../../features/ai-coach/stores/coachStore";
import { useTheme } from "../../shared/theme/ThemeProvider";

// Default user ID until auth is implemented
const DEFAULT_USER_ID = "local-user";

type ChatMessage = {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
};

export default function AiCoachScreen() {
  useScreenProtection();
  const theme = useTheme();
  const router = useRouter();
  const { t } = useTranslation("profile");
  const { t: tc } = useTranslation("common");
  const insets = useSafeAreaInsets();
  const listRef = useRef<FlatList<ChatMessage>>(null);
  const [input, setInput] = useState("");

  const messages = useCoachStore((s) => s.messages);
  const isLoading = useCoachStore((s) => s.isLoading);
  const isSending = useCoachStore((s) => s.isSending);
  const error = useCoachStore((s) => s.error);
  const init = useCoachStore((s) => s.init);
  const sendMessage = useCoachStore((s) => s.sendMessage);

  useEffect(() => {
    void init(DEFAULT_USER_ID);
  }, [init]);

  // Scroll to bottom when messages change
  useEffect(() => {
    if (messages.length === 0) return;
    const timer = setTimeout(() => {
      listRef.current?.scrollToEnd({ animated: true });
    }, 100);
    return () => clearTimeout(timer);
  }, [messages.length]);

  const handleSend = useCallback(() => {
    if (!input.trim() || isSending) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    const text = input.trim();
    setInput("");
    void sendMessage(DEFAULT_USER_ID, text);
  }, [input, isSending, sendMessage]);

  const renderMessage = useCallback(
    ({ item: msg }: { item: ChatMessage }) => {
      const isUser = msg.role === "user";
      return (
        <View
          style={[
            styles.messageBubble,
            isUser ? styles.userBubble : styles.assistantBubble,
            {
              backgroundColor: isUser
                ? theme.primary
                : theme.surfaceVariant,
            },
          ]}
        >
          <Text
            style={[
              styles.messageText,
              {
                color: isUser ? theme.primaryText : theme.text,
              },
            ]}
          >
            {msg.content}
          </Text>
        </View>
      );
    },
    [theme.primary, theme.surfaceVariant, theme.primaryText, theme.text],
  );

  const keyExtractor = useCallback((msg: ChatMessage) => msg.id, []);

  const listFooter = isSending ? (
    <View
      style={[
        styles.messageBubble,
        styles.assistantBubble,
        { backgroundColor: theme.surfaceVariant },
      ]}
    >
      <ActivityIndicator size="small" color={theme.textSecondary} />
    </View>
  ) : null;

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: theme.background }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 0}
    >
      {/* Header */}
      <View
        style={[
          styles.header,
          { borderBottomColor: theme.border, paddingTop: insets.top + 14 },
        ]}
      >
        <Pressable
          onPress={() => router.back()}
          style={styles.closeButton}
          accessibilityRole="button"
          accessibilityLabel={tc("close")}
        >
          <Ionicons name="close" size={24} color={theme.textSecondary} />
        </Pressable>
        <View style={styles.headerCenter}>
          <Ionicons name="sparkles" size={18} color={theme.primary} />
          <Text style={[styles.headerTitle, { color: theme.text }]}>
            {t("aiCoach")}
          </Text>
        </View>
        <View style={styles.headerSpacer} />
      </View>

      {/* Messages */}
      {isLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={theme.primary} />
          <Text style={[styles.loadingText, { color: theme.textSecondary }]}>
            {tc("loading")}
          </Text>
        </View>
      ) : error ? (
        <View style={styles.centered}>
          <Ionicons name="alert-circle-outline" size={40} color={theme.textTertiary} />
          <Text style={[styles.errorText, { color: theme.textSecondary }]}>
            {error}
          </Text>
        </View>
      ) : (
        <FlatList
          ref={listRef}
          data={messages as ChatMessage[]}
          renderItem={renderMessage}
          keyExtractor={keyExtractor}
          style={styles.messages}
          contentContainerStyle={styles.messagesContent}
          showsVerticalScrollIndicator={false}
          ListFooterComponent={listFooter}
          initialNumToRender={20}
          maxToRenderPerBatch={15}
          windowSize={10}
        />
      )}

      {/* Input */}
      <View
        style={[
          styles.inputContainer,
          {
            backgroundColor: theme.surface,
            borderTopColor: theme.border,
            paddingBottom: Math.max(insets.bottom, 12),
          },
        ]}
      >
        <TextInput
          style={[
            styles.input,
            {
              color: theme.text,
              backgroundColor: theme.surfaceVariant,
            },
          ]}
          placeholder="..."
          placeholderTextColor={theme.textTertiary}
          value={input}
          onChangeText={setInput}
          onSubmitEditing={handleSend}
          multiline
          maxLength={500}
          editable={!isLoading}
          accessibilityLabel={t("aiCoach")}
        />
        <Pressable
          onPress={handleSend}
          disabled={!input.trim() || isSending}
          accessibilityRole="button"
          accessibilityLabel={tc("done")}
          accessibilityState={{ disabled: !input.trim() || isSending }}
          style={[
            styles.sendButton,
            {
              backgroundColor:
                input.trim() && !isSending
                  ? theme.primary
                  : withOpacity(theme.primary, 0.3),
            },
          ]}
        >
          <Ionicons
            name="arrow-up"
            size={20}
            color={
              input.trim() && !isSending
                ? theme.primaryText
                : theme.textTertiary
            }
          />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  closeButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  headerCenter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: "600",
  },
  headerSpacer: {
    width: 44,
  },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    paddingHorizontal: 32,
  },
  loadingText: {
    fontSize: 14,
    marginTop: 8,
  },
  errorText: {
    fontSize: 14,
    textAlign: "center",
  },
  messages: {
    flex: 1,
  },
  messagesContent: {
    padding: 16,
    gap: 12,
  },
  messageBubble: {
    maxWidth: "80%",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
  },
  userBubble: {
    alignSelf: "flex-end",
    borderBottomRightRadius: 4,
  },
  assistantBubble: {
    alignSelf: "flex-start",
    borderBottomLeftRadius: 4,
  },
  messageText: {
    fontSize: 15,
    lineHeight: 21,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
    padding: 12,
    borderTopWidth: 1,
  },
  input: {
    flex: 1,
    minHeight: 40,
    maxHeight: 100,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 15,
    lineHeight: 20,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
});
