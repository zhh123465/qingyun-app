import { request } from "./request";
import type { AiResponse, ChatMessage } from "@/types/ai";

export function aiChat(
  messages: ChatMessage[],
  context?: string,
  model?: string,
  abilities?: string[],
): Promise<AiResponse> {
  return request<AiResponse>({ method: "POST", url: "/ai/chat", data: { messages, context, model, abilities } }).then(
    (res) => res.data,
  );
}

export function aiRagChat(
  messages: ChatMessage[],
  context?: string,
  model?: string,
  abilities?: string[],
): Promise<AiResponse> {
  return request<AiResponse>({
    method: "POST",
    url: "/ai/rag-chat",
    data: { messages, context, model, abilities },
  }).then((res) => res.data);
}

export function aiRecommendTags(title: string, content: string): Promise<AiResponse> {
  return request<AiResponse>({ method: "POST", url: "/ai/tags", data: { title, content } }).then((res) => res.data);
}
