import { request } from "./request";
import type { SensitiveWordVO } from "@/types/sensitive";

export function getSensitiveWords(): Promise<SensitiveWordVO[]> {
  return request<SensitiveWordVO[]>({ method: "GET", url: "/admin/sensitive-words" }).then((res) => res.data);
}

export function addSensitiveWord(data: { word: string; level?: number; isRegex?: boolean }): Promise<void> {
  return request<void>({ method: "POST", url: "/admin/sensitive-words", data }).then(() => undefined);
}

export function deleteSensitiveWord(id: number): Promise<void> {
  return request<void>({ method: "DELETE", url: `/admin/sensitive-words/${id}` }).then(() => undefined);
}
