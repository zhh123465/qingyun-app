import { request } from "./request";
import type { ResourcePreviewVO, ResourceVO, UploadResourceRequest } from "@/types/resource";

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8080/api/v1").replace(/\/$/, "");

interface SignedUrlResponse {
  token: string;
  expiresAt: number;
}

export function getResources(params: {
  spaceId?: number;
  college?: string;
  major?: string;
  course?: string;
  cursor?: number;
  limit?: number;
}): Promise<ResourceVO[]> {
  return request<ResourceVO[]>({ method: "GET", url: "/resources", params }).then((res) => res.data);
}

export function getResourceById(id: number): Promise<ResourceVO> {
  return request<ResourceVO>({ method: "GET", url: `/resources/${id}` }).then((res) => res.data);
}

function getSignedToken(id: number, action: "download" | "preview"): Promise<string> {
  return request<SignedUrlResponse>({
    method: "GET",
    url: `/resources/${id}/signed-url`,
    params: { action },
  }).then((res) => res.data.token);
}

export async function getDownloadUrl(id: number): Promise<string> {
  const sig = await getSignedToken(id, "download");
  return `${API_BASE_URL}/resources/${id}/download?sig=${encodeURIComponent(sig)}`;
}

export async function getPreviewUrl(id: number): Promise<string> {
  const sig = await getSignedToken(id, "preview");
  return `${API_BASE_URL}/resources/${id}/preview?sig=${encodeURIComponent(sig)}`;
}

export function getResourcePreviewText(id: number): Promise<ResourcePreviewVO> {
  return request<ResourcePreviewVO>({ method: "GET", url: `/resources/${id}/preview-text` }).then((res) => res.data);
}

function normalizeUploadResponse<T>(raw: unknown): T {
  const body = typeof raw === "string" ? JSON.parse(raw) : raw;
  const response = body as { code?: number; message?: string; data?: T };
  if (typeof response?.code === "number" && response.code !== 0) {
    throw new Error(response.message || "上传失败");
  }
  return response.data as T;
}

export function uploadResource(filePath: string, data: UploadResourceRequest): Promise<ResourceVO> {
  return new Promise((resolve, reject) => {
    const token = uni.getStorageSync("token");
    const formData: Record<string, string> = {};

    Object.entries(data).forEach(([key, value]) => {
      if (value === undefined || value === null || value === "") return;
      formData[key] = Array.isArray(value) ? value.join(",") : String(value);
    });

    uni.uploadFile({
      url: `${API_BASE_URL}/resources`,
      filePath,
      name: "file",
      formData,
      header: token && token !== "GUEST_TOKEN" ? { Authorization: token } : undefined,
      success(response) {
        if (response.statusCode === 401) {
          reject(new Error("登录已失效，请重新登录"));
          return;
        }
        if (response.statusCode < 200 || response.statusCode >= 300) {
          reject(new Error(`上传失败（${response.statusCode}）`));
          return;
        }
        try {
          resolve(normalizeUploadResponse<ResourceVO>(response.data));
        } catch (error) {
          reject(error);
        }
      },
      fail(error) {
        reject(new Error(error.errMsg || "上传失败"));
      },
    });
  });
}
