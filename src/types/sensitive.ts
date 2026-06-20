export interface SensitiveWordVO {
  id: number;
  tenantId?: number | null;
  word: string;
  level: number;
  isRegex?: boolean;
  createdAt?: string;
}
