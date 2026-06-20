<script setup lang="ts">
import { computed, ref } from "vue";
import { onLoad, onPullDownRefresh } from "@dcloudio/uni-app";
import AppIcon from "@/components/AppIcon.vue";
import AppTabBar from "@/components/AppTabBar.vue";
import AppTopBar from "@/components/AppTopBar.vue";
import { getNotifications, markAllNotificationsRead, markNotificationRead } from "@/api/notifications";
import { getConversation, listConversations, markAllMessagesRead, markConversationRead, sendMessage } from "@/api/messages";
import { useAuthStore } from "@/stores/auth";
import type { MessageVO, MessageUser } from "@/types/message";
import type { NotificationVO } from "@/types/notification";

const authStore = useAuthStore();
const conversations = ref<MessageVO[]>([]);
const notifications = ref<NotificationVO[]>([]);
const currentPeer = ref<MessageUser | null>(null);
const messages = ref<MessageVO[]>([]);
const draft = ref("");
const activeSegment = ref<"private" | "notice">("private");
const loading = ref(false);
const notificationLoading = ref(false);
const messageLoading = ref(false);
const sending = ref(false);

const isGuest = computed(() => authStore.user?.role === "GUEST" || authStore.token === "GUEST_TOKEN");
const hasUnreadMessages = computed(() => conversations.value.some((item) => !item.isRead && item.senderId !== authStore.user?.id));
const hasUnreadNotifications = computed(() => notifications.value.some((item) => !item.isRead));

function formatTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "刚刚";
  const diff = Date.now() - date.getTime();
  const day = 24 * 60 * 60 * 1000;
  if (diff < day) {
    return `${`${date.getHours()}`.padStart(2, "0")}:${`${date.getMinutes()}`.padStart(2, "0")}`;
  }
  if (diff < day * 2) return "Yesterday";
  return `${date.getMonth() + 1}/${date.getDate()}`;
}

function peerOf(message: MessageVO): MessageUser | null {
  if (message.senderId === authStore.user?.id) return message.receiver;
  return message.sender;
}

async function loadConversations() {
  if (isGuest.value) {
    conversations.value = [];
    uni.stopPullDownRefresh();
    return;
  }

  loading.value = true;
  try {
    conversations.value = await listConversations();
  } catch (error) {
    uni.showToast({ title: error instanceof Error ? error.message : "消息加载失败", icon: "none" });
  } finally {
    loading.value = false;
    uni.stopPullDownRefresh();
  }
}

async function loadNotifications() {
  if (isGuest.value) {
    notifications.value = [];
    return;
  }

  notificationLoading.value = true;
  try {
    notifications.value = await getNotifications(undefined, 20);
  } catch (error) {
    uni.showToast({ title: error instanceof Error ? error.message : "通知加载失败", icon: "none" });
  } finally {
    notificationLoading.value = false;
  }
}

async function openConversation(message: MessageVO) {
  const peer = peerOf(message);
  if (!peer) return;
  currentPeer.value = peer;
  messageLoading.value = true;
  try {
    const list = await getConversation(peer.id);
    messages.value = list.reverse();
    await markConversationRead(peer.id);
    conversations.value = conversations.value.map((item) => (peerOf(item)?.id === peer.id ? { ...item, isRead: true } : item));
  } catch (error) {
    uni.showToast({ title: error instanceof Error ? error.message : "会话加载失败", icon: "none" });
  } finally {
    messageLoading.value = false;
  }
}

async function openNotification(item: NotificationVO) {
  if (!item.isRead) {
    try {
      await markNotificationRead(item.id);
      item.isRead = true;
    } catch (error) {
      uni.showToast({ title: error instanceof Error ? error.message : "操作失败", icon: "none" });
    }
  }
  if (item.redirectUrl) uni.navigateTo({ url: item.redirectUrl });
}

async function sendCurrentMessage() {
  const content = draft.value.trim();
  if (!currentPeer.value || !content) return;
  sending.value = true;
  try {
    const message = await sendMessage(currentPeer.value.id, content);
    messages.value = [...messages.value, message];
    draft.value = "";
  } catch (error) {
    uni.showToast({ title: error instanceof Error ? error.message : "发送失败", icon: "none" });
  } finally {
    sending.value = false;
  }
}

async function readAll() {
  try {
    if (activeSegment.value === "private") {
      await markAllMessagesRead();
      conversations.value = conversations.value.map((item) => ({ ...item, isRead: true }));
    } else {
      await markAllNotificationsRead();
      notifications.value = notifications.value.map((item) => ({ ...item, isRead: true }));
    }
    uni.showToast({ title: "已全部已读", icon: "success" });
  } catch (error) {
    uni.showToast({ title: error instanceof Error ? error.message : "操作失败", icon: "none" });
  }
}

function closeConversation() {
  currentPeer.value = null;
  messages.value = [];
}

function composeMessage() {
  uni.showToast({ title: "请从用户主页发起私信", icon: "none" });
}

onLoad(() => {
  void loadConversations();
  void loadNotifications();
});

