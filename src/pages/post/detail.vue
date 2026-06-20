<script setup lang="ts">
import { computed, ref } from "vue";
import { onLoad, onPullDownRefresh } from "@dcloudio/uni-app";
import { createComment, getComments, toggleCommentReaction } from "@/api/comments";
import { getPostById, toggleReaction } from "@/api/posts";
import { useAuthStore } from "@/stores/auth";
import type { CommentVO, PostVO } from "@/types/post";
import { toDisplayList, toDisplayText } from "@/utils/content";

const authStore = useAuthStore();
const postId = ref<number | null>(null);
const post = ref<PostVO | null>(null);
const comments = ref<CommentVO[]>([]);
const loading = ref(false);
const commentText = ref("");
const submitting = ref(false);

const canComment = computed(() => authStore.isLoggedIn && authStore.user?.role !== "GUEST");

function formatTime(value?: string) {
  if (!value) return "刚刚";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "刚刚";
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  const hour = `${date.getHours()}`.padStart(2, "0");
  const minute = `${date.getMinutes()}`.padStart(2, "0");
  return `${month}-${day} ${hour}:${minute}`;
}

function postTitle(value: PostVO) {
  return toDisplayText(value.title).trim() || (value.type === "QA" ? "问答帖" : "校园动态");
}

function postTags(value: PostVO) {
  return [...new Set([...toDisplayList(value.tags), ...toDisplayList(value.topics)])].slice(0, 5);
}

async function loadDetail() {
  if (!postId.value) return;
  loading.value = true;
  try {
    const [postResult, commentResult] = await Promise.all([
      getPostById(postId.value),
      getComments(postId.value, undefined, 20),
    ]);
    post.value = postResult;
    comments.value = commentResult;
  } catch (error) {
    uni.showToast({
      title: error instanceof Error ? error.message : "帖子加载失败",
      icon: "none",
    });
  } finally {
    loading.value = false;
    uni.stopPullDownRefresh();
  }
}

async function handlePostReaction(type: "LIKE" | "COLLECT") {
  if (!post.value) return;
  if (authStore.user?.role === "GUEST") {
    uni.showToast({ title: "请先登录后操作", icon: "none" });
    return;
  }

  const enabledField = type === "LIKE" ? "liked" : "collected";
  const countField = type === "LIKE" ? "likeCount" : "viewCount";
  const previousEnabled = post.value[enabledField];
  const previousCount = post.value[countField];
  post.value[enabledField] = !previousEnabled;
  post.value[countField] = Math.max(0, previousCount + (post.value[enabledField] ? 1 : -1));

  try {
    const enabled = await toggleReaction(post.value.id, type);
    post.value[enabledField] = enabled;
    post.value[countField] = Math.max(0, previousCount + (enabled === previousEnabled ? 0 : enabled ? 1 : -1));
  } catch (error) {
    post.value[enabledField] = previousEnabled;
    post.value[countField] = previousCount;
    uni.showToast({
      title: error instanceof Error ? error.message : "操作失败",
      icon: "none",
    });
  }
}

async function submitComment() {
  if (!post.value || submitting.value) return;
  if (!canComment.value) {
    uni.showToast({ title: "请先登录后评论", icon: "none" });
    return;
  }

  const content = commentText.value.trim();
  if (!content) {
    uni.showToast({ title: "请输入评论内容", icon: "none" });
    return;
  }
  if (content.length > 2000) {
    uni.showToast({ title: "评论内容过长", icon: "none" });
    return;
  }

  submitting.value = true;
  try {
    await createComment({ postId: post.value.id, content });
    commentText.value = "";
    comments.value = await getComments(post.value.id, undefined, 20);
    post.value.commentCount += 1;
    uni.showToast({ title: "评论成功", icon: "success" });
  } catch (error) {
    uni.showToast({
      title: error instanceof Error ? error.message : "评论失败",
      icon: "none",
    });
  } finally {
    submitting.value = false;
  }
}

async function handleCommentLike(comment: CommentVO) {
  if (authStore.user?.role === "GUEST") {
    uni.showToast({ title: "请先登录后操作", icon: "none" });
    return;
  }
  const previous = comment.likeCount || 0;
  comment.likeCount = previous + 1;
  try {
    const enabled = await toggleCommentReaction(comment.id, "LIKE");
    comment.likeCount = Math.max(0, previous + (enabled ? 1 : -1));
  } catch (error) {
    comment.likeCount = previous;
    uni.showToast({
      title: error instanceof Error ? error.message : "操作失败",
      icon: "none",
    });
  }
}

