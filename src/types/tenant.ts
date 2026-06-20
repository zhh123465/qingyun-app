export interface TenantVO {
  id: number;
  code: string;
  name: string;
  logoUrl?: string | null;
  domain?: string | null;
  status: number;
  aiConfig?: string | null;
  announcement?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface TenantAiConfig {
  provider?: string;
  baseUrl?: string;
  apiKey?: string;
  model?: string;
}