onPullDownRefresh(() => {
  void Promise.all([loadConversations(), loadNotifications()]);
});
</script>

<template>
  <view class="shell">
    <AppTopBar :title="currentPeer ? currentPeer.nickname : 'Campus Square'" home-target="/pages/square/square" />

    <view class="page" :class="{ chatting: currentPeer }">
      <template v-if="currentPeer">
        <button class="back-btn" @tap="closeConversation">返回消息</button>
        <view v-if="messageLoading" class="state-text">加载中...</view>
        <view class="message-list">
          <view v-for="item in messages" :key="item.id" class="bubble-row" :class="{ mine: item.senderId === authStore.user?.id }">
            <view class="bubble">
              <text class="bubble-text">{{ item.content }}</text>
              <text class="bubble-time">{{ formatTime(item.createdAt) }}</text>
            </view>
          </view>
        </view>
        <view class="chat-composer">
          <input v-model="draft" confirm-type="send" placeholder="输入消息" @confirm="sendCurrentMessage" />
          <button :loading="sending" @tap="sendCurrentMessage">发送</button>
        </view>
      </template>

      <template v-else>
        <view class="hero-row">
          <view>
            <text class="hero-title">消息</text>
            <text class="hero-subtitle">查看您的最新动态</text>
          </view>
          <button class="compose-btn" @tap="composeMessage">
            <AppIcon name="edit" :size="36" color="#ffffff" />
          </button>
        </view>

        <view class="segment">
          <button :class="{ active: activeSegment === 'private' }" @tap="activeSegment = 'private'">
            私信
            <view v-if="hasUnreadMessages" class="segment-dot" />
          </button>
          <button :class="{ active: activeSegment === 'notice' }" @tap="activeSegment = 'notice'">
            通知
            <view v-if="hasUnreadNotifications" class="segment-dot" />
          </button>
        </view>

        <button class="read-all" @tap="readAll">全部已读</button>

        <view v-if="isGuest" class="empty-card">
          <text class="empty-title">游客暂不可使用消息</text>
          <text class="empty-text">登录后可以查看私信和通知。</text>
        </view>

        <template v-else-if="activeSegment === 'private'">
          <view v-if="conversations.length === 0 && !loading" class="empty-card">
            <text class="empty-title">暂无私信</text>
            <text class="empty-text">和同学产生私信后，会话会出现在这里。</text>
          </view>
          <view class="conversation-list">
            <view
              v-for="item in conversations"
              :key="item.id"
              class="conversation-card"
              :class="{ unread: !item.isRead && item.senderId !== authStore.user?.id }"
              @tap="openConversation(item)"
            >
              <view class="avatar">
                <image v-if="peerOf(item)?.avatarUrl" :src="peerOf(item)?.avatarUrl || ''" mode="aspectFill" />
                <text v-else>{{ peerOf(item)?.nickname?.slice(0, 2) || "私" }}</text>
                <view v-if="!item.isRead && item.senderId !== authStore.user?.id" class="online-dot" />
              </view>
              <view class="conversation-copy">
                <view class="conversation-head">
                  <text class="name">{{ peerOf(item)?.nickname || "未知用户" }}</text>
                  <text class="time">{{ formatTime(item.createdAt) }}</text>
                </view>
                <text class="preview">{{ item.content }}</text>
              </view>
              <view v-if="!item.isRead && item.senderId !== authStore.user?.id" class="unread-dot" />
            </view>
          </view>
          <view v-if="loading" class="state-text">加载中...</view>
        </template>

        <template v-else>
          <view v-if="notifications.length === 0 && !notificationLoading" class="empty-card">
            <text class="empty-title">暂无通知</text>
            <text class="empty-text">评论、点赞和系统消息会出现在这里。</text>
          </view>
          <view class="conversation-list">
            <view
              v-for="item in notifications"
              :key="item.id"
              class="conversation-card"
              :class="{ unread: !item.isRead }"
              @tap="openNotification(item)"
            >
              <view class="avatar notice">
                <AppIcon name="message" :size="30" color="#005bc8" />
              </view>
              <view class="conversation-copy">
                <view class="conversation-head">
                  <text class="name">{{ item.title }}</text>
                  <text class="time">{{ formatTime(item.createdAt) }}</text>
                </view>
                <text class="preview">{{ item.content }}</text>
              </view>
              <view v-if="!item.isRead" class="unread-dot" />
            </view>
          </view>
          <view v-if="notificationLoading" class="state-text">加载中...</view>
        </template>
      </template>
    </view>

    <AppTabBar v-if="!currentPeer" active="messages" />
  </view>
</template>

<style scoped>
.shell {
  min-height: 100vh;
  background: #ffffff;
}

.page {
  min-height: 100vh;
  padding: 46rpx 36rpx 132rpx;
}

.page.chatting {
  padding-bottom: 170rpx;
  background: #f7f7fb;
}

.hero-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.hero-title,
.hero-subtitle,
.name,
.preview,
.time,
.empty-title,
.empty-text,
.bubble-text,
.bubble-time {
  display: block;
}