function goBack() {
  const pages = getCurrentPages();
  if (pages.length > 1) {
    uni.navigateBack();
  } else {
    uni.reLaunch({ url: "/pages/square/square" });
  }
}

function quotePost() {
  if (!post.value) return;
  if (authStore.user?.role === "GUEST") {
    uni.showToast({ title: "请先登录后发布", icon: "none" });
    return;
  }
  uni.navigateTo({ url: `/pages/post/create/create?quote=${post.value.id}` });
}

function openAuthor() {
  if (!post.value?.author?.id) return;
  uni.navigateTo({ url: `/pages/user/user?id=${post.value.author.id}` });
}

onLoad((query) => {
  const id = Number(query?.id);
  if (!Number.isFinite(id) || id <= 0) {
    uni.showToast({ title: "帖子参数错误", icon: "none" });
    return;
  }
  postId.value = id;
  void loadDetail();
});

onPullDownRefresh(() => {
  void loadDetail();
});
</script>

<template>
  <view class="page">
    <view class="topbar">
      <button class="back-btn" @click="goBack">返回</button>
      <text class="top-title">帖子详情</text>
      <view class="top-spacer" />
    </view>

    <view v-if="loading && !post" class="state-card">加载中...</view>

    <view v-else-if="post" class="content">
      <view class="post-card">
        <view class="post-head" @tap="openAuthor">
          <view class="avatar">
            <image v-if="post.author?.avatarUrl" :src="post.author.avatarUrl" mode="aspectFill" />
            <text v-else>{{ post.author?.nickname?.slice(0, 1) || "匿" }}</text>
          </view>
          <view class="author">
            <text class="name">{{ post.author?.nickname || "匿名用户" }}</text>
            <text class="meta">{{ formatTime(post.createdAt) }} · 阅读 {{ post.viewCount }}</text>
          </view>
        </view>

        <text class="post-title">{{ postTitle(post) }}</text>
        <text class="post-content">{{ toDisplayText(post.content) }}</text>

        <view v-if="postTags(post).length" class="tag-row">
          <text v-for="tag in postTags(post)" :key="tag" class="tag">{{ tag }}</text>
        </view>

        <view class="actions">
          <button class="action" :class="{ active: post.liked }" @click="handlePostReaction('LIKE')">
            赞 {{ post.likeCount }}
          </button>
          <button class="action">评 {{ post.commentCount }}</button>
          <button class="action" :class="{ active: post.collected }" @click="handlePostReaction('COLLECT')">
            收藏
          </button>
          <button class="action" @tap="quotePost">引用</button>
        </view>
      </view>

      <view class="comment-card">
        <view class="section-head">
          <text class="section-title">评论</text>
          <text class="section-count">{{ comments.length }}</text>
        </view>

        <view class="comment-editor">
          <textarea
            v-model="commentText"
            class="comment-input"
            maxlength="2000"
            placeholder="写下你的评论"
            auto-height
          />
          <button class="submit-btn" :disabled="submitting || !commentText.trim()" @click="submitComment">
            {{ submitting ? "发送中..." : "发表评论" }}
          </button>
        </view>

        <view v-if="comments.length === 0" class="empty-comments">还没有评论，来坐第一排。</view>

        <view v-for="comment in comments" :key="comment.id" class="comment-item">
          <view class="comment-avatar">
            <text>{{ comment.author?.nickname?.slice(0, 1) || "匿" }}</text>
          </view>
          <view class="comment-body">
            <view class="comment-meta">
              <text class="comment-author">{{ comment.author?.nickname || "匿名用户" }}</text>
              <text class="comment-time">{{ formatTime(comment.createdAt) }}</text>
            </view>
            <text class="comment-content">{{ comment.content }}</text>
            <button class="comment-like" @click="handleCommentLike(comment)">赞 {{ comment.likeCount || 0 }}</button>

            <view v-if="comment.replies?.length" class="reply-list">
              <view v-for="reply in comment.replies" :key="reply.id" class="reply-item">
                <text class="reply-author">{{ reply.author?.nickname || "匿名用户" }}：</text>
                <text class="reply-content">{{ reply.content }}</text>
              </view>
            </view>
          </view>
        </view>
      </view>
    </view>

    <view v-else class="state-card">帖子不存在或已被删除</view>
  </view>
</template>

<style scoped>
.page {
  min-height: 100vh;
  padding: 26rpx 28rpx 70rpx;
  background: #f6f8fb;
}

.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 24rpx;
}

.back-btn,
.top-spacer {
  width: 110rpx;
}

