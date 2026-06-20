<script setup lang="ts">
import { computed, ref } from "vue";
import { onLoad, onPullDownRefresh, onReachBottom } from "@dcloudio/uni-app";
import { getSpaceById, getSpacePosts, joinSpace, leaveSpace } from "@/api/spaces";
import { toggleReaction } from "@/api/posts";
import { useAuthStore } from "@/stores/auth";
import type { PostVO } from "@/types/post";
import type { SpaceVO } from "@/types/space";
import { toDisplayList, toDisplayText } from "@/utils/content";

const authStore = useAuthStore();
const spaceId = ref<number | null>(null);
const space = ref<SpaceVO | null>(null);
const posts = ref<PostVO[]>([]);
const loading = ref(false);
const postLoading = ref(false);
const hasMore = ref(true);
const errorText = ref("");

const canPost = computed(() => authStore.isLoggedIn && authStore.user?.role !== "GUEST");
const canLeave = computed(() => Boolean(space.value?.isMember && space.value.memberRole !== "OWNER"));

function formatVisibility(value?: string) {
  if (value === "PUBLIC") return "公开";
  if (value === "REVIEW") return "需审核";
  if (value === "PRIVATE") return "私密";
  return value || "未知";
}

function formatTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "刚刚";
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  const hour = `${date.getHours()}`.padStart(2, "0");
  const minute = `${date.getMinutes()}`.padStart(2, "0");
  return `${month}-${day} ${hour}:${minute}`;
}

function postTitle(post: PostVO) {
  return toDisplayText(post.title).trim() || (post.type === "QA" ? "问答帖" : "圈内动态");
}

function postPreview(content: unknown) {
  const text = toDisplayText(content).replace(/\s+/g, " ").trim();
  return text.length > 140 ? `${text.slice(0, 140)}...` : text;
}

function postTags(post: PostVO) {
  return [...new Set([...toDisplayList(post.tags), ...toDisplayList(post.topics)])].slice(0, 4);
}

async function loadSpace() {
  if (!spaceId.value) return;
  try {
    space.value = await getSpaceById(spaceId.value);
  } catch (error) {
    errorText.value = error instanceof Error ? error.message : "学习圈加载失败";
    uni.showToast({ title: errorText.value, icon: "none" });
  }
}

async function loadPosts(reset = false) {
  if (!spaceId.value || postLoading.value) return;
  postLoading.value = true;
  try {
    const last = posts.value[posts.value.length - 1];
    const list = await getSpacePosts(spaceId.value, reset ? undefined : last?.id, 10);
    posts.value = reset ? list : [...posts.value, ...list];
    hasMore.value = list.length >= 10;
  } catch (error) {
    uni.showToast({ title: error instanceof Error ? error.message : "圈内帖子加载失败", icon: "none" });
  } finally {
    postLoading.value = false;
    uni.stopPullDownRefresh();
  }
}

async function refreshAll() {
  if (!spaceId.value) return;
  loading.value = true;
  errorText.value = "";
  try {
    await Promise.all([loadSpace(), loadPosts(true)]);
  } finally {
    loading.value = false;
    uni.stopPullDownRefresh();
  }
}