.hero-title {
  color: #0d1118;
  font-size: 56rpx;
  font-weight: 900;
}

.hero-subtitle {
  margin-top: 18rpx;
  color: #283447;
  font-size: 27rpx;
}

.compose-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 88rpx;
  height: 88rpx;
  border-radius: 50%;
  background: #0077f4;
  box-shadow: 0 18rpx 34rpx rgba(0, 91, 200, 0.22);
}

.segment {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0;
  margin: 50rpx 0 22rpx;
  padding: 6rpx;
  border-radius: 36rpx;
  background: #f0f0f6;
}

.segment button {
  position: relative;
  height: 64rpx;
  border-radius: 24rpx;
  color: #151820;
  font-size: 27rpx;
  font-weight: 600;
}

.segment button.active {
  background: #ffffff;
  box-shadow: 0 8rpx 22rpx rgba(34, 43, 68, 0.05);
}

.segment-dot {
  position: absolute;
  top: 16rpx;
  right: 30rpx;
  width: 14rpx;
  height: 14rpx;
  border-radius: 50%;
  background: #c81722;
}

.read-all {
  margin: 0 0 22rpx auto;
  color: #005bc8;
  font-size: 24rpx;
  font-weight: 800;
}

.conversation-list {
  display: flex;
  flex-direction: column;
  gap: 28rpx;
}

.conversation-card {
  position: relative;
  display: flex;
  align-items: center;
  gap: 24rpx;
  min-height: 100rpx;
}

.conversation-card.unread {
  padding: 26rpx 28rpx;
  border-radius: 62rpx;
  background: #ffffff;
  box-shadow: 0 18rpx 44rpx rgba(34, 43, 68, 0.07);
}

.avatar {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 82rpx;
  height: 82rpx;
  flex: 0 0 82rpx;
  overflow: hidden;
  border-radius: 50%;
  background: #e6e7ec;
  color: #ffffff;
  font-size: 27rpx;
  font-weight: 900;
}

.avatar.notice {
  background: #eef3ff;
}

.avatar image {
  width: 100%;
  height: 100%;
}

.online-dot {
  position: absolute;
  right: 0;
  bottom: 6rpx;
  width: 18rpx;
  height: 18rpx;
  border: 3rpx solid #ffffff;
  border-radius: 50%;
  background: #22c55e;
}

.conversation-copy {
  flex: 1;
  min-width: 0;
}

.conversation-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18rpx;
}

.name {
  overflow: hidden;
  color: #151820;
  font-size: 31rpx;
  font-weight: 500;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.time {
  color: #005bc8;
  font-size: 22rpx;
  font-weight: 600;
  white-space: nowrap;
}

.preview {
  margin-top: 8rpx;
  overflow: hidden;
  color: #151820;
  font-size: 26rpx;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.unread-dot {
  width: 16rpx;
  height: 16rpx;
  border-radius: 50%;
  background: #005bc8;
}

.empty-card {
  padding: 70rpx 30rpx;
  border-radius: 30rpx;
  background: #f7f7fb;
  text-align: center;
}

.empty-title {
  color: #0d1118;
  font-size: 30rpx;
  font-weight: 900;
}

.empty-text,
.state-text {
  margin-top: 10rpx;
  color: #737b8d;
  font-size: 25rpx;
}

.state-text {
  padding: 26rpx 0;
  text-align: center;
}

.back-btn {
  height: 60rpx;
  margin-bottom: 24rpx;
  color: #005bc8;
  font-size: 26rpx;
  font-weight: 800;
}

.message-list {
  display: flex;
  flex-direction: column;
  gap: 18rpx;
}

.bubble-row {
  display: flex;
}

.bubble-row.mine {
  justify-content: flex-end;
}

.bubble {
  max-width: 560rpx;
  padding: 20rpx 22rpx;
  border-radius: 26rpx;
  background: #ffffff;
  color: #151820;
}

.bubble-row.mine .bubble {
  background: #005bc8;
  color: #ffffff;
}

.bubble-text {
  font-size: 28rpx;
  line-height: 1.55;
}

.bubble-time {
  margin-top: 8rpx;
  opacity: 0.72;
  font-size: 22rpx;
}

.chat-composer {
  position: fixed;
  left: 24rpx;
  right: 24rpx;
  bottom: calc(24rpx + env(safe-area-inset-bottom));
  display: flex;
  gap: 14rpx;
  padding: 14rpx;
  border-radius: 34rpx;
  background: #ffffff;
  box-shadow: 0 18rpx 44rpx rgba(34, 43, 68, 0.08);
}

.chat-composer input {
  flex: 1;
  min-width: 0;
  height: 72rpx;
  padding: 0 24rpx;
  border-radius: 28rpx;
  background: #f0f0f6;
  font-size: 27rpx;
}

.chat-composer button {
  width: 124rpx;
  height: 72rpx;
  border-radius: 28rpx;
  background: #005bc8;
  color: #ffffff;
  font-size: 26rpx;
  font-weight: 800;
}
</style>
