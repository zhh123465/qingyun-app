export interface UserVO {
  id: number;
  studentNo?: string;
  email?: string;
  nickname: string;
  avatarUrl?: string | null;
  bio?: string | null;
  college?: string | null;
  major?: string | null;
  grade?: string | null;
  role: string;
  profileCoverUrl?: string | null;
  status?: number;
  lastLoginAt?: string;
  createdAt?: string;
}

export interface FavoriteVO {
  id: number;
  targetType: string;
  targetId: number;
  collectedAt: string;
  postTitle?: string;
  postContentPreview?: string;
  resourceFileName?: string;
  resourceFileType?: string;
}
