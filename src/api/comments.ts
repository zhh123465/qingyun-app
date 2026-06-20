import { request } from "./request";
import type { CommentVO, CreateCommentRequest } from "@/types/post";

export function createComment(data: CreateCommentRequest): Promise<CommentVO> {
  return request<CommentVO>({
    method: "POST",
    url: `/posts/${data.postId}/comments`,
    data,
  }).then((res) => res.data);
}

export function getComments(
  postId: number,
  cursor?: number,
  limit = 20,
  qaSort?: boolean,
): Promise<CommentVO[]> {
  return request<CommentVO[]>({
    method: "GET",
    url: `/posts/${postId}/comments`,
    params: { cursor, limit, ...(qaSort ? { qaSort: true } : {}) },
  }).then((res) => res.data);
}

export function toggleCommentReaction(id: number, type: "LIKE"): Promise<boolean> {
  return request<boolean>({
    method: "POST",
    url: `/comments/${id}/reactions`,
    data: { targetType: "COMMENT", targetId: id, type },
  }).then((res) => res.data);
}
