<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { onLoad } from "@dcloudio/uni-app";
import {
  checkEmailExists,
  login,
  loginWithEmailCode,
  pollGithubDeviceLogin,
  qqLogin,
  sendEmailCode,
  startGithubDeviceLogin,
  wechatLogin,
} from "@/api/auth";
import { useAuthStore } from "@/stores/auth";
import { validateEmail, validatePassword } from "@/utils/authValidation";

const authStore = useAuthStore();

const email = ref("");
const password = ref("");
const emailCode = ref("");
const loginMode = ref<"password" | "code">("password");
const rememberMe = ref(false);
const loading = ref(false);
const wechatLoading = ref(false);
const qqLoading = ref(false);
const githubLoading = ref(false);
const codeLoading = ref(false);
const codeCountdown = ref(0);
const emailError = ref("");
const passwordError = ref("");
let codeTimer: ReturnType<typeof setInterval> | undefined;
let githubTimer: ReturnType<typeof setTimeout> | undefined;

const canSubmit = computed(() => {
  if (!email.value.trim() || emailError.value) return false;
  if (loginMode.value === "password") {
    return !!password.value.trim() && !passwordError.value;
  }
  return !!emailCode.value.trim();
});

onMounted(() => {
  const savedEmail = uni.getStorageSync("rememberedEmail");
  if (savedEmail) {
    email.value = savedEmail;
    rememberMe.value = true;
  }
});

onLoad((query) => {
  const queryEmail = String(query?.email || "");
  if (queryEmail) {
    email.value = decodeURIComponent(queryEmail);
  }
});

function showToast(title: string) {
  uni.showToast({ title, icon: "none" });
}

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

function validateCurrentForm() {
  emailError.value = validateEmail(email.value);
  passwordError.value = loginMode.value === "password" ? validatePassword(password.value) : "";
  return !emailError.value && !passwordError.value;
}

function validateEmailField() {
  emailError.value = validateEmail(email.value);
}

function validatePasswordField() {
  passwordError.value = validatePassword(password.value);
}

function startCodeCountdown() {
  codeCountdown.value = 60;
  if (codeTimer) clearInterval(codeTimer);
  codeTimer = setInterval(() => {
    codeCountdown.value -= 1;
    if (codeCountdown.value <= 0 && codeTimer) {
      clearInterval(codeTimer);
      codeTimer = undefined;
    }
  }, 1000);
}

async function handleSendCode() {
  validateEmailField();
  if (emailError.value) {
    showToast(emailError.value);
    return;
  }

  codeLoading.value = true;
  try {
    const trimmedEmail = email.value.trim();
    const exists = await checkEmailExists(trimmedEmail);
    if (!exists) {
      showToast("该邮箱尚未注册");
      return;
    }
    await sendEmailCode(trimmedEmail, "LOGIN");
    showToast("验证码已发送");
    startCodeCountdown();
  } catch (error: unknown) {
    showToast(errorMessage(error, "验证码发送失败"));
  } finally {
    codeLoading.value = false;
  }
}

function persistRememberedEmail() {
  if (rememberMe.value) {
    uni.setStorageSync("rememberedEmail", email.value.trim());
  } else {
    uni.removeStorageSync("rememberedEmail");
  }
}

function finishLogin(result: Awaited<ReturnType<typeof login>>) {
  authStore.setToken(result.token);
  authStore.setUser(result.user);
  const tenantId = result.tenantId ?? result.user.tenantId;
  const tenantCode = result.tenantCode ?? result.user.tenantCode;
  if (tenantId && tenantCode) {
    authStore.setTenant(tenantId, tenantCode);
  }
  uni.showToast({ title: "登录成功", icon: "success" });
  uni.setStorageSync("lastLoginTarget", "/pages/square/square");
  setTimeout(() => {
    uni.reLaunch({ url: "/pages/square/square" });
  }, 450);
}

