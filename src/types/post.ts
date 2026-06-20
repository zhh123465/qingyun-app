export interface UserBrief {
  id: number;
  nickname: string;
  avatarUrl?: string | null;
  email?: string;
}

export interface PostVO {
  id: number;
  authorId: number;
  author: UserBrief | null;
  scope: string;
  spaceId: number | null;
  type: string;
  title: unknown;
  content: unknown;
  topics: unknown[];
  tags: unknown[];
  viewCount: number;
  likeCount: number;
  commentCount: number;
  isPinned: number;
  isEssence: number;
  status: number;
  liked: boolean;
  collected: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CommentVO {
  id: number;
  postId: number;
  parentId: number | null;
  replyToId: number | null;
  authorId: number;
  author: UserBrief | null;
  content: string;
  likeCount: number;
  replies?: CommentVO[];
  createdAt: string;
}

export interface PostPageRequest {
  scope?: string;
  authorId?: number;
  sort?: string;
  cursor?: number;
  cursorId?: number;
  limit?: number;
}

export interface CreatePostRequest {
  title?: unknown;
  content: unknown;
  topics?: unknown[];
  tags?: unknown[];
  attachments?: string;
  scope?: "SQUARE" | "SPACE";
  spaceId?: number;
  type?: string;
  quotePostId?: number;
}

export interface CreateCommentRequest {
  postId: number;
  parentId?: number;
  replyToId?: number;
  content: string;
}
