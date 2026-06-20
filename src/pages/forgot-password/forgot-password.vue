<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from "vue";
import { forgotPassword, resetPassword, sendEmailCode } from "@/api/auth";
import { validateEmail, validatePassword } from "@/utils/authValidation";

const email = ref("");
const emailCode = ref("");
const newPassword = ref("");
const confirmPassword = ref("");
const loading = ref(false);
const codeLoading = ref(false);
const codeCountdown = ref(0);
let timer: ReturnType<typeof setInterval> | undefined;

const canSubmit = computed(() => email.value.trim() && emailCode.value.trim() && newPassword.value && confirmPassword.value);

function showToast(title: string) {
  uni.showToast({ title, icon: "none" });
}

function startCountdown() {
  codeCountdown.value = 60;
  if (timer) clearInterval(timer);
  timer = setInterval(() => {
    codeCountdown.value -= 1;
    if (codeCountdown.value <= 0 && timer) {
      clearInterval(timer);
      timer = undefined;
    }
  }, 1000);
}

async function sendCode() {
  const emailError = validateEmail(email.value);
  if (emailError) {
    showToast(emailError);
    return;
  }
  codeLoading.value = true;
  try {
    await forgotPassword(email.value.trim()).catch(() => undefined);
    await sendEmailCode(email.value.trim(), "RESET_PASSWORD");
    showToast("验证码已发送");
    startCountdown();
  } catch (error) {
    showToast(error instanceof Error ? error.message : "验证码发送失败");
  } finally {
    codeLoading.value = false;
  }
}

async function submitReset() {
  const emailError = validateEmail(email.value);
  if (emailError) return showToast(emailError);
  const passwordError = validatePassword(newPassword.value);
  if (passwordError) return showToast(passwordError);
  if (newPassword.value !== confirmPassword.value) return showToast("两次输入的密码不一致");
  if (!emailCode.value.trim()) return showToast("请输入邮箱验证码");

  loading.value = true;
  try {
    await resetPassword(email.value.trim(), emailCode.value.trim(), newPassword.value);
    uni.showToast({ title: "密码已重置", icon: "success" });
    setTimeout(() => {
      uni.reLaunch({ url: "/pages/login/login" });
    }, 500);
  } catch (error) {
    showToast(error instanceof Error ? error.message : "重置失败");
  } finally {
    loading.value = false;
  }
}

function goLogin() {
  uni.reLaunch({ url: "/pages/login/login" });
}

onBeforeUnmount(() => {
  if (timer) clearInterval(timer);
});
</script>

<template>
  <view class="page">
    <view class="topbar">
      <button class="nav-btn" @tap="goLogin">登录</button>
      <text class="top-title">找回密码</text>
      <view class="spacer" />
    </view>

    <view class="form-card">
      <input v-model="email" type="text" placeholder="注册邮箱" />
      <view class="code-row">
        <input v-model="emailCode" type="number" placeholder="验证码" />
        <button :disabled="codeLoading || codeCountdown > 0" @tap="sendCode">
          {{ codeCountdown > 0 ? `${codeCountdown}s` : codeLoading ? "发送中" : "获取验证码" }}
        </button>
      </view>
      <input v-model="newPassword" password placeholder="新密码" />
      <input v-model="confirmPassword" password placeholder="确认新密码" />
      <button class="submit" :disabled="loading || !canSubmit" @tap="submitReset">
        {{ loading ? "提交中..." : "重置密码" }}
      </button>
    </view>
  </view>
</template>

<style scoped>
.page {
  min-height: 100vh;
  padding: 28rpx 28rpx 72rpx;
  background: #f6f8fb;
}
.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 28rpx;
}
.nav-btn,
.spacer {
  width: 110rpx;
}
.nav-btn {
  height: 62rpx;
  border-radius: 31rpx;
  color: #008c7c;
  background: rgba(0, 216, 191, 0.12);
  font-size: 26rpx;
  font-weight: 800;
}
.top-title {
  color: #07111f;
  font-size: 36rpx;
  font-weight: 900;
}
.form-card {
  display: flex;
  flex-direction: column;
  gap: 18rpx;
  padding: 30rpx;
  border: 2rpx solid rgba(15, 23, 42, 0.08);
  border-radius: 30rpx;
  background: #ffffff;
  box-shadow: 0 18rpx 46rpx rgba(15, 23, 42, 0.06);
}
input {
  box-sizing: border-box;
  width: 100%;
  height: 86rpx;
  padding: 0 22rpx;
  border-radius: 22rpx;
  background: #f6f8fb;
  color: #07111f;
  font-size: 28rpx;
}
.code-row {
  display: flex;
  gap: 14rpx;
}
.code-row input {
  flex: 1;
}
.code-row button {
  width: 190rpx;
  height: 86rpx;
  border-radius: 22rpx;
  color: #008c7c;
  background: rgba(0, 216, 191, 0.12);
  font-size: 25rpx;
  font-weight: 800;
}
.submit {
  height: 88rpx;
  border-radius: 44rpx;
  color: #041311;
  background: #00d8bf;
  font-size: 31rpx;
  font-weight: 900;
}
button[disabled] {
  opacity: 0.55;
}
</style>