async function handleLogin() {
  if (!validateCurrentForm()) {
    showToast(loginMode.value === "password" ? "请修正邮箱和密码" : "请填写邮箱和验证码");
    return;
  }

  loading.value = true;
  try {
    const result =
      loginMode.value === "password"
        ? await login({ email: email.value.trim(), password: password.value })
        : await loginWithEmailCode({ email: email.value.trim(), emailCode: emailCode.value.trim() });

    persistRememberedEmail();
    finishLogin(result);
  } catch (error: unknown) {
    showToast(errorMessage(error, "登录失败"));
  } finally {
    loading.value = false;
  }
}

function getWechatLoginCode(): Promise<string> {
  return new Promise((resolve, reject) => {
    uni.login({
      provider: "weixin",
      success: (res) => {
        if (res.code) {
          resolve(res.code);
        } else {
          reject(new Error("未获取到微信登录凭证"));
        }
      },
      fail: () => reject(new Error("微信登录授权失败")),
    });
  });
}

interface UniOauthResult {
  code?: string;
  authResult?: string | QqAuthResult;
}

interface QqAuthResult {
    openid?: string;
    access_token?: string;
    accessToken?: string;
}

async function handleWechatLogin() {
  if (wechatLoading.value) return;
  wechatLoading.value = true;
  try {
    showToast("正在获取微信登录凭证");
    const code = await getWechatLoginCode();
    const result = await wechatLogin(code);
    finishLogin(result);
  } catch (error: unknown) {
    showToast(errorMessage(error, "微信登录失败"));
  } finally {
    wechatLoading.value = false;
  }
}

function getQqLoginCredential(): Promise<{ openid: string; accessToken: string }> {
  return new Promise((resolve, reject) => {
    uni.login({
      provider: "qq",
      success: (res) => {
        const result = res as UniOauthResult;
        let authResult: QqAuthResult | undefined;
        try {
          authResult = typeof result.authResult === "string"
            ? (JSON.parse(result.authResult) as QqAuthResult)
            : result.authResult;
        } catch {
          reject(new Error("QQ 登录凭证解析失败"));
          return;
        }
        const openid = authResult?.openid;
        const accessToken = authResult?.access_token || authResult?.accessToken;
        if (openid && accessToken) {
          resolve({ openid, accessToken });
          return;
        }
        reject(new Error("未获取到 QQ 登录凭证"));
      },
      fail: () => reject(new Error("QQ 登录授权失败")),
    });
  });
}

async function handleQqLogin() {
  if (qqLoading.value) return;
  // #ifndef APP-PLUS
  showToast("QQ 登录请在安卓 App 中使用");
  return;
  // #endif
  qqLoading.value = true;
  try {
    const credential = await getQqLoginCredential();
    const result = await qqLogin(credential);
    finishLogin(result);
  } catch (error: unknown) {
    showToast(errorMessage(error, "QQ 登录失败"));
  } finally {
    qqLoading.value = false;
  }
}

function openGithubVerification(url: string) {
  // #ifdef APP-PLUS
  plus.runtime.openURL(url);
  // #endif
  // #ifndef APP-PLUS
  uni.setClipboardData({ data: url, showToast: false });
  // #endif
}

function sleep(ms: number) {
  return new Promise((resolve) => {
    githubTimer = setTimeout(resolve, ms);
  });
}

async function handleGithubLogin() {
  if (githubLoading.value) return;
  githubLoading.value = true;
  try {
    const session = await startGithubDeviceLogin();
    await new Promise<void>((resolve, reject) => {
      uni.showModal({
        title: "GitHub 登录",
        content: `验证码：${session.userCode}\n即将打开 GitHub 授权页，授权后请回到 App 等待登录。`,
        confirmText: "去授权",
        cancelText: "取消",
        success: (res) => (res.confirm ? resolve() : reject(new Error("已取消 GitHub 登录"))),
        fail: () => reject(new Error("GitHub 授权弹窗打开失败")),
      });
    }).catch((error: unknown) => {
      throw error instanceof Error ? error : new Error("已取消 GitHub 登录");
    });

    openGithubVerification(session.verificationUri);

    const startedAt = Date.now();
    let interval = Math.max(session.interval || 5, 5);
    while (Date.now() - startedAt < session.expiresIn * 1000) {
      await sleep(interval * 1000);
      const result = await pollGithubDeviceLogin(session.deviceCode);
      if (!result.pending) {
        if (!result.token || !result.user) {
          throw new Error("GitHub 登录响应异常");
        }
        finishLogin(result as Awaited<ReturnType<typeof login>>);
        return;
      }
      if (result.retryAfterSeconds) {
        interval += result.retryAfterSeconds;
      }
    }
    throw new Error("GitHub 授权已超时，请重试");
  } catch (error: unknown) {
    showToast(errorMessage(error, "GitHub 登录失败"));
  } finally {
    githubLoading.value = false;
  }
}

