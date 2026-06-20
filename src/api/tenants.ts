import { request } from "./request";
import type { TenantAiConfig, TenantVO } from "@/types/tenant";

export function getTenants(params?: { keyword?: string; cursor?: number; limit?: number }): Promise<TenantVO[]> {
  return request<TenantVO[]>({ method: "GET", url: "/admin/tenants", params }).then((res) => res.data);
}

export function createTenant(data: { code: string; name: string; domain?: string }): Promise<TenantVO> {
  return request<TenantVO>({ method: "POST", url: "/admin/tenants", data }).then((res) => res.data);
}

export function toggleTenantStatus(id: number): Promise<void> {
  return request<void>({ method: "PUT", url: `/admin/tenants/${id}/status` }).then(() => undefined);
}

export function getTenantAiConfig(id: number): Promise<TenantAiConfig> {
  return request<TenantAiConfig>({ method: "GET", url: `/admin/tenants/${id}/ai-config` }).then((res) => res.data);
}

export function updateTenantAiConfig(id: number, data: TenantAiConfig): Promise<void> {
  return request<void>({ method: "PUT", url: `/admin/tenants/${id}/ai-config`, data }).then(() => undefined);
}
