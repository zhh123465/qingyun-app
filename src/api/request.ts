export interface ApiResponse<T = unknown> {
  code: number;
  message: string;
  data: T;
  traceId?: string;
}

export interface RequestOptions {
  url: string;
  method?: "GET" | "POST" | "PUT" | "DELETE";
  data?: unknown;
  params?: object;
  header?: Record<string, string>;
}

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8080/api/v1").replace(/\/$/, "");

function buildUrl(path: string, params?: object) {
  const url = `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
  if (!params) return url;

  const query = Object.entries(params)
    .filter(([, value]) => value !== undefined && value !== null && value !== "")
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`)
    .join("&");

  return query ? `${url}${url.includes("?") ? "&" : "?"}${query}` : url;
}

function clearAuthSession() {
  uni.removeStorageSync("token");
  uni.removeStorageSync("role");
  uni.removeStorageSync("tenantId");
  uni.removeStorageSync("tenantCode");
  uni.removeStorageSync("user");
}

function isAuthRequest(path: string) {
  return path === "/auth" || path.startsWith("/auth/");
}

function redirectToLogin() {
  const pages = getCurrentPages();
  const currentRoute = pages[pages.length - 1]?.route;
  if (currentRoute !== "pages/login/login") {
    uni.reLaunch({ url: "/pages/login/login" });
  }
}

function mapStatusMessage(statusCode: number, responseData: unknown) {
  const data = responseData as { message?: string } | undefined;
  if (statusCode === 429) return "请求过于频繁，请稍后重试";
  if (statusCode === 415) return "该文件类型不支持此操作";
  if (statusCode === 413) return "文件过大";
  return data?.message || `请求失败（${statusCode}）`;
}

export function request<T>(options: RequestOptions): Promise<ApiResponse<T>> {
  return new Promise((resolve, reject) => {
    const token = uni.getStorageSync("token");
    const isPublicAuthRequest = isAuthRequest(options.url);
    const header: Record<string, string> = {
      "Content-Type": "application/json",
      ...options.header,
    };

    if (!isPublicAuthRequest && token && token !== "GUEST_TOKEN") {
      header.Authorization = token;
    }

    uni.request({
      url: buildUrl(options.url, options.params),
      method: options.method || "GET",
      data: options.data as UniApp.RequestOptions["data"],
      header,
      timeout: 15000,
      success(response) {
        const statusCode = response.statusCode;
        const body = response.data as ApiResponse<T>;

        if (statusCode === 401 && !isPublicAuthRequest) {
          clearAuthSession();
          redirectToLogin();
          reject(new Error("登录已失效，请重新登录"));
          return;
        }

        if (statusCode < 200 || statusCode >= 300) {
          reject(new Error(mapStatusMessage(statusCode, response.data)));
          return;
        }

        if (typeof body?.code === "number" && body.code !== 0) {
          reject(new Error(body.message || "请求失败"));
          return;
        }

        resolve(body);
      },
      fail(error) {
        reject(new Error(error.errMsg || "网络请求失败"));
      },
    });
  });
}