function handleGuestLogin() {
  authStore.loginAsGuest();
  uni.showToast({ title: "已以游客身份进入", icon: "success" });
  uni.setStorageSync("lastLoginTarget", "/pages/square/square");
  setTimeout(() => {
    uni.reLaunch({ url: "/pages/square/square" });
  }, 450);
}

function switchMode(mode: "password" | "code") {
  loginMode.value = mode;
  passwordError.value = "";
  emailCode.value = "";
}

function goRegister() {
  uni.navigateTo({ url: `/pages/register/register${email.value ? `?email=${encodeURIComponent(email.value)}` : ""}` });
}

function goForgotPassword() {
  uni.navigateTo({ url: "/pages/forgot-password/forgot-password" });
}

function showUnavailable(feature: string) {
  showToast(`${feature}暂未接入`);
}

onBeforeUnmount(() => {
  if (codeTimer) clearInterval(codeTimer);
  if (githubTimer) clearTimeout(githubTimer);
});
</script>

<template>
  <view class="page">
    <view class="brand">
      <image class="logo" src="/static/logo.png" mode="aspectFill" />
      <text class="brand-name">青云阁</text>
    </view>

    <view class="panel">
      <view class="header">
        <text class="title">登录您的账号</text>
        <text class="subtitle">选择邮箱密码或验证码登录</text>
      </view>

      <view class="tabs">
        <button class="tab" :class="{ active: loginMode === 'password' }" @click="switchMode('password')">
          密码登录
        </button>
        <button class="tab" :class="{ active: loginMode === 'code' }" @click="switchMode('code')">
          验证码登录
        </button>
      </view>

      <view class="form">
        <view class="field">
          <input
            v-model="email"
            class="input"
            type="text"
            placeholder="name@college.edu"
            confirm-type="next"
            @blur="validateEmailField"
            @input="validateEmailField"
          />
          <text v-if="emailError" class="error">{{ emailError }}</text>
        </view>

        <view v-if="loginMode === 'password'" class="field">
          <input
            v-model="password"
            class="input"
            password
            placeholder="请输入密码"
            confirm-type="done"
            @blur="validatePasswordField"
            @input="validatePasswordField"
          />
          <text v-if="passwordError" class="error">{{ passwordError }}</text>
        </view>

        <view v-else class="code-row">
          <input v-model="emailCode" class="input code-input" type="number" placeholder="6 位验证码" />
          <button class="code-btn" :disabled="codeLoading || codeCountdown > 0" @click="handleSendCode">
            {{ codeCountdown > 0 ? `${codeCountdown}s` : codeLoading ? "发送中" : "获取验证码" }}
          </button>
        </view>

        <view class="form-tools">
          <label class="remember">
            <checkbox :checked="rememberMe" color="#00d8bf" @click="rememberMe = !rememberMe" />
            <text>记住邮箱</text>
          </label>
          <button class="plain-link" @click="goForgotPassword">忘记密码?</button>
        </view>

        <button class="submit" :disabled="loading || !canSubmit" @click="handleLogin">
          {{ loading ? "登录中..." : "登录" }}
        </button>
      </view>

      <view class="divider">
        <view class="line" />
        <text>其他方式</text>
        <view class="line" />
      </view>

      <view class="social-row">
        <button class="social" :disabled="wechatLoading" @tap="handleWechatLogin">
          {{ wechatLoading ? "..." : "微" }}
        </button>
        <button class="social" :disabled="qqLoading" @click="handleQqLogin">
          {{ qqLoading ? "..." : "Q" }}
        </button>
        <button class="social github" :disabled="githubLoading" @click="handleGithubLogin">
          {{ githubLoading ? "..." : "Git" }}
        </button>
      </view>

      <view class="secondary-actions">
        <button class="plain-link" @click="goRegister">还没有账号？立即注册</button>
        <button class="guest-link" @click="handleGuestLogin">以游客身份继续</button>
      </view>
    </view>
  </view>
