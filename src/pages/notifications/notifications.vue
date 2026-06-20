<script setup lang="ts">
import { ref } from "vue";
import { onLoad, onPullDownRefresh, onReachBottom } from "@dcloudio/uni-app";
import { getNotifications, markAllNotificationsRead, markNotificationRead } from "@/api/notifications";
import type { NotificationVO } from "@/types/notification";

const notifications = ref<NotificationVO[]>([]);
const loading = ref(false);
const hasMore = ref(true);

function formatTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "刚刚";
  return `${date.getMonth() + 1}-${date.getDate()} ${`${date.getHours()}`.padStart(2, "0")}:${`${date.getMinutes()}`.padStart(2, "0")}`;
}

async function loadNotifications(reset = false) {
  if (loading.value) return;
  loading.value = true;
  try {
    const last = notifications.value[notifications.value.length - 1];
    const list = await getNotifications(reset ? undefined : last?.id, 20);
    notifications.value = reset ? list : [...notifications.value, ...list];
    hasMore.value = list.length >= 20;
  } catch (error) {
    uni.showToast({ title: error instanceof Error ? error.message : "通知加载失败", icon: "none" });
  } finally {
    loading.value = false;
    uni.stopPullDownRefresh();
  }
}

async function readOne(item: NotificationVO) {
  if (item.isRead) return;
  try {
    await markNotificationRead(item.id);
    item.isRead = true;
  } catch (error) {
    uni.showToast({ title: error instanceof Error ? error.message : "操作失败", icon: "none" });
  }
}

async function readAll() {
  try {
    await markAllNotificationsRead();
    notifications.value = notifications.value.map((item) => ({ ...item, isRead: true }));
    uni.showToast({ title: "已全部已读", icon: "success" });
  } catch (error) {
    uni.showToast({ title: error instanceof Error ? error.message : "操作失败", icon: "none" });
  }
}

function goSquare() {
  uni.reLaunch({ url: "/pages/square/square" });
}

onLoad(() => {
  void loadNotifications(true);
});

onPullDownRefresh(() => {
  hasMore.value = true;
  void loadNotifications(true);
});

onReachBottom(() => {
  if (hasMore.value) void loadNotifications(false);
});
</script>

<template>
  <view class="page">
    <view class="topbar">
      <view>
        <text class="eyebrow">Notifications</text>
        <text class="title">通知</text>
      </view>
      <button class="nav-btn" @tap="goSquare">广场</button>
    </view>

    <button class="read-all" @tap="readAll">全部已读</button>

    <view v-if="notifications.length === 0 && !loading" class="empty-card">
      <text class="empty-title">暂无通知</text>
      <text class="empty-text">新的互动、系统消息会显示在这里。</text>
    </view>

    <view class="list">
      <view
        v-for="item in notifications"
        :key="item.id"
        class="notice-card"
        :class="{ unread: !item.isRead }"
        @tap="readOne(item)"
      >
        <view class="notice-head">
          <text class="notice-title">{{ item.title || item.type }}</text>
          <text class="time">{{ formatTime(item.createdAt) }}</text>
        </view>
        <text class="content">{{ item.content }}</text>
        <text v-if="item.sender" class="sender">来自 {{ item.sender.nickname }}</text>
      </view>
    </view>

    <view v-if="loading" class="state-text">加载中...</view>
    <view v-else-if="!hasMore && notifications.length > 0" class="state-text">已经到底了</view>
  </view>
</template>

<style scoped>
.page {
  min-height: 100vh;
  padding: 34rpx 28rpx 70rpx;
  background: #f6f8fb;
}

.topbar,
.notice-head {
  display: flex;
  align-items: center;
}

.topbar {
  justify-content: space-between;
  margin-bottom: 22rpx;
}

.eyebrow,
.title,
.notice-title,
.content,
.sender,
.empty-title,
.empty-text {
  display: block;
}

.eyebrow {
  color: #00a692;
  font-size: 24rpx;
  font-weight: 800;
}

.title {
  margin-top: 8rpx;
  color: #07111f;
  font-size: 46rpx;
  font-weight: 900;
}

.nav-btn,
.read-all {
  border-radius: 28rpx;
  color: #008c7c;
  background: rgba(0, 216, 191, 0.12);
  font-size: 26rpx;
  font-weight: 800;
}

.nav-btn {
  height: 66rpx;
  padding: 0 24rpx;
}

.read-all {
  height: 76rpx;
  margin-bottom: 22rpx;
}

.list {
  display: flex;
  flex-direction: column;
  gap: 18rpx;
}

.notice-card,
.empty-card {
  padding: 28rpx;
  border: 2rpx solid rgba(15, 23, 42, 0.08);
  border-radius: 30rpx;
  background: #ffffff;
  box-shadow: 0 18rpx 46rpx rgba(15, 23, 42, 0.06);
}

.notice-card.unread {
  border-color: rgba(0, 166, 146, 0.32);
}

.notice-head {
  justify-content: space-between;
  gap: 18rpx;
}

.notice-title {
  flex: 1;
  color: #07111f;
  font-size: 30rpx;
  font-weight: 900;
}

.time,
.sender,
.empty-text {
  color: #7b8aa0;
  font-size: 24rpx;
}

.content {
  margin-top: 14rpx;
  color: #526174;
  font-size: 27rpx;
  line-height: 1.65;
}

.sender {
  margin-top: 12rpx;
}

.empty-title {
  color: #07111f;
  font-size: 30rpx;
  font-weight: 900;
}

.empty-text {
  margin-top: 8rpx;
}

.state-text {
  padding: 30rpx 0;
  color: #7b8aa0;
  font-size: 26rpx;
  text-align: center;
}
</style>
