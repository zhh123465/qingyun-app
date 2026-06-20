export interface UserBrief {
  id: number;
  nickname: string;
  avatarUrl?: string | null;
  email?: string;
}

export interface SpaceVO {
  id: number;
  ownerId: number;
  owner: UserBrief | null;
  name: string;
  description: string;
  category: string;
  visibility: string;
  memberCount: number;
  postCount: number;
  status: number;
  isMember: boolean;
  memberRole: string | null;
  sensitiveWords?: string | null;
  postNotice?: string | null;
  createdAt: string;
}

export interface CreateSpaceRequest {
  name: string;
  description?: string;
  category: string;
  visibility?: string;
}

export interface UpdateSpaceRequest {
  name?: string;
  description?: string;
  visibility?: string;
  sensitiveWords?: string;
  postNotice?: string;
}