</template>

<style scoped>
.page {
  min-height: 100vh;
  padding: 56rpx 32rpx 72rpx;
  background:
    radial-gradient(circle at 18% 8%, rgba(0, 216, 191, 0.14), transparent 30%),
    linear-gradient(180deg, #ffffff 0%, #f6f8fb 100%);
}

.brand {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 18rpx;
  margin: 26rpx 0 48rpx;
}

.logo {
  width: 76rpx;
  height: 76rpx;
  border-radius: 24rpx;
}

.brand-name {
  color: #07111f;
  font-size: 42rpx;
  font-weight: 900;
}

.panel {
  padding: 42rpx 32rpx;
  border: 2rpx solid rgba(15, 23, 42, 0.08);
  border-radius: 36rpx;
  background: rgba(255, 255, 255, 0.94);
  box-shadow: 0 24rpx 70rpx rgba(15, 23, 42, 0.1);
}

.header {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12rpx;
  margin-bottom: 34rpx;
}

.title {
  color: #07111f;
  font-size: 42rpx;
  font-weight: 900;
}

.subtitle {
  color: #64748b;
  font-size: 28rpx;
}

.tabs {
  display: flex;
  gap: 8rpx;
  padding: 8rpx;
  margin-bottom: 32rpx;
  border-radius: 24rpx;
  background: #eef2f7;
}

.tab {
  flex: 1;
  height: 72rpx;
  border-radius: 18rpx;
  color: #64748b;
  font-size: 28rpx;
  font-weight: 800;
}

.tab.active {
  color: #008c7c;
  background: #ffffff;
  box-shadow: 0 8rpx 24rpx rgba(15, 23, 42, 0.08);
}

.form {
  display: flex;
  flex-direction: column;
  gap: 24rpx;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 10rpx;
}

.input {
  width: 100%;
  height: 92rpx;
  padding: 0 26rpx;
  border: 2rpx solid rgba(15, 23, 42, 0.1);
  border-radius: 24rpx;
  color: #07111f;
  background: #ffffff;
  font-size: 30rpx;
}

.error {
  color: #dc2626;
  font-size: 24rpx;
}

.code-row {
  display: flex;
  gap: 16rpx;
}

.code-input {
  flex: 1;
}

.code-btn {
  width: 190rpx;
  height: 92rpx;
  border-radius: 24rpx;
  color: #008c7c;
  background: rgba(0, 216, 191, 0.12);
  font-size: 26rpx;
  font-weight: 800;
}

.code-btn[disabled],
.submit[disabled] {
  opacity: 0.55;
}

.form-tools {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 54rpx;
}

.remember {
  display: flex;
  align-items: center;
  gap: 8rpx;
  color: #475569;
  font-size: 26rpx;
}

.plain-link {
  color: #7b61ff;
  font-size: 26rpx;
  font-weight: 700;
}

.submit {
  height: 92rpx;
  border-radius: 46rpx;
  color: #041311;
  background: #00d8bf;
  font-size: 32rpx;
  font-weight: 900;
  box-shadow: 0 18rpx 42rpx rgba(0, 191, 168, 0.22);
}

.divider {
  display: flex;
  align-items: center;
  gap: 18rpx;
  margin: 34rpx 0 26rpx;
  color: #94a3b8;
  font-size: 24rpx;
}

.line {
  flex: 1;
  height: 2rpx;
  background: rgba(15, 23, 42, 0.08);
}

.social-row {
  display: flex;
  justify-content: center;
  gap: 24rpx;
  margin-bottom: 28rpx;
}

.social {
  width: 84rpx;
  height: 84rpx;
  border: 2rpx solid rgba(15, 23, 42, 0.1);
  border-radius: 42rpx;
  color: #008c7c;
  background: #ffffff;
  font-size: 30rpx;
  font-weight: 900;
}

.secondary-actions {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 22rpx;
}

.guest-link {
  color: #64748b;
  font-size: 27rpx;
  font-weight: 700;
}
</style>
