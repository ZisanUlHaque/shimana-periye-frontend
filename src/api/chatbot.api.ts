import apiClient from "@/lib/apiClient";
import type { IChatRequestPayload, IChatResponseData } from "@/types/chatbot.type";

interface ApiResponse<T> {
  statusCode: number;
  success: boolean;
  message: string;
  data: T;
}

export function sendChatbotMessage(payload: IChatRequestPayload) {
  return apiClient<ApiResponse<IChatResponseData>>("/ai-chatbot/message", {
    method: "POST",
    body: payload,
  });
}

export function getChatbotSuggestions() {
  return apiClient<ApiResponse<string[]>>("/ai-chatbot/suggestions");
}
