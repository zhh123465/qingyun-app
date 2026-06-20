import { request } from "./request";
import type { AdminUserItem, AuditLogVO, DashboardVO } from "@/types/admin";
import type { PostVO } from "@/types/post";
import type { SpaceVO } from "@/types/space";

export function getDashboard(): Promise<DashboardVO> {
  return request<DashboardVO>({ method: "GET", url: "/admin/dashboard" }).then((res) => res.data);
}

export function getAdminUsers(params: {
  keyword?: string;
  role?: string;
  status?: number;
  cursor?: number;
  limit?: number;
}): Promise<AdminUserItem[]> {
  return request<AdminUserItem[]>({ method: "GET", url: "/admin/users", params }).then((res) => res.data);
}

export function banUser(id: number): Promise<void> {
  return request<void>({ method: "PUT", url: `/admin/users/${id}/ban` }).then(() => undefined);
}

export function unbanUser(id: number): Promise<void> {
  return request<void>({ method: "PUT", url: `/admin/users/${id}/unban` }).then(() => undefined);
}

export function changeUserRole(id: number, role: string): Promise<void> {
  return request<void>({ method: "PUT", url: `/admin/users/${id}/role`, data: { role } }).then(() => undefined);
}

export function getAdminPosts(params: {
  keyword?: string;
  status?: number;
  scope?: string;
  cursor?: number;
  limit?: number;
}): Promise<PostVO[]> {
  return request<PostVO[]>({ method: "GET", url: "/admin/posts", params }).then((res) => res.data);
}

export function togglePin(id: number): Promise<void> {
  return request<void>({ method: "PUT", url: `/admin/posts/${id}/pin` }).then(() => undefined);
}

export function toggleEssence(id: number): Promise<void> {
  return request<void>({ method: "PUT", url: `/admin/posts/${id}/essence` }).then(() => undefined);
}

export function setPostStatus(id: number, status: number): Promise<void> {
  return request<void>({ method: "PUT", url: `/admin/posts/${id}/status`, data: { status } }).then(() => undefined);
}

export function getAdminSpaces(params: {
  keyword?: string;
  category?: string;
  status?: number;
  cursor?: number;
  limit?: number;
}): Promise<SpaceVO[]> {
  return request<SpaceVO[]>({ method: "GET", url: "/admin/spaces", params }).then((res) => res.data);
}

export function setSpaceStatus(id: number, status: number): Promise<void> {
  return request<void>({ method: "PUT", url: `/admin/spaces/${id}/status`, data: { status } }).then(() => undefined);
}

export function adminDeleteSpace(id: number): Promise<void> {
  return request<void>({ method: "DELETE", url: `/admin/spaces/${id}` }).then(() => undefined);
}

export function getAuditLogs(params: {
  operatorId?: number;
  action?: string;
  cursor?: number;
  limit?: number;
}): Promise<AuditLogVO[]> {
  return request<AuditLogVO[]>({ method: "GET", url: "/admin/audit-logs", params }).then((res) => res.data);
}
