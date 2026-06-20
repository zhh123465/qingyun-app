import { request } from "./request";
import type { CreateSpaceRequest, SpaceVO } from "@/types/space";
import type { PostVO } from "@/types/post";

export function createSpace(data: CreateSpaceRequest): Promise<SpaceVO> {
  return request<SpaceVO>({ method: "POST", url: "/spaces", data }).then((res) => res.data);
}

export function getSpaces(params: {
  category?: string;
  cursor?: number;
  limit?: number;
}): Promise<SpaceVO[]> {
  return request<SpaceVO[]>({ method: "GET", url: "/spaces", params }).then((res) => res.data);
}

export function getSpaceById(id: number): Promise<SpaceVO> {
  return request<SpaceVO>({ method: "GET", url: `/spaces/${id}` }).then((res) => res.data);
}

export function joinSpace(id: number): Promise<SpaceVO> {
  return request<SpaceVO>({ method: "POST", url: `/spaces/${id}/join` }).then((res) => res.data);
}

export function leaveSpace(id: number): Promise<void> {
  return request<void>({ method: "POST", url: `/spaces/${id}/leave` }).then(() => undefined);
}

export function getSpacePosts(id: number, cursor?: number, limit = 10): Promise<PostVO[]> {
  return request<PostVO[]>({
    method: "GET",
    url: `/spaces/${id}/posts`,
    params: { cursor, limit },
  }).then((res) => res.data);
}
