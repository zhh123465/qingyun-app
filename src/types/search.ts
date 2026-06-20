export interface SearchResult {
  type: string;
  id: number;
  title: string;
  description?: string | null;
  author: {
    id: number;
    nickname: string;
    avatarUrl?: string | null;
  } | null;
  createdAt?: string;
  likeCount?: number;
  commentCount?: number;
  viewCount?: number;
  downloadCount?: number;
  category?: string | null;
  fileType?: string | null;
  fileSize?: number;
  memberCount?: number;
  postCount?: number;
}
