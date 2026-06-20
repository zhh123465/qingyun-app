import { request } from "./request";
import type { CreatePostRequest, PostPageRequest, PostVO } from "@/types/post";
import { toDisplayList, toDisplayText } from "@/utils/content";

function normalizePost(raw: PostVO): PostVO {
  return {
    ...raw,
    title: toDisplayText(raw.title).trim() || null,
    content: toDisplayText(raw.content),
    topics: toDisplayList(raw.topics),
    tags: toDisplayList(raw.tags),
    author: raw.author
      ? {
          ...raw.author,
          nickname: toDisplayText(raw.author.nickname).trim() || "匿名用户",
        }
      : null,
  };
}

function normalizePostInput(data: CreatePostRequest): CreatePostRequest {
  return {
    ...data,
    title: toDisplayText(data.title).trim() || undefined,
    content: toDisplayText(data.content).trim(),
    topics: toDisplayList(data.topics),
    tags: toDisplayList(data.tags),
  };
}

export function createPost(data: CreatePostRequest): Promise<PostVO> {
  return request<PostVO>({ method: "POST", url: "/posts", data: normalizePostInput(data) }).then((res) =>
    normalizePost(res.data),
  );
}

export function getPosts(params: PostPageRequest): Promise<PostVO[]> {
  return request<PostVO[]>({ method: "GET", url: "/posts", params }).then((res) => res.data.map(normalizePost));
}

export function getPostById(id: number): Promise<PostVO> {
  return request<PostVO>({ method: "GET", url: `/posts/${id}` }).then((res) => normalizePost(res.data));
}

export function toggleReaction(targetId: number, type: "LIKE" | "COLLECT"): Promise<boolean> {
  return request<boolean>({
    method: "POST",
    url: `/posts/${targetId}/reactions`,
    data: { targetType: "POST", targetId, type },
  }).then((res) => res.data);
}
