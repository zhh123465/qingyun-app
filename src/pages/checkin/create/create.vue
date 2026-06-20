<script setup lang="ts">
import { ref } from "vue";
import { createChallenge } from "@/api/checkin";

const name = ref("");
const description = ref("");
const rule = ref("");
const startDate = ref("");
const endDate = ref("");
const submitting = ref(false);

function showToast(title: string) {
  uni.showToast({ title, icon: "none" });
}

function today() {
  const date = new Date();
  return `${date.getFullYear()}-${`${date.getMonth() + 1}`.padStart(2, "0")}-${`${date.getDate()}`.padStart(2, "0")}`;
}

async function submitCreate() {
  if (!name.value.trim()) return showToast("请输入挑战名称");
  if (!startDate.value || !endDate.value) return showToast("请选择开始和结束日期");
  if (startDate.value > endDate.value) return showToast("结束日期不能早于开始日期");
  submitting.value = true;
  try {
    const challenge = await createChallenge({
      name: name.value.trim(),
      description: description.value.trim() || undefined,
      rule: rule.value.trim() || undefined,
      startDate: startDate.value,
      endDate: endDate.value,
    });
    uni.showToast({ title: "创建成功", icon: "success" });
    setTimeout(() => {
      uni.redirectTo({ url: `/pages/checkin/detail/detail?id=${challenge.id}` });
    }, 450);
  } catch (error) {
    showToast(error instanceof Error ? error.message : "创建失败");
  } finally {
    submitting.value = false;
  }
}

function goBack() {
  const pages = getCurrentPages();
  if (pages.length > 1) uni.navigateBack();
  else uni.reLaunch({ url: "/pages/checkin/checkin" });
}
</script>

<template>
  <view class="page">
    <view class="topbar">
      <button class="nav-btn" @tap="goBack">返回</button>
      <text class="top-title">创建打卡</text>
      <view class="spacer" />
    </view>

    <view class="form-card">
      <input v-model="name" placeholder="挑战名称" />
      <textarea v-model="description" placeholder="挑战说明" maxlength="500" />
      <textarea v-model="rule" placeholder="打卡规则（选填）" maxlength="500" />
      <picker mode="date" :value="startDate || today()" @change="startDate = String($event.detail.value)">
        <view class="picker-row">{{ startDate || "选择开始日期" }}</view>
      </picker>
      <picker mode="date" :value="endDate || startDate || today()" @change="endDate = String($event.detail.value)">
        <view class="picker-row">{{ endDate || "选择结束日期" }}</view>
      </picker>
      <button class="submit" :loading="submitting" @tap="submitCreate">{{ submitting ? "创建中..." : "创建挑战" }}</button>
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
}
input,
textarea,
.picker-row {
  box-sizing: border-box;
  width: 100%;
  border-radius: 22rpx;
  background: #f6f8fb;
  color: #07111f;
  font-size: 28rpx;
}
input,
.picker-row {
  height: 86rpx;
  padding: 0 22rpx;
  line-height: 86rpx;
}
textarea {
  height: 160rpx;
  padding: 20rpx 22rpx;
}
.submit {
  height: 88rpx;
  border-radius: 44rpx;
  color: #041311;
  background: #00d8bf;
  font-size: 31rpx;
  font-weight: 900;
}
</style>
