import { useMutation, useQuery } from "@tanstack/react-query";
import { getChatbotSuggestions, sendChatbotMessage } from "@/api/chatbot.api";

export const CHATBOT_SUGGESTIONS_KEY = ["ai-chatbot", "suggestions"];

export function useChatbotSuggestions(enabled = true) {
  return useQuery({
    queryKey: CHATBOT_SUGGESTIONS_KEY,
    queryFn: getChatbotSuggestions,
    enabled,
    staleTime: 1000 * 60 * 5,
  });
}

export function useSendChatbotMessage() {
  return useMutation({
    mutationFn: sendChatbotMessage,
  });
}