async function toggleMembership() {
  if (!space.value) return;
  if (authStore.user?.role === "GUEST") {
    uni.showToast({ title: "请先登录后加入学习圈", icon: "none" });
    return;
  }
  if (space.value.isMember && !canLeave.value) {
    uni.showToast({ title: "圈主不能直接退出", icon: "none" });
    return;
  }

  try {
    if (space.value.isMember) {
      await leaveSpace(space.value.id);
      uni.showToast({ title: "已退出", icon: "success" });
    } else {
      await joinSpace(space.value.id);
      uni.showToast({ title: space.value.visibility === "REVIEW" ? "已提交申请" : "已加入", icon: "success" });
    }
    await loadSpace();
  } catch (error) {
    uni.showToast({ title: error instanceof Error ? error.message : "操作失败", icon: "none" });
  }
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

function openPost(post: PostVO) {
  uni.navigateTo({ url: `/pages/post/detail?id=${post.id}` });
}

function createPostInSpace() {
  if (!space.value) return;
  if (!canPost.value) {
    uni.showToast({ title: "请先登录后发布", icon: "none" });
    return;
  }
  uni.navigateTo({
    url: `/pages/post/create/create?scope=SPACE&spaceId=${space.value.id}&spaceName=${encodeURIComponent(space.value.name)}`,
  });
}

function goBack() {
  uni.reLaunch({ url: "/pages/spaces/spaces" });
}

onLoad((query) => {
  const id = Number(query?.id);
  if (!Number.isFinite(id) || id <= 0) {
    errorText.value = "学习圈参数错误";
    uni.showToast({ title: errorText.value, icon: "none" });
    return;
  }
  spaceId.value = id;
  void refreshAll();
});

onPullDownRefresh(() => {
  hasMore.value = true;
  void refreshAll();
});

onReachBottom(() => {
  if (hasMore.value) void loadPosts(false);
});
</script>

<template>
  <view class="page">
    <view class="topbar">
      <button class="nav-btn" @tap="goBack">返回</button>
      <text class="top-title">学习圈详情</text>
      <view class="spacer" />
    </view>

    <view v-if="space" class="hero-card">
      <view class="hero-head">
        <view class="mark">{{ space.name.slice(0, 1) }}</view>
        <view class="hero-main">
          <text class="name">{{ space.name }}</text>
          <text class="meta">{{ space.category }} · {{ formatVisibility(space.visibility) }}</text>
        </view>
      </view>
      <text class="desc">{{ space.description || "这个学习圈还没有简介。" }}</text>
      <view class="stats">
        <text>{{ space.memberCount }} 成员</text>
        <text>{{ space.postCount }} 帖子</text>
        <text>圈主 {{ space.owner?.nickname || "匿名" }}</text>
      </view>
      <view class="hero-actions">
        <button class="join-btn" :class="{ joined: space.isMember }" @tap="toggleMembership">
          {{ space.isMember ? (canLeave ? "退出圈子" : "已加入") : "加入圈子" }}
        </button>
        <button class="post-btn" @tap="createPostInSpace">发布帖子</button>
      </view>
    </view>

    <view v-if="space?.postNotice" class="notice-card">
      <text class="notice-title">圈子公告</text>
      <text class="notice-text">{{ space.postNotice }}</text>
    </view>

    <view v-if="errorText && !space" class="empty-card">
      <text class="empty-title">加载失败</text>
      <text class="empty-text">{{ errorText }}</text>
    </view>

    <view class="section-head">
      <text>圈内帖子</text>
    </view>

    <view v-if="posts.length === 0 && !postLoading && !loading" class="empty-card">
      <text class="empty-title">暂无圈内帖子</text>
      <text class="empty-text">发布第一篇帖子，让这个学习圈热起来。</text>
      <button class="empty-action" @tap="createPostInSpace">发布帖子</button>
    </view>

    <view class="feed">
      <view v-for="post in posts" :key="post.id" class="post-card" @tap="openPost(post)">
        <view class="post-head">
          <view class="avatar">
            <image v-if="post.author?.avatarUrl" :src="post.author.avatarUrl" mode="aspectFill" />
            <text v-else>{{ post.author?.nickname?.slice(0, 1) || "匿" }}</text>
          </view>
          <view class="author">
            <text class="author-name">{{ post.author?.nickname || "匿名用户" }}</text>
            <text class="post-meta">{{ formatTime(post.createdAt) }} · {{ post.type }}</text>
          </view>
        </view>
        <text class="post-title">{{ postTitle(post) }}</text>
        <text class="post-content">{{ postPreview(post.content) }}</text>
        <view v-if="postTags(post).length" class="tag-row">
          <text v-for="tag in postTags(post)" :key="tag" class="tag">{{ tag }}</text>
        </view>
        <view class="actions">
          <button class="action" :class="{ active: post.liked }" @tap.stop="handleReaction(post, 'LIKE')">赞 {{ post.likeCount }}</button>
          <button class="action" @tap.stop="openPost(post)">评 {{ post.commentCount }}</button>
          <button class="action" :class="{ active: post.collected }" @tap.stop="handleReaction(post, 'COLLECT')">藏</button>
        </view>
      </view>
    </view>

    <view v-if="loading || postLoading" class="state-text">加载中...</view>
    <view v-else-if="!hasMore && posts.length > 0" class="state-text">已经到底了</view>
  </view>
</template>

<style scoped>
.page {
  min-height: 100vh;
  padding: 28rpx 28rpx 72rpx;
  background: #f6f8fb;
}

.topbar,
.hero-head,
.stats,
.hero-actions,
.post-head,
.actions,
.section-head {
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

.hero-card,
.notice-card,
.post-card,
.empty-card {
  padding: 28rpx;
  border: 2rpx solid rgba(15, 23, 42, 0.08);
  border-radius: 30rpx;
  background: #ffffff;
  box-shadow: 0 18rpx 46rpx rgba(15, 23, 42, 0.06);
}

.hero-card,
.notice-card,
.empty-card {
  margin-bottom: 22rpx;
}

.hero-head {
  gap: 18rpx;
}

.mark,
.avatar {
  display: flex;
  align-items: center;
  justify-content: center;
  color: #008c7c;
  background: rgba(0, 216, 191, 0.14);
  font-weight: 900;
  overflow: hidden;
}

.mark {
  width: 92rpx;
  height: 92rpx;
  border-radius: 30rpx;
  font-size: 34rpx;
}

.hero-main,
.author {
  flex: 1;
  min-width: 0;
}

.name,
.meta,
.desc,
.notice-title,
.notice-text,
.section-head text,
.post-title,
.post-content,
.author-name,
.post-meta,
.empty-title,
.empty-text {
  display: block;
}

.name {
  color: #07111f;
  font-size: 36rpx;
  font-weight: 900;
}

.meta,
.post-meta,
.empty-text {
  margin-top: 8rpx;
  color: #7b8aa0;
  font-size: 24rpx;
}

.desc,
.notice-text {
  margin-top: 20rpx;
  color: #526174;
  font-size: 28rpx;
  line-height: 1.65;
}

.stats {
  flex-wrap: wrap;
  gap: 12rpx;
  margin-top: 22rpx;
}

.stats text {
  padding: 8rpx 14rpx;
  border-radius: 999rpx;
  color: #64748b;
  background: #f6f8fb;
  font-size: 23rpx;
  font-weight: 800;
}

.hero-actions {
  gap: 16rpx;
  margin-top: 24rpx;
}

.join-btn,
.post-btn,
.empty-action {
  height: 74rpx;
  border-radius: 28rpx;
  font-size: 27rpx;
  font-weight: 900;
}

.join-btn,
.empty-action {
  flex: 1;
  color: #008c7c;
  background: rgba(0, 216, 191, 0.12);
}

.join-btn.joined {
  color: #64748b;
  background: #eef2f7;
}

.post-btn {
  flex: 1;
  color: #041311;
  background: #00d8bf;
}

.notice-title,
.section-head text,
.empty-title {
  color: #07111f;
  font-size: 31rpx;
  font-weight: 900;
}

.section-head {
  justify-content: space-between;
  margin: 30rpx 0 18rpx;
}

.feed {
  display: flex;
  flex-direction: column;
  gap: 20rpx;
}

.post-head {
  gap: 18rpx;
}

.avatar {
  width: 72rpx;
  height: 72rpx;
  border-radius: 36rpx;
  font-size: 27rpx;
}

.avatar image {
  width: 100%;
  height: 100%;
}

.author-name {
  color: #07111f;
  font-size: 28rpx;
  font-weight: 800;
}

.post-title {
  margin-top: 22rpx;
  color: #07111f;
  font-size: 32rpx;
  font-weight: 900;
  line-height: 1.4;
}

.post-content {
  margin-top: 12rpx;
  color: #526174;
  font-size: 27rpx;
  line-height: 1.65;
}

.tag-row {
  display: flex;
  flex-wrap: wrap;
  gap: 10rpx;
  margin-top: 16rpx;
}

.tag {
  padding: 7rpx 14rpx;
  border-radius: 16rpx;
  color: #7b61ff;
  background: rgba(123, 97, 255, 0.12);
  font-size: 23rpx;
  font-weight: 800;
}

.actions {
  gap: 14rpx;
  margin-top: 20rpx;
}

.action {
  height: 58rpx;
  padding: 0 20rpx;
  border-radius: 29rpx;
  color: #64748b;
  background: #f6f8fb;
  font-size: 24rpx;
  font-weight: 800;
}

.action.active {
  color: #008c7c;
  background: rgba(0, 216, 191, 0.13);
}

.empty-action {
  width: 100%;
  margin-top: 22rpx;
}

.state-text {
  padding: 30rpx 0;
  color: #7b8aa0;
  font-size: 26rpx;
  text-align: center;
}
</style>
