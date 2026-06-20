<script setup lang="ts">
import { ref } from "vue";
import { createSpace } from "@/api/spaces";

const name = ref("");
const description = ref("");
const category = ref<"INTEREST" | "CLASS" | "PROJECT">("INTEREST");
const visibility = ref<"PUBLIC" | "REVIEW" | "PRIVATE">("PUBLIC");
const submitting = ref(false);

const categories = [
  { key: "INTEREST", label: "兴趣" },
  { key: "CLASS", label: "课程" },
  { key: "PROJECT", label: "项目" },
] as const;

const visibilityOptions = [
  { key: "PUBLIC", label: "公开" },
  { key: "REVIEW", label: "需审核" },
  { key: "PRIVATE", label: "私密" },
] as const;

function showToast(title: string) {
  uni.showToast({ title, icon: "none" });
}

async function submitCreate() {
  if (!name.value.trim()) return showToast("请输入学习圈名称");
  if (name.value.trim().length > 60) return showToast("名称不能超过 60 个字");
  if (description.value.trim().length > 500) return showToast("简介不能超过 500 个字");

  submitting.value = true;
  try {
    const space = await createSpace({
      name: name.value.trim(),
      description: description.value.trim() || undefined,
      category: category.value,
      visibility: visibility.value,
    });
    uni.showToast({ title: "创建成功", icon: "success" });
    setTimeout(() => {
      uni.redirectTo({ url: `/pages/spaces/detail/detail?id=${space.id}` });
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
  else uni.reLaunch({ url: "/pages/spaces/spaces" });
}
</script>

<template>
  <view class="page">
    <view class="topbar">
      <button class="nav-btn" @tap="goBack">返回</button>
      <text class="top-title">创建学习圈</text>
      <view class="spacer" />
    </view>

    <view class="form-card">
      <input v-model="name" placeholder="学习圈名称" />
      <textarea v-model="description" placeholder="简介、目标或入圈说明" maxlength="500" />

      <text class="label">分类</text>
      <view class="segmented">
        <button v-for="item in categories" :key="item.key" :class="{ active: category === item.key }" @tap="category = item.key">
          {{ item.label }}
        </button>
      </view>

      <text class="label">可见性</text>
      <view class="segmented">
        <button
          v-for="item in visibilityOptions"
          :key="item.key"
          :class="{ active: visibility === item.key }"
          @tap="visibility = item.key"
        >
          {{ item.label }}
        </button>
      </view>

      <button class="submit" :loading="submitting" @tap="submitCreate">{{ submitting ? "创建中..." : "创建" }}</button>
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
textarea {
  box-sizing: border-box;
  width: 100%;
  padding: 0 22rpx;
  border-radius: 22rpx;
  background: #f6f8fb;
  color: #07111f;
  font-size: 28rpx;
}
input {
  height: 86rpx;
}
textarea {
  height: 180rpx;
  padding-top: 20rpx;
}
.label {
  color: #07111f;
  font-size: 28rpx;
  font-weight: 900;
}
.segmented {
  display: flex;
  gap: 12rpx;
}
.segmented button {
  flex: 1;
  height: 72rpx;
  border-radius: 22rpx;
  color: #64748b;
  background: #eef2f7;
  font-size: 26rpx;
  font-weight: 800;
}
.segmented button.active {
  color: #041311;
  background: #00d8bf;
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
