<script setup lang="ts">
import { ref } from "vue";
import { onLoad, onPullDownRefresh, onReachBottom } from "@dcloudio/uni-app";
import { getUserFollowers, getUserFollowing } from "@/api/follows";
import type { UserVO } from "@/types/user";

const userId = ref<number | null>(null);
const type = ref<"followers" | "following">("followers");
const users = ref<UserVO[]>([]);
const loading = ref(false);
const hasMore = ref(true);

const titleText = () => (type.value === "followers" ? "粉丝" : "关注");

async function loadUsers(reset = false) {
  if (!userId.value || loading.value) return;
  loading.value = true;
  try {
    const last = users.value[users.value.length - 1];
    const list =
      type.value === "followers"
        ? await getUserFollowers(userId.value, reset ? undefined : last?.id, 20)
        : await getUserFollowing(userId.value, reset ? undefined : last?.id, 20);
    users.value = reset ? list : [...users.value, ...list];
    hasMore.value = list.length >= 20;
  } catch (error) {
    uni.showToast({ title: error instanceof Error ? error.message : "列表加载失败", icon: "none" });
  } finally {
    loading.value = false;
    uni.stopPullDownRefresh();
  }
}

function openUser(item: UserVO) {
  uni.navigateTo({ url: `/pages/user/user?id=${item.id}` });
}

function goBack() {
  const pages = getCurrentPages();
  if (pages.length > 1) {
    uni.navigateBack();
  } else if (userId.value) {
    uni.reLaunch({ url: `/pages/user/user?id=${userId.value}` });
  } else {
    uni.reLaunch({ url: "/pages/square/square" });
  }
}

onLoad((query) => {
  const id = Number(query?.id);
  const rawType = String(query?.type || "followers");
  if (!Number.isFinite(id) || id <= 0) {
    uni.showToast({ title: "用户参数错误", icon: "none" });
    return;
  }
  userId.value = id;
  type.value = rawType === "following" ? "following" : "followers";
  void loadUsers(true);
});

onPullDownRefresh(() => {
  hasMore.value = true;
  void loadUsers(true);
});

onReachBottom(() => {
  if (hasMore.value) void loadUsers(false);
});
</script>

<template>
  <view class="page">
    <view class="topbar">
      <button class="nav-btn" @tap="goBack">返回</button>
      <text class="top-title">{{ titleText() }}</text>
      <view class="spacer" />
    </view>

    <view v-if="users.length === 0 && !loading" class="empty-card">暂无{{ titleText() }}</view>

    <view class="list">
      <view v-for="item in users" :key="item.id" class="user-card" @tap="openUser(item)">
        <view class="avatar">
          <image v-if="item.avatarUrl" :src="item.avatarUrl" mode="aspectFill" />
          <text v-else>{{ item.nickname?.slice(0, 1) || "青" }}</text>
        </view>
        <view class="main">
          <text class="name">{{ item.nickname }}</text>
          <text class="meta">{{ [item.college, item.major, item.grade].filter(Boolean).join(" / ") || "校园资料待完善" }}</text>
          <text class="bio">{{ item.bio || "还没有填写个人简介。" }}</text>
        </view>
      </view>
    </view>

    <view v-if="loading" class="state-text">加载中...</view>
    <view v-else-if="!hasMore && users.length > 0" class="state-text">已经到底了</view>
  </view>
</template>

<style scoped>
.page {
  min-height: 100vh;
  padding: 28rpx 28rpx 72rpx;
  background: #f6f8fb;
}

.topbar,
.user-card {
  display: flex;
  align-items: center;
}

.topbar {
  justify-content: space-between;
  margin-bottom: 24rpx;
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
  font-size: 34rpx;
  font-weight: 900;
}

.list {
  display: flex;
  flex-direction: column;
  gap: 18rpx;
}

.user-card,
.empty-card {
  padding: 24rpx;
  border: 2rpx solid rgba(15, 23, 42, 0.08);
  border-radius: 30rpx;
  background: #ffffff;
  box-shadow: 0 18rpx 46rpx rgba(15, 23, 42, 0.06);
}

.user-card {
  gap: 18rpx;
}

.avatar {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 84rpx;
  height: 84rpx;
  border-radius: 32rpx;
  color: #008c7c;
  background: rgba(0, 216, 191, 0.14);
  font-size: 32rpx;
  font-weight: 900;
  overflow: hidden;
}

.avatar image {
  width: 100%;
  height: 100%;
}

.main {
  flex: 1;
  min-width: 0;
}

.name,
.meta,
.bio {
  display: block;
}

.name {
  color: #07111f;
  font-size: 30rpx;
  font-weight: 900;
}

.meta {
  margin-top: 6rpx;
  color: #7b8aa0;
  font-size: 24rpx;
}

.bio {
  margin-top: 10rpx;
  color: #526174;
  font-size: 25rpx;
  line-height: 1.5;
}

.empty-card,
.state-text {
  color: #7b8aa0;
  font-size: 27rpx;
  text-align: center;
}

.state-text {
  padding: 30rpx 0;
}
</style>
