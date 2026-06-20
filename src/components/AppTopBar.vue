<script setup lang="ts">
import AppIcon from "./AppIcon.vue";

const props = withDefaults(
  defineProps<{
    title: string;
    homeTarget?: string;
    showMenu?: boolean;
  }>(),
  {
    homeTarget: "/pages/square/square",
    showMenu: true,
  },
);

function goHome() {
  uni.reLaunch({ url: props.homeTarget });
}
</script>

<template>
  <view class="app-topbar">
    <button class="top-icon" @tap="goHome" aria-label="home">
      <AppIcon name="home" :size="29" color="#005bc8" />
    </button>
    <text class="top-title">{{ title }}</text>
    <button v-if="showMenu" class="top-icon" aria-label="menu">
      <AppIcon name="more" :size="28" color="#005bc8" />
    </button>
    <view v-else class="top-icon placeholder" />
  </view>
</template>

<style scoped>
.app-topbar {
  position: sticky;
  top: 0;
  z-index: 20;
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 102rpx;
  padding: 0 44rpx;
  background: #ffffff;
}

.top-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 58rpx;
  height: 58rpx;
}

.placeholder {
  opacity: 0;
}

.top-title {
  flex: 1;
  color: #005bc8;
  font-size: 34rpx;
  font-weight: 900;
  line-height: 1;
  text-align: center;
}
</style>