.back-btn {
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

.content {
  display: flex;
  flex-direction: column;
  gap: 24rpx;
}

.post-card,
.comment-card,
.state-card {
  border: 2rpx solid rgba(15, 23, 42, 0.08);
  border-radius: 30rpx;
  background: #ffffff;
  box-shadow: 0 18rpx 46rpx rgba(15, 23, 42, 0.06);
}

.post-card,
.comment-card {
  padding: 30rpx;
}

.state-card {
  padding: 70rpx 32rpx;
  color: #64748b;
  text-align: center;
  font-size: 28rpx;
}

.post-head {
  display: flex;
  align-items: center;
  gap: 18rpx;
}

.avatar,
.comment-avatar {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  color: #008c7c;
  background: rgba(0, 216, 191, 0.14);
  font-weight: 900;
  overflow: hidden;
}

.avatar {
  width: 82rpx;
  height: 82rpx;
  border-radius: 41rpx;
  font-size: 30rpx;
}

.avatar image {
  width: 100%;
  height: 100%;
}

.author {
  display: flex;
  flex-direction: column;
  gap: 8rpx;
}

.name {
  color: #07111f;
  font-size: 30rpx;
  font-weight: 800;
}

.meta,
.comment-time,
.empty-comments {
  color: #94a3b8;
  font-size: 24rpx;
}

.post-title {
  display: block;
  margin-top: 30rpx;
  color: #07111f;
  font-size: 40rpx;
  font-weight: 900;
  line-height: 1.35;
}

.post-content {
  display: block;
  margin-top: 18rpx;
  color: #334155;
  font-size: 30rpx;
  line-height: 1.8;
  white-space: pre-wrap;
}

.tag-row {
  display: flex;
  flex-wrap: wrap;
  gap: 10rpx;
  margin-top: 22rpx;
}

.tag {
  padding: 8rpx 15rpx;
  border-radius: 16rpx;
  color: #7b61ff;
  background: rgba(123, 97, 255, 0.12);
  font-size: 24rpx;
  font-weight: 800;
}

.actions {
  display: flex;
  gap: 16rpx;
  margin-top: 28rpx;
}

.action {
  height: 62rpx;
  padding: 0 22rpx;
  border-radius: 31rpx;
  color: #64748b;
  background: #f6f8fb;
  font-size: 26rpx;
  font-weight: 800;
}

.action.active {
  color: #008c7c;
  background: rgba(0, 216, 191, 0.13);
}

.section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 22rpx;
}

.section-title {
  color: #07111f;
  font-size: 34rpx;
  font-weight: 900;
}

.section-count {
  color: #64748b;
  font-size: 26rpx;
}

.comment-editor {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
  margin-bottom: 24rpx;
}

.comment-input {
  width: 100%;
  min-height: 130rpx;
  padding: 22rpx;
  border: 2rpx solid rgba(15, 23, 42, 0.1);
  border-radius: 24rpx;
  color: #07111f;
  background: #f8fafc;
  font-size: 28rpx;
  line-height: 1.6;
}

.submit-btn {
  align-self: flex-end;
  height: 70rpx;
  padding: 0 28rpx;
  border-radius: 35rpx;
  color: #041311;
  background: #00d8bf;
  font-size: 27rpx;
  font-weight: 900;
}

.submit-btn[disabled] {
  opacity: 0.55;
}

.empty-comments {
  padding: 28rpx 0;
  text-align: center;
}

.comment-item {
  display: flex;
  gap: 18rpx;
  padding: 24rpx 0;
  border-top: 2rpx solid rgba(15, 23, 42, 0.06);
}

.comment-avatar {
  width: 62rpx;
  height: 62rpx;
  border-radius: 31rpx;
  font-size: 24rpx;
}

.comment-body {
  flex: 1;
  min-width: 0;
}

.comment-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16rpx;
}

.comment-author {
  color: #07111f;
  font-size: 27rpx;
  font-weight: 800;
}

.comment-content {
  display: block;
  margin-top: 12rpx;
  color: #334155;
  font-size: 28rpx;
  line-height: 1.65;
  white-space: pre-wrap;
}

.comment-like {
  height: 50rpx;
  margin-top: 12rpx;
  padding: 0 18rpx;
  border-radius: 25rpx;
  color: #64748b;
  background: #f6f8fb;
  font-size: 24rpx;
  font-weight: 800;
}

.reply-list {
  margin-top: 16rpx;
  padding: 18rpx;
  border-radius: 20rpx;
  background: #f8fafc;
}

.reply-item {
  margin-top: 10rpx;
}

.reply-item:first-child {
  margin-top: 0;
}

.reply-author {
  color: #008c7c;
  font-size: 25rpx;
  font-weight: 800;
}

.reply-content {
  color: #475569;
  font-size: 25rpx;
  line-height: 1.55;
}
</style>
