export interface DashboardVO {
  tenantId?: number | null;
  tenantCode?: string | null;
  userCount: number;
  postCount: number;
  spaceCount: number;
  commentCount: number;
  todayPostCount: number;
  todayUserCount: number;
}

export interface AuditLogVO {
  id: number;
  operatorId: number;
  operatorName: string;
  action: string;
  targetType: string;
  targetId: number;
  detail: string;
  ipAddress: string;
  createdAt: string;
}

export interface AdminUserItem {
  id: number;
  nickname: string;
  avatarUrl?: string | null;
  email: string;
  studentNo?: string;
  role: string;
  status: number;
  lastLoginAt?: string;
  createdAt?: string;
}
