import { request } from "./request";

export interface UserVO {
  id: number;
  studentNo?: string;
  email: string;
  nickname: string;
  avatarUrl?: string;
  bio?: string;
  college?: string;
  major?: string;
  grade?: string;
  role: string;
  status?: number;
  tenantId?: number;
  tenantCode?: string;
  lastLoginAt?: string;
  createdAt?: string;
}

export interface LoginResponse {
  token: string;
  user: UserVO;
  tenantId?: number;
  tenantCode?: string;
}

export function login(data: { email: string; password: string }): Promise<LoginResponse> {
  return request<LoginResponse>({ method: "POST", url: "/auth/login", data }).then((res) => res.data);
}

export function loginWithEmailCode(data: { email: string; emailCode: string }): Promise<LoginResponse> {
  return request<LoginResponse>({
    method: "POST",
    url: "/auth/login",
    data: { ...data, loginType: "CODE" },
  }).then((res) => res.data);
}

export function wechatLogin(code: string): Promise<LoginResponse> {
  return request<LoginResponse>({
    method: "POST",
    url: "/auth/wechat-login",
    data: { code },
  }).then((res) => res.data);
}

export function qqLogin(data: { openid: string; accessToken: string }): Promise<LoginResponse> {
  return request<LoginResponse>({
    method: "POST",
    url: "/auth/qq-login",
    data,
  }).then((res) => res.data);
}

export interface GithubDeviceCodeSession {
  deviceCode: string;
  userCode: string;
  verificationUri: string;
  expiresIn: number;
  interval: number;
}

export interface GithubDeviceLoginResult extends Partial<LoginResponse> {
  pending?: boolean;
  retryAfterSeconds?: number;
}

export function startGithubDeviceLogin(): Promise<GithubDeviceCodeSession> {
  return request<GithubDeviceCodeSession>({
    method: "POST",
    url: "/auth/github/device-code",
  }).then((res) => res.data);
}

export function pollGithubDeviceLogin(deviceCode: string): Promise<GithubDeviceLoginResult> {
  return request<GithubDeviceLoginResult>({
    method: "POST",
    url: "/auth/github/device-login",
    data: { deviceCode },
  }).then((res) => res.data);
}

export function sendEmailCode(
  email: string,
  scene: "REGISTER" | "LOGIN" | "RESET_PASSWORD",
): Promise<{ message: string }> {
  return request<{ message: string }>({
    method: "POST",
    url: "/auth/email-code",
    data: { email, scene },
  }).then((res) => res.data);
}

export function checkEmailExists(email: string): Promise<boolean> {
  return request<{ exists: boolean }>({
    method: "POST",
    url: "/auth/email-exists",
    data: { email },
  }).then((res) => res.data.exists);
}

export function register(data: {
  email: string;
  password: string;
  emailCode: string;
  studentNo?: string;
  nickname: string;
}): Promise<UserVO> {
  return request<UserVO>({ method: "POST", url: "/auth/register", data }).then((res) => res.data);
}

export function forgotPassword(email: string): Promise<{ message: string }> {
  return request<{ message: string }>({ method: "POST", url: "/auth/forgot-password", data: { email } }).then(
    (res) => res.data,
  );
}

export function resetPassword(email: string, emailCode: string, newPassword: string): Promise<void> {
  return request<void>({ method: "POST", url: "/auth/reset-password", data: { email, emailCode, newPassword } }).then(
    () => undefined,
  );
}
