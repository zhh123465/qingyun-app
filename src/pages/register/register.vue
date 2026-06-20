<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from "vue";
import { checkEmailExists, register, sendEmailCode } from "@/api/auth";
import { validateEmail, validatePassword } from "@/utils/authValidation";

const email = ref("");
const password = ref("");
const confirmPassword = ref("");
const nickname = ref("");
const studentNo = ref("");
const emailCode = ref("");
const loading = ref(false);
const codeLoading = ref(false);
const codeCountdown = ref(0);
let timer: ReturnType<typeof setInterval> | undefined;

const canSubmit = computed(
  () =>
    email.value.trim() &&
    password.value &&
    confirmPassword.value &&
    nickname.value.trim() &&
    emailCode.value.trim(),
);

function showToast(title: string) {
  uni.showToast({ title, icon: "none" });
}

function validateForm() {
  const emailError = validateEmail(email.value);
  if (emailError) return emailError;
  const passwordError = validatePassword(password.value);
  if (passwordError) return passwordError;
  if (password.value !== confirmPassword.value) return "两次输入的密码不一致";
  if (!nickname.value.trim()) return "请输入昵称";
  if (!emailCode.value.trim()) return "请输入邮箱验证码";
  return "";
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
    const exists = await checkEmailExists(email.value.trim());
    if (exists) {
      showToast("该邮箱已注册，请直接登录");
      return;
    }
    await sendEmailCode(email.value.trim(), "REGISTER");
    showToast("验证码已发送");
    startCountdown();
  } catch (error) {
    showToast(error instanceof Error ? error.message : "验证码发送失败");
  } finally {
    codeLoading.value = false;
  }
}

async function submitRegister() {
  const error = validateForm();
  if (error) {
    showToast(error);
    return;
  }

  loading.value = true;
  try {
    await register({
      email: email.value.trim(),
      password: password.value,
      emailCode: emailCode.value.trim(),
      nickname: nickname.value.trim(),
      studentNo: studentNo.value.trim() || undefined,
    });
    uni.showToast({ title: "注册成功", icon: "success" });
    setTimeout(() => {
      uni.reLaunch({ url: `/pages/login/login?email=${encodeURIComponent(email.value.trim())}` });
    }, 500);
  } catch (error) {
    showToast(error instanceof Error ? error.message : "注册失败");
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
      <text class="top-title">注册账号</text>
      <view class="spacer" />
    </view>

    <view class="form-card">
      <input v-model="email" type="text" placeholder="邮箱" />
      <view class="code-row">
        <input v-model="emailCode" type="number" placeholder="验证码" />
        <button :disabled="codeLoading || codeCountdown > 0" @tap="sendCode">
          {{ codeCountdown > 0 ? `${codeCountdown}s` : codeLoading ? "发送中" : "获取验证码" }}
        </button>
      </view>
      <input v-model="nickname" type="text" placeholder="昵称" />
      <input v-model="studentNo" type="text" placeholder="学号（选填）" />
      <input v-model="password" password placeholder="密码" />
      <input v-model="confirmPassword" password placeholder="确认密码" />
      <button class="submit" :disabled="loading || !canSubmit" @tap="submitRegister">
        {{ loading ? "注册中..." : "注册" }}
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
