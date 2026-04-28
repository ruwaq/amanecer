import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

import type { AiConversation } from "@amanecer/shared-types";

import { mmkvStorage } from "../../../shared/services/storage";
import * as coachService from "../services/coachService";

type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: Date;
};

type Conversation = {
  id: string;
  topic: AiConversation["topic"];
  summary: string | null;
  createdAt: Date;
  updatedAt: Date;
};

type CoachState = {
  conversations: Conversation[];
  currentConversationId: string | null;
  messages: Message[];
  isLoading: boolean;
  isSending: boolean;
  error: string | null;

  init: (userId: string) => Promise<void>;
  loadConversation: (conversationId: string) => Promise<void>;
  startNewConversation: (userId: string) => Promise<void>;
  sendMessage: (userId: string, content: string) => Promise<void>;
};

type PersistedState = {
  currentConversationId: string | null;
};

const WELCOME_CONTENT =
  "Hola! Soy tu coach de bienestar. Puedo ayudarte con tu sueno, habitos de gratitud, o simplemente escucharte. Que tienes en mente?";

export const useCoachStore = create<CoachState>()(
  persist(
    (set, get) => ({
      conversations: [],
      currentConversationId: null,
      messages: [],
      isLoading: false,
      isSending: false,
      error: null,

      init: async (userId: string) => {
        set({ isLoading: true, error: null });
        try {
          const conversations = await coachService.getConversations(userId);
          const mapped = conversations.map(mapConversation);

          if (mapped.length === 0) {
            // Create first conversation automatically
            const convId = await coachService.createConversation(userId, "general");
            await coachService.addMessage(
              convId,
              "assistant",
              WELCOME_CONTENT,
            );
            const freshConversations = await coachService.getConversations(userId);
            const freshMessages = await coachService.getMessages(convId);
            set({
              conversations: freshConversations.map(mapConversation),
              currentConversationId: convId,
              messages: freshMessages.map(mapMessage),
              isLoading: false,
            });
            return;
          }

          // Load the most recent (or persisted) conversation
          const { currentConversationId } = get();
          const targetId =
            currentConversationId &&
            mapped.some((c) => c.id === currentConversationId)
              ? currentConversationId
              : mapped[0]?.id;

          if (!targetId) {
            set({ conversations: mapped, isLoading: false });
            return;
          }

          const messages = await coachService.getMessages(targetId);

          set({
            conversations: mapped,
            currentConversationId: targetId,
            messages: messages.map(mapMessage),
            isLoading: false,
          });
        } catch (err) {
          set({
            isLoading: false,
            error:
              err instanceof Error
                ? err.message
                : "Error al cargar conversaciones",
          });
        }
      },

      loadConversation: async (conversationId: string) => {
        set({ isLoading: true, error: null });
        try {
          const messages = await coachService.getMessages(conversationId);
          set({
            currentConversationId: conversationId,
            messages: messages.map(mapMessage),
            isLoading: false,
          });
        } catch (err) {
          set({
            isLoading: false,
            error:
              err instanceof Error
                ? err.message
                : "Error al cargar mensajes",
          });
        }
      },

      startNewConversation: async (userId: string) => {
        try {
          const convId = await coachService.createConversation(userId, "general");
          await coachService.addMessage(convId, "assistant", WELCOME_CONTENT);
          const conversations = await coachService.getConversations(userId);
          const messages = await coachService.getMessages(convId);
          set({
            conversations: conversations.map(mapConversation),
            currentConversationId: convId,
            messages: messages.map(mapMessage),
          });
        } catch (err) {
          set({
            error:
              err instanceof Error
                ? err.message
                : "Error al crear conversacion",
          });
        }
      },

      sendMessage: async (userId: string, content: string) => {
        const { currentConversationId } = get();
        if (!currentConversationId) {
          // Auto-create conversation
          const convId = await coachService.createConversation(userId, "general");
          await coachService.addMessage(convId, "assistant", WELCOME_CONTENT);
          set({ currentConversationId: convId });
          await get().sendMessage(userId, content);
          return;
        }

        set({ isSending: true, error: null });
        try {
          // Save user message
          await coachService.addMessage(currentConversationId, "user", content);

          // Get local coach response
          const response = coachService.localCoachResponse(content);

          // Save assistant message
          await coachService.addMessage(
            currentConversationId,
            "assistant",
            response,
          );

          // Reload messages from DB
          const messages = await coachService.getMessages(currentConversationId);
          const conversations = await coachService.getConversations(userId);

          set({
            messages: messages.map(mapMessage),
            conversations: conversations.map(mapConversation),
            isSending: false,
          });
        } catch (err) {
          set({
            isSending: false,
            error:
              err instanceof Error
                ? err.message
                : "Error al enviar mensaje",
          });
        }
      },
    }),
    {
      name: "coach-store",
      storage: createJSONStorage(() => mmkvStorage),
      partialize: (state): PersistedState => ({
        currentConversationId: state.currentConversationId,
      }),
    },
  ),
);

// ── Mappers ─────────────────────────────────────────

function mapConversation(row: {
  id: string;
  userId: string;
  topic: string;
  summary: string | null;
  createdAt: Date;
  updatedAt: Date;
}): Conversation {
  return {
    id: row.id,
    topic: row.topic as Conversation["topic"],
    summary: row.summary,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function mapMessage(row: {
  id: string;
  conversationId: string;
  role: string;
  content: string;
  createdAt: Date;
}): Message {
  return {
    id: row.id,
    role: row.role as Message["role"],
    content: row.content,
    createdAt: row.createdAt,
  };
}
