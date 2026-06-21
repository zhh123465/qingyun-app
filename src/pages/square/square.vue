<script setup lang="ts">
import { ref } from "vue";
import { onLoad, onPullDownRefresh, onReachBottom, onShow } from "@dcloudio/uni-app";
import AppIcon from "@/components/AppIcon.vue";
import AppTabBar from "@/components/AppTabBar.vue";
import AppTopBar from "@/components/AppTopBar.vue";
import { getPosts, toggleReaction } from "@/api/posts";
import { useAuthStore } from "@/stores/auth";
import type { PostVO } from "@/types/post";
import { toDisplayList, toDisplayText } from "@/utils/content";

const authStore = useAuthStore();
const posts = ref<PostVO[]>([]);
const loading = ref(false);
const hasMore = ref(true);
const loadError = ref("");
const sort = ref<"latest" | "trending" | "essence">("latest");

const sortTabs = [
  { key: "latest", label: "最新" },
  { key: "trending", label: "热门" },
  { key: "essence", label: "精选" },
] as const;

const shortcuts = [
  { key: "checkin", label: "签到", icon: "calendar", tone: "blue", url: "/pages/checkin/checkin" },
  { key: "resources", label: "资源", icon: "resource", tone: "purple", url: "/pages/resources/resources" },
  { key: "ai", label: "AI 助手", icon: "bot", tone: "orange", url: "/pages/ai/ai" },
  { key: "admin", label: "管理", icon: "admin", tone: "gray", url: "/pages/search/search" },
];

function isAdmin() {
  return authStore.user?.role === "ADMIN" || authStore.user?.role === "SUPER_ADMIN";
}

function shortcutUrl(item: (typeof shortcuts)[number]) {
  if (item.key === "admin" && isAdmin()) return "/pages/admin/dashboard/dashboard";
  return item.url;
}

function formatTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "刚刚";
  const diff = Date.now() - date.getTime();
  const minute = 60 * 1000;
  const hour = 60 * minute;
  const day = 24 * hour;
  if (diff < hour) return `${Math.max(1, Math.floor(diff / minute))}分钟前`;
  if (diff < day) return `${Math.floor(diff / hour)}小时前`;
  return `${date.getMonth() + 1}月${date.getDate()}日`;
}

function authorDepartment(post: PostVO) {
  const tags = postTags(post);
  return tags[0] || (post.type === "QA" ? "问答区" : "校园");
}

function postTitle(post: PostVO) {
  return toDisplayText(post.title).trim() || (post.type === "QA" ? "问答帖" : "校园动态");
}

function postPreview(content: unknown) {
  const normalized = toDisplayText(content).replace(/\s+/g, " ").trim();
  return normalized.length > 96 ? `${normalized.slice(0, 96)}...` : normalized;
}

function postTags(post: PostVO) {
  return [...new Set([...toDisplayList(post.tags), ...toDisplayList(post.topics)])].slice(0, 3);
}

function postImage(post: PostVO) {
  const content = toDisplayText(post.content);
  const match = content.match(/https?:\/\/\S+\.(png|jpe?g|webp|gif)/i);
  return match?.[0] || "";
}

async function loadPosts(reset = false) {
  if (loading.value) return;
  loading.value = true;
  loadError.value = "";
  try {
    const lastPost = posts.value[posts.value.length - 1];
    const list = await getPosts({
      scope: "SQUARE",
      sort: sort.value,
      cursor: reset ? undefined : sort.value === "trending" ? lastPost?.commentCount : lastPost?.id,
      cursorId: reset ? undefined : lastPost?.id,
      limit: 10,
    });
    posts.value = reset ? list : [...posts.value, ...list];
    hasMore.value = sort.value === "essence" ? false : list.length >= 10;
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : "帖子加载失败";
    uni.showToast({ title: loadError.value, icon: "none" });
  } finally {
    loading.value = false;
    uni.stopPullDownRefresh();
  }
}

function normalizeSort(value: string): "latest" | "trending" | "essence" {
  return value === "trending" || value === "essence" ? value : "latest";
}

function switchSort(value: string) {
  const nextSort = normalizeSort(value);
  if (sort.value === nextSort) return;
  sort.value = nextSort;
  hasMore.value = true;
  posts.value = [];
  void loadPosts(true);
}

function goDetail(post: PostVO) {
  uni.navigateTo({ url: `/pages/post/detail?id=${post.id}` });
}

function openAuthor(post: PostVO) {
  if (!post.author?.id) return;
  uni.navigateTo({ url: `/pages/user/user?id=${post.author.id}` });
}

function openSearch() {
  uni.navigateTo({ url: "/pages/search/search" });
}

function openTopPage(url: string) {
  uni.reLaunch({
    url,
    fail: () => {
      uni.navigateTo({ url });
    },
  });
}

function handleShortcutTap(url: string) {
  openTopPage(url);
}

function handleCreateTap() {
  if (authStore.user?.role === "GUEST") {
    uni.showToast({ title: "请先登录后发布", icon: "none" });
    return;
  }
  uni.navigateTo({ url: "/pages/post/create/create" });
}

