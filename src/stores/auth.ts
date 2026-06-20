import { defineStore } from "pinia";
import type { UserVO } from "@/api/auth";

interface AuthState {
  token: string | null;
  user: UserVO | null;
  isLoggedIn: boolean;
  tenantId: number | null;
  tenantCode: string | null;
}

const guestUser: UserVO = {
  id: -1,
  nickname: "游客用户",
  avatarUrl: "/static/logo.png",
  email: "guest@campus.edu",
  role: "GUEST",
};

function readUser(): UserVO | null {
  const saved = uni.getStorageSync("user");
  if (!saved) return null;
  try {
    return typeof saved === "string" ? JSON.parse(saved) : saved;
  } catch {
    return null;
  }
}

export const useAuthStore = defineStore("auth", {
  state: (): AuthState => {
    const token = uni.getStorageSync("token") || null;
    const tenantId = uni.getStorageSync("tenantId");
    return {
      token,
      user: token === "GUEST_TOKEN" ? guestUser : readUser(),
      isLoggedIn: !!token,
      tenantId: tenantId ? Number(tenantId) : null,
      tenantCode: uni.getStorageSync("tenantCode") || null,
    };
  },
  actions: {
    setToken(token: string) {
      this.token = token;
      this.isLoggedIn = true;
      uni.setStorageSync("token", token);
      if (token === "GUEST_TOKEN") {
        this.setUser(guestUser);
      }
    },
    setUser(user: UserVO) {
      this.user = user;
      uni.setStorageSync("user", JSON.stringify(user));
      uni.setStorageSync("role", user.role);
    },
    setTenant(tenantId: number, tenantCode: string) {
      this.tenantId = tenantId;
      this.tenantCode = tenantCode;
      uni.setStorageSync("tenantId", String(tenantId));
      uni.setStorageSync("tenantCode", tenantCode);
    },
    logout() {
      this.token = null;
      this.user = null;
      this.isLoggedIn = false;
      this.tenantId = null;
      this.tenantCode = null;
      uni.removeStorageSync("token");
      uni.removeStorageSync("role");
      uni.removeStorageSync("tenantId");
      uni.removeStorageSync("tenantCode");
      uni.removeStorageSync("user");
    },
    loginAsGuest() {
      this.setToken("GUEST_TOKEN");
      this.setUser(guestUser);
    },
  },
});
