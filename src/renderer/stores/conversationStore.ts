import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Message, Conversation, AIModel } from '../shared/types';
import { v4 as uuidv4 } from 'uuid';

interface ConversationStore {
  conversations: Conversation[];
  currentConversation: Conversation | null;
  messages: Message[];
  isLoading: boolean;
  availableModels: AIModel[];
  selectedModel: string;
  createConversation: (title?: string, model?: string) => Conversation;
  setCurrentConversation: (conversation: Conversation | null) => void;
  sendMessage: (content: string, type?: Message['type']) => Promise<void>;
  addMessage: (message: Message) => void;
  updateMessage: (id: string, updates: Partial<Message>) => void;
  deleteConversation: (id: string) => void;
  clearCurrentConversation: () => void;
  setModels: (models: AIModel[]) => void;
  setSelectedModel: (model: string) => void;
  loadConversations: () => Promise<void>;
}

const mockModels: AIModel[] = [
  {
    id: 'gpt-4',
    name: 'GPT-4',
    provider: 'openai',
    contextWindow: 128000,
    supportsVision: true,
    supportsVoice: true,
    supportsTools: true,
    pricing: { input: 0.01, output: 0.03 },
  },
  {
    id: 'gpt-4-turbo',
    name: 'GPT-4 Turbo',
    provider: 'openai',
    contextWindow: 128000,
    supportsVision: true,
    supportsVoice: true,
    supportsTools: true,
    pricing: { input: 0.01, output: 0.03 },
  },
  {
    id: 'claude-3-opus',
    name: 'Claude 3 Opus',
    provider: 'anthropic',
    contextWindow: 200000,
    supportsVision: true,
    supportsVoice: false,
    supportsTools: true,
    pricing: { input: 0.015, output: 0.075 },
  },
  {
    id: 'claude-3-sonnet',
    name: 'Claude 3 Sonnet',
    provider: 'anthropic',
    contextWindow: 200000,
    supportsVision: true,
    supportsVoice: false,
    supportsTools: true,
    pricing: { input: 0.003, output: 0.015 },
  },
  {
    id: 'gemini-pro',
    name: 'Gemini Pro',
    provider: 'google',
    contextWindow: 32768,
    supportsVision: true,
    supportsVoice: true,
    supportsTools: true,
    pricing: { input: 0.00025, output: 0.0005 },
  },
  {
    id: 'llama-3-70b',
    name: 'Llama 3 70B',
    provider: 'groq',
    contextWindow: 8192,
    supportsVision: false,
    supportsVoice: false,
    supportsTools: true,
    pricing: { input: 0.00059, output: 0.00079 },
  },
];

export const useConversationStore = create<ConversationStore>()(
  persist(
    (set, get) => ({
      conversations: [],
      currentConversation: null,
      messages: [],
      isLoading: false,
      availableModels: mockModels,
      selectedModel: 'gpt-4',

      createConversation: (title = 'New Conversation', model = 'gpt-4') => {
        const conversation: Conversation = {
          id: uuidv4(),
          title,
          messages: [],
          createdAt: new Date(),
          updatedAt: new Date(),
          model,
          isActive: true,
        };
        set((state) => ({
          conversations: [conversation, ...state.conversations],
          currentConversation: conversation,
          messages: [],
        }));
        return conversation;
      },

      setCurrentConversation: (conversation) => {
        set({
          currentConversation: conversation,
          messages: conversation?.messages || [],
        });
      },

      sendMessage: async (content, type = 'text') => {
        const { currentConversation, messages, selectedModel } = get();

        const userMessage: Message = {
          id: uuidv4(),
          role: 'user',
          content,
          timestamp: new Date(),
          type,
        };

        const newMessages = [...messages, userMessage];

        let conversation = currentConversation;
        if (!conversation) {
          conversation = get().createConversation(
            content.slice(0, 50) + (content.length > 50 ? '...' : ''),
            selectedModel
          );
        }

        set({
          messages: newMessages,
          currentConversation: {
            ...conversation,
            messages: newMessages,
            updatedAt: new Date(),
          },
          isLoading: true,
        });

        // Simulate AI response - replace with actual API call
        await new Promise(resolve => setTimeout(resolve, 1000 + Math.random() * 2000));

        const assistantMessage: Message = {
          id: uuidv4(),
          role: 'assistant',
          content: `I understand you're asking about: "${content}". This is a mock response. In the full implementation, this would come from your configured AI provider (${selectedModel}).`,
          timestamp: new Date(),
          type: 'text',
          metadata: {
            model: selectedModel,
            tokens: Math.floor(Math.random() * 500) + 100,
          },
        };

        const finalMessages = [...newMessages, assistantMessage];
        set({
          messages: finalMessages,
          currentConversation: conversation ? {
            ...conversation,
            messages: finalMessages,
            updatedAt: new Date(),
          } : null,
          conversations: get().conversations.map(c =>
            c.id === conversation?.id ? { ...c, messages: finalMessages, updatedAt: new Date() } : c
          ),
          isLoading: false,
        });
      },

      addMessage: (message) => {
        set((state) => ({
          messages: [...state.messages, message],
          currentConversation: state.currentConversation ? {
            ...state.currentConversation,
            messages: [...state.currentConversation.messages, message],
            updatedAt: new Date(),
          } : null,
        }));
      },

      updateMessage: (id, updates) => {
        set((state) => ({
          messages: state.messages.map(m => m.id === id ? { ...m, ...updates } : m),
          currentConversation: state.currentConversation ? {
            ...state.currentConversation,
            messages: state.currentConversation.messages.map(m => m.id === id ? { ...m, ...updates } : m),
            updatedAt: new Date(),
          } : null,
        }));
      },

      deleteConversation: (id) => {
        set((state) => ({
          conversations: state.conversations.filter(c => c.id !== id),
          currentConversation: state.currentConversation?.id === id ? null : state.currentConversation,
          messages: state.currentConversation?.id === id ? [] : state.messages,
        }));
      },

      clearCurrentConversation: () => {
        set({ currentConversation: null, messages: [] });
      },

      setModels: (models) => set({ availableModels: models }),

      setSelectedModel: (model) => set({ selectedModel: model }),

      loadConversations: async () => {
        // Load from backend/storage
        // For now, use persisted data
      },
    }),
    {
      name: 'conversation-store',
      partialize: (state) => ({
        conversations: state.conversations,
        currentConversation: state.currentConversation,
        selectedModel: state.selectedModel,
      }),
    }
  )
);