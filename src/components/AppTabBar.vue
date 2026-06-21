<script setup lang="ts">
import AppIcon from "./AppIcon.vue";

const props = defineProps<{
  active: "square" | "spaces" | "ai" | "messages" | "profile";
}>();

interface TabItem {
  key: "square" | "spaces" | "ai" | "messages" | "profile";
  label: string;
  icon: string;
  url: string;
  badge?: boolean;
}

const tabs: TabItem[] = [
  { key: "square", label: "广场", icon: "grid", url: "/pages/square/square" },
  { key: "spaces", label: "学习圈", icon: "users", url: "/pages/spaces/spaces" },
  { key: "ai", label: "AI 助手", icon: "bot", url: "/pages/ai/ai" },
  { key: "messages", label: "消息", icon: "message", url: "/pages/messages/messages", badge: true },
  { key: "profile", label: "个人", icon: "profile", url: "/pages/profile/profile" },
];

function switchTab(url: string, key: string) {
  if (props.active === key) return;
  uni.reLaunch({ url });
}
</script>

<template>
  <view class="tabbar">
    <button
      v-for="item in tabs"
      :key="item.key"
      class="tab-item"
      :class="{ active: active === item.key }"
      @tap="switchTab(item.url, item.key)"
    >
      <view class="icon-wrap">
        <AppIcon :name="item.icon" :active="active === item.key" :size="29" />
        <view v-if="item.badge" class="badge" />
      </view>
      <text>{{ item.label }}</text>
    </button>
  </view>
</template>

<style scoped>
.tabbar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 30;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 21rpx;
  height: calc(128rpx + env(safe-area-inset-bottom));
  padding: 0 27rpx env(safe-area-inset-bottom);
  background: rgba(255, 255, 255, 0.8);
  backdrop-filter: blur(24rpx);
  box-shadow: 0 -2rpx 20rpx rgba(0, 0, 0, 0.05);
}

.tab-item {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 5rpx;
  width: 128rpx;
  height: 96rpx;
  flex: 0 0 128rpx;
  border-radius: 96rpx;
  color: #414755;
  font-size: 20rpx;
  font-weight: 600;
  letter-spacing: 1rpx;
}

.tab-item.active {
  color: #0058bc;
  background-color: rgba(216, 226, 255, 0.3) !important;
}

.icon-wrap {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
}

.badge {
  position: absolute;
  top: -8rpx;
  right: -12rpx;
  width: 16rpx;
  height: 16rpx;
  border: 3rpx solid #ffffff;
  border-radius: 50%;
  background: #ba1a1a;
}
</style>