async function handleReaction(post: PostVO, type: "LIKE" | "COLLECT") {
  if (authStore.user?.role === "GUEST") {
    uni.showToast({ title: "请先登录后操作", icon: "none" });
    return;
  }

  const enabledField = type === "LIKE" ? "liked" : "collected";
  const countField = type === "LIKE" ? "likeCount" : "viewCount";
  const previousEnabled = post[enabledField];
  const previousCount = post[countField];
  post[enabledField] = !previousEnabled;
  post[countField] = Math.max(0, previousCount + (post[enabledField] ? 1 : -1));

  try {
    const enabled = await toggleReaction(post.id, type);
    post[enabledField] = enabled;
    post[countField] = Math.max(0, previousCount + (enabled === previousEnabled ? 0 : enabled ? 1 : -1));
  } catch (error) {
    post[enabledField] = previousEnabled;
    post[countField] = previousCount;
    uni.showToast({ title: error instanceof Error ? error.message : "操作失败", icon: "none" });
  }
}

onLoad(() => {
  setTimeout(() => void loadPosts(true), 0);
});

onShow(() => {
  if (!loading.value && posts.value.length === 0) void loadPosts(true);
});

onPullDownRefresh(() => {
  hasMore.value = true;
  void loadPosts(true);
});

onReachBottom(() => {
  if (hasMore.value) void loadPosts(false);
});
</script>

<template>
  <view class="shell">
    <AppTopBar title="校园广场" home-target="/pages/index/index" />

    <view class="page">
      <button class="search-pill" @tap="openSearch">
        <AppIcon name="search" :size="29" color="#283447" />
        <text>搜索校园、同学或动态...</text>
        <AppIcon name="mic" :size="27" color="#283447" />
      </button>

      <view class="shortcut-row">
        <button
          v-for="item in shortcuts"
          :key="item.key"
          class="shortcut"
          :class="item.tone"
          @tap="handleShortcutTap(shortcutUrl(item))"
        >
          <view class="shortcut-icon">
            <AppIcon :name="item.icon" :size="31" />
          </view>
          <text>{{ item.key === "admin" && !isAdmin() ? "搜索" : item.label }}</text>
        </button>
      </view>

      <view class="section-head">
        <text>校园动态</text>
        <button @tap="handleCreateTap">查看全部</button>
      </view>

      <view class="sort-tabs" aria-label="动态排序">
        <button
          v-for="item in sortTabs"
          :key="item.key"
          :class="{ active: sort === item.key }"
          @tap="switchSort(item.key)"
        >
          {{ item.label }}
        </button>
      </view>

      <view v-if="posts.length === 0 && !loading" class="empty-card">
        <text class="empty-title">{{ loadError ? "帖子加载失败" : "暂无校园动态" }}</text>
        <text class="empty-text">{{ loadError || "下拉刷新试试，或发布第一条动态。" }}</text>
      </view>

      <view class="feed">
        <view v-for="post in posts" :key="post.id" class="post-card" @tap="goDetail(post)">
          <view class="post-head" @tap.stop="openAuthor(post)">
            <view class="avatar">
              <image v-if="post.author?.avatarUrl" :src="post.author.avatarUrl" mode="aspectFill" />
              <text v-else>{{ post.author?.nickname?.slice(0, 1) || "匿" }}</text>
            </view>
            <view class="author">
              <text class="name">{{ post.author?.nickname || "匿名用户" }}</text>
              <text class="meta">{{ authorDepartment(post) }} · {{ formatTime(post.createdAt) }}</text>
            </view>
            <AppIcon name="more" :size="28" color="#283447" />
          </view>

          <text class="post-content">{{ postPreview(post.content) }}</text>

          <image v-if="postImage(post)" class="post-image" :src="postImage(post)" mode="aspectFill" />

          <view v-if="postTags(post).length" class="tag-row">
            <text v-for="tag in postTags(post)" :key="tag" class="tag">#{{ tag }}</text>
          </view>

          <view class="divider" />
          <view class="actions">
            <button :class="{ active: post.liked }" @tap.stop="handleReaction(post, 'LIKE')">
              <AppIcon name="heart" :size="28" :active="post.liked" />
              <text>{{ post.likeCount }}</text>
            </button>
            <button @tap.stop="goDetail(post)">
              <AppIcon name="message" :size="28" />
              <text>{{ post.commentCount }}</text>
            </button>
            <button class="save" :class="{ active: post.collected }" @tap.stop="handleReaction(post, 'COLLECT')">
              <AppIcon name="bookmark" :size="28" :active="post.collected" />
            </button>
          </view>
        </view>
      </view>

      <view v-if="loading" class="state-text">加载中...</view>
      <view v-else-if="!hasMore && posts.length > 0" class="state-text">已经到底了</view>
    </view>

    <AppTabBar active="square" />
  </view>
</template>

<style scoped>
.shell {
  min-height: 100vh;
  background: #faf9fe;
}

.page {
  min-height: 100vh;
  padding: 40rpx 40rpx 152rpx;
}

