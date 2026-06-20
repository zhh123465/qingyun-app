import { request } from "./request";
import type { FavoriteVO, UserVO } from "@/types/user";

export async function getMyProfile(): Promise<UserVO> {
  const res = await request<UserVO>({ method: "GET", url: "/users/me" });
  return res.data;
}

export async function updateProfile(data: {
  nickname?: string;
  avatarUrl?: string;
  profileCoverUrl?: string;
  bio?: string;
  college?: string;
  major?: string;
  grade?: string;
}): Promise<UserVO> {
  const res = await request<UserVO>({ method: "PUT", url: "/users/me", data });
  return res.data;
}

export async function getFavorites(params: {
  targetType?: string;
  cursor?: number;
  limit?: number;
}): Promise<FavoriteVO[]> {
  const res = await request<FavoriteVO[]>({ method: "GET", url: "/users/me/favorites", params });
  return res.data;
}

export async function getUserById(id: number): Promise<UserVO> {
  const res = await request<UserVO>({ method: "GET", url: `/users/${id}` });
  return res.data;
}
