<script setup lang="ts">
import { computed } from "vue";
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

const statusBarHeight = (() => {
  try {
    return uni.getSystemInfoSync().statusBarHeight || 0;
  } catch {
    return 0;
  }
})();

const topbarStyle = computed(() => ({
  paddingTop: `${statusBarHeight}px`,
  height: `${statusBarHeight + 56}px`,
}));
</script>

<template>
  <view class="app-topbar" :style="topbarStyle">
    <button class="top-icon" @tap="goHome" aria-label="home">
      <AppIcon name="home" :size="18" color="#0058bc" />
    </button>
    <text class="top-title">{{ title }}</text>
    <button v-if="showMenu" class="top-icon" aria-label="menu">
      <AppIcon name="more" :size="18" color="#414755" />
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
  min-height: 56px;
  padding-right: 100px;
  padding-left: 16px;
  background: rgba(255, 255, 255, 0.8);
  backdrop-filter: blur(24rpx);
  box-shadow: 0 1rpx 0 rgba(227, 226, 231, 0.42);
}

.top-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: 999rpx;
}

.placeholder {
  opacity: 0;
}

.top-title {
  flex: 1;
  min-width: 0;
  padding: 0 12px;
  overflow: hidden;
  color: #0058bc;
  font-size: 20px;
  font-weight: 800;
  line-height: 26px;
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