.search-pill {
  display: flex;
  align-items: center;
  gap: 24rpx;
  width: 100%;
  height: 118rpx;
  padding: 0 34rpx;
  border: 1rpx solid rgba(227, 226, 231, 0.5);
  border-radius: 999rpx;
  background-color: rgba(244, 243, 248, 0.8) !important;
  box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.02) !important;
  color: #c1c6d7;
  font-size: 32rpx;
  font-weight: 500;
  text-align: left;
  backdrop-filter: blur(12rpx);
}

.search-pill text {
  flex: 1;
}

.shortcut-row {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 24rpx;
  margin: 48rpx 0 44rpx;
}

.shortcut {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16rpx;
  min-width: 0;
  height: 200rpx;
  padding: 32rpx 0;
  border-radius: 96rpx;
  background-color: #ffffff !important;
  box-shadow: 0 8rpx 20rpx rgba(0, 0, 0, 0.03) !important;
  color: #414755;
  font-size: 20rpx;
  font-weight: 600;
  letter-spacing: 1rpx;
}

.shortcut-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 96rpx;
  height: 96rpx;
  border-radius: 50%;
}

.shortcut.blue .shortcut-icon {
  color: #0058bc;
  background: rgba(216, 226, 255, 0.4);
}

.shortcut.purple .shortcut-icon {
  color: #4941d8;
  background: rgba(226, 223, 255, 0.4);
}

.shortcut.orange .shortcut-icon {
  color: #a83c08;
  background: rgba(255, 219, 204, 0.4);
}

.shortcut.gray .shortcut-icon {
  color: #394150;
  background: #e3e2e7;
}

.section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 28rpx;
}

.section-head text {
  color: #1a1b1f;
  font-size: 40rpx;
  font-weight: 600;
  line-height: 52rpx;
}

.section-head button {
  color: #0058bc;
  font-size: 32rpx;
  font-weight: 500;
}

.sort-tabs {
  display: none;
  gap: 12rpx;
  margin-bottom: 18rpx;
}

.sort-tabs button {
  height: 54rpx;
  padding: 0 24rpx;
  border-radius: 30rpx;
  color: #737b8d;
  background: #ececf4;
  font-size: 24rpx;
  font-weight: 800;
}

.sort-tabs button.active {
  color: #0058bc;
  background: #eaf2ff;
}

.feed {
  display: flex;
  flex-direction: column;
  gap: 32rpx;
}

.post-card,
.empty-card {
  border: 1rpx solid rgba(255, 255, 255, 0.5);
  border-radius: 32rpx;
  background: #ffffff;
  box-shadow: 0 16rpx 30rpx rgba(0, 0, 0, 0.04);
}

.post-card {
  padding: 42rpx;
  backdrop-filter: blur(4rpx);
}

.post-head {
  display: flex;
  align-items: center;
  gap: 24rpx;
}

.avatar {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 80rpx;
  height: 80rpx;
  overflow: hidden;
  border-radius: 50%;
  border: 1rpx solid rgba(193, 198, 215, 0.3);
  background: #e9e7ed;
  color: #0058bc;
  font-size: 28rpx;
  font-weight: 700;
}

.avatar image {
  width: 100%;
  height: 100%;
}

.author {
  flex: 1;
  min-width: 0;
}

.name,
.meta,
.post-title,
.post-content {
  display: block;
}

.name {
  color: #1a1b1f;
  font-size: 32rpx;
  font-weight: 700;
  line-height: 48rpx;
}

.meta {
  color: #414755;
  font-size: 32rpx;
  line-height: 48rpx;
}

.post-title {
  margin-top: 26rpx;
  color: #0d1118;
  font-size: 31rpx;
  font-weight: 900;
  line-height: 1.45;
}

.post-content {
  margin-top: 32rpx;
  color: #1a1b1f;
  font-size: 32rpx;
  font-weight: 500;
  line-height: 52rpx;
}

.post-image {
  width: 100%;
  height: 384rpx;
  margin-top: 32rpx;
  border-radius: 96rpx;
  background: #f4f3f8;
  box-shadow: 0 2rpx 4rpx rgba(0, 0, 0, 0.05);
}

.tag-row {
  display: flex;
  flex-wrap: wrap;
  gap: 10rpx;
  margin-top: 18rpx;
}

.tag {
  color: #0058bc;
  font-size: 23rpx;
  font-weight: 800;
}

.divider {
  height: 1rpx;
  margin: 32rpx 0 30rpx;
  background: rgba(233, 231, 237, 0.5);
}

.actions {
  display: flex;
  align-items: center;
  gap: 48rpx;
}

.actions button {
  display: flex;
  align-items: center;
  gap: 16rpx;
  color: #414755;
  font-size: 32rpx;
  font-weight: 500;
}

.actions button.active {
  color: #0058bc;
}

.actions .save {
  margin-left: auto;
}

.empty-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12rpx;
  padding: 70rpx 30rpx;
}

.empty-title {
  color: #0d1118;
  font-size: 32rpx;
  font-weight: 900;
}

.empty-text,
.state-text {
  color: #737b8d;
  font-size: 26rpx;
}

.state-text {
  padding: 30rpx 0;
  text-align: center;
}
</style>
