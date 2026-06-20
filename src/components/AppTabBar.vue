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
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  height: calc(118rpx + env(safe-area-inset-bottom));
  padding: 14rpx 18rpx calc(18rpx + env(safe-area-inset-bottom));
  border-top: 1rpx solid rgba(19, 29, 46, 0.05);
  background: rgba(255, 255, 255, 0.96);
  box-shadow: 0 -14rpx 34rpx rgba(28, 38, 58, 0.05);
}

.tab-item {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6rpx;
  min-width: 0;
  height: 86rpx;
  border-radius: 44rpx;
  color: #283447;
  font-size: 21rpx;
  font-weight: 800;
  letter-spacing: 0;
}

.tab-item.active {
  color: #005bc8;
  background: #eef3ff;
}

.icon-wrap {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
}

.badge {
  position: absolute;
  top: -2rpx;
  right: -8rpx;
  width: 13rpx;
  height: 13rpx;
  border: 2rpx solid #ffffff;
  border-radius: 50%;
  background: #c81722;
}
</style>
