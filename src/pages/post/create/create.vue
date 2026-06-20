<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { onLoad, onUnload } from "@dcloudio/uni-app";
import { createPost, getPostById } from "@/api/posts";
import { useAuthStore } from "@/stores/auth";
import type { PostVO } from "@/types/post";
import { toDisplayText } from "@/utils/content";

const DRAFT_KEY = "qingyun_post_draft";
const authStore = useAuthStore();

const title = ref("");
const content = ref("");
const postType = ref<"NORMAL" | "QA">("NORMAL");
const topicInput = ref("");
const topics = ref<string[]>([]);
const loading = ref(false);
const quotePostId = ref<number | undefined>();
const quotedPost = ref<PostVO | null>(null);
const publishScope = ref<"SQUARE" | "SPACE">("SQUARE");
const spaceId = ref<number | undefined>();
const spaceName = ref("");
let draftTimer: ReturnType<typeof setTimeout> | null = null;

const contentCount = computed(() => content.value.trim().length);
const isQa = computed(() => postType.value === "QA");
const canPublish = computed(() => authStore.isLoggedIn && authStore.user?.role !== "GUEST");

function postTitle(post: PostVO) {
  return toDisplayText(post.title).trim() || (post.type === "QA" ? "问答帖" : "校园动态");
}

function saveDraft() {
  if (!title.value.trim() && !content.value.trim() && topics.value.length === 0) {
    uni.removeStorageSync(DRAFT_KEY);
    return;
  }
  uni.setStorageSync(
    DRAFT_KEY,
    JSON.stringify({
      title: title.value,
      content: content.value,
      postType: postType.value,
      topics: topics.value,
      savedAt: Date.now(),
    }),
  );
}

function loadDraft() {
  const raw = uni.getStorageSync(DRAFT_KEY);
  if (!raw) return;
  try {
    const draft = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (Date.now() - Number(draft.savedAt || 0) > 7 * 24 * 60 * 60 * 1000) {
      uni.removeStorageSync(DRAFT_KEY);
      return;
    }
    title.value = draft.title || "";
    content.value = draft.content || "";
    postType.value = draft.postType === "QA" ? "QA" : "NORMAL";
    topics.value = Array.isArray(draft.topics) ? draft.topics : [];
    uni.showToast({ title: "已恢复草稿", icon: "none" });
  } catch {
    uni.removeStorageSync(DRAFT_KEY);
  }
}

function clearDraft() {
  uni.removeStorageSync(DRAFT_KEY);
}

function addTopic() {
  const value = topicInput.value.trim().replace(/^#/, "");
  if (!value) return;
  if (topics.value.includes(value)) {
    topicInput.value = "";
    return;
  }
  if (topics.value.length >= 5) {
    uni.showToast({ title: "最多添加 5 个话题", icon: "none" });
    return;
  }
  topics.value = [...topics.value, value];
  topicInput.value = "";
}

function removeTopic(topic: string) {
  topics.value = topics.value.filter((item) => item !== topic);
}

function switchType(type: "NORMAL" | "QA") {
  postType.value = type;
}

function clearQuote() {
  quotePostId.value = undefined;
  quotedPost.value = null;
}

async function submit() {
  if (!canPublish.value) {
    uni.showToast({ title: "请先登录后发布", icon: "none" });
    return;
  }
  if (!content.value.trim()) {
    uni.showToast({ title: "请输入正文内容", icon: "none" });
    return;
  }
  if (content.value.trim().length > 20000) {
    uni.showToast({ title: "正文内容过长", icon: "none" });
    return;
  }
  if (isQa.value && !title.value.trim()) {
    uni.showToast({ title: "问答帖需要填写标题", icon: "none" });
    return;
  }

  loading.value = true;
  try {
    const post = await createPost({
      title: title.value.trim() || undefined,
      content: content.value.trim(),
      topics: topics.value.length ? topics.value : undefined,
      scope: publishScope.value,
      spaceId: publishScope.value === "SPACE" ? spaceId.value : undefined,
      type: postType.value,
      quotePostId: quotePostId.value,
    });
    clearDraft();
    uni.showToast({ title: "发布成功", icon: "success" });
    setTimeout(() => {
      uni.redirectTo({ url: `/pages/post/detail?id=${post.id}` });
    }, 250);
  } catch (error) {
    uni.showToast({ title: error instanceof Error ? error.message : "发布失败", icon: "none" });
  } finally {
    loading.value = false;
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

watch(
  [title, content, postType, topics],
  () => {
    if (draftTimer) clearTimeout(draftTimer);
    draftTimer = setTimeout(saveDraft, 800);
  },
  { deep: true },
);

onLoad(async (query) => {
  if (!canPublish.value) {
    uni.showToast({ title: "请先登录后发布", icon: "none" });
  }

  const scope = String(query?.scope || "").toUpperCase();
  const parsedSpaceId = Number(query?.spaceId);
  if (scope === "SPACE" && Number.isFinite(parsedSpaceId) && parsedSpaceId > 0) {
    publishScope.value = "SPACE";
    spaceId.value = parsedSpaceId;
    spaceName.value = String(query?.spaceName || "当前学习圈");
  }

  const quoteId = Number(query?.quote);
  if (Number.isFinite(quoteId) && quoteId > 0) {
    quotePostId.value = quoteId;
    try {
      quotedPost.value = await getPostById(quoteId);
    } catch {
      uni.showToast({ title: "引用的帖子不存在", icon: "none" });
    }
  } else {
    loadDraft();
  }
});

onUnload(() => {
  if (draftTimer) clearTimeout(draftTimer);
  saveDraft();
});
</script>

<template>
  <view class="page">
    <view class="topbar">
      <button class="back-btn" @tap="goBack">返回</button>
      <view class="head-copy">
        <text class="eyebrow">Compose</text>
        <text class="title">发布内容</text>
      </view>
    </view>

    <view v-if="!canPublish" class="notice-card">
      <text class="notice-title">当前身份不可发布</text>
      <text class="notice-text">游客可以浏览内容，登录后即可发帖和评论。</text>
    </view>

    <view class="scope-card">
      <text class="scope-label">发布位置</text>
      <text class="scope-value">{{ publishScope === "SPACE" ? `学习圈：${spaceName}` : "校园广场" }}</text>
    </view>

    <view v-if="quotedPost" class="quote-card">
      <view class="quote-main">
        <text class="quote-label">正在引用</text>
        <text class="quote-title">{{ postTitle(quotedPost) }}</text>
        <text class="quote-content">{{ toDisplayText(quotedPost.content).slice(0, 80) }}</text>
      </view>
      <button @tap="clearQuote">移除</button>
    </view>

    <view class="editor-card">
      <view class="type-tabs">
        <button :class="{ active: postType === 'NORMAL' }" @tap="switchType('NORMAL')">普通帖</button>
        <button :class="{ active: postType === 'QA' }" @tap="switchType('QA')">问答</button>
      </view>

      <input v-model="title" class="title-input" maxlength="255" placeholder="标题，普通帖可选" />

      <view class="content-head">
        <text>正文</text>
        <text>{{ contentCount }}/20000</text>
      </view>
      <textarea
        v-model="content"
        class="content-input"
        maxlength="20000"
        placeholder="写下问题、经验、观察或想法"
      />

      <view class="topic-row">
        <input v-model="topicInput" confirm-type="done" placeholder="添加话题" @confirm="addTopic" />
        <button @tap="addTopic">添加</button>
      </view>
      <view v-if="topics.length" class="topic-list">
        <button v-for="topic in topics" :key="topic" @tap="removeTopic(topic)">#{{ topic }} ×</button>
      </view>
    </view>

    <view class="tips-card">
      <text class="tips-title">发布建议</text>
      <text>问答帖建议写清问题背景和已尝试方案；经验帖可以先写结论，再补充步骤。</text>
    </view>

    <button class="submit-btn" :loading="loading" :disabled="loading || !canPublish" @tap="submit">
      {{ loading ? "发布中..." : "立即发布" }}
    </button>
  </view>
</template>

<style scoped>
.page {
  min-height: 100vh;
  padding: 30rpx 28rpx 90rpx;
  background: #f6f8fb;
}

.topbar,
.quote-card,
.topic-row,
.content-head {
  display: flex;
  align-items: center;
}

.topbar {
  gap: 18rpx;
  margin-bottom: 24rpx;
}

.back-btn {
  width: 110rpx;
  height: 62rpx;
  border-radius: 31rpx;
  color: #008c7c;
  background: rgba(0, 216, 191, 0.12);
  font-size: 26rpx;
  font-weight: 800;
}

.head-copy {
  flex: 1;
}

.eyebrow,
.title,
.scope-label,
.scope-value,
.notice-title,
.notice-text,
.quote-label,
.quote-title,
.quote-content,
.tips-title,
.tips-card text {
  display: block;
}

.eyebrow {
  color: #00a692;
  font-size: 24rpx;
  font-weight: 800;
}

.title {
  margin-top: 6rpx;
  color: #07111f;
  font-size: 44rpx;
  font-weight: 900;
}

.notice-card,
.scope-card,
.quote-card,
.editor-card,
.tips-card {
  padding: 26rpx;
  margin-bottom: 22rpx;
  border: 2rpx solid rgba(15, 23, 42, 0.08);
  border-radius: 30rpx;
  background: #ffffff;
  box-shadow: 0 18rpx 46rpx rgba(15, 23, 42, 0.06);
}

.notice-card {
  border-color: rgba(239, 68, 68, 0.22);
}

.notice-title,
.tips-title,
.quote-title {
  color: #07111f;
  font-size: 30rpx;
  font-weight: 900;
}

.notice-text,
.quote-content,
.tips-card text,
.scope-label {
  margin-top: 8rpx;
  color: #64748b;
  font-size: 26rpx;
  line-height: 1.65;
}

.scope-value {
  margin-top: 8rpx;
  color: #008c7c;
  font-size: 30rpx;
  font-weight: 900;
}

.quote-card {
  gap: 18rpx;
}

.quote-main {
  flex: 1;
  min-width: 0;
}

.quote-label {
  color: #7b61ff;
  font-size: 23rpx;
  font-weight: 800;
}

.quote-card button {
  width: 120rpx;
  height: 62rpx;
  border-radius: 31rpx;
  color: #64748b;
  background: #eef2f7;
  font-size: 25rpx;
}

.editor-card {
  display: flex;
  flex-direction: column;
  gap: 18rpx;
}

.type-tabs {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12rpx;
  padding: 10rpx;
  border-radius: 26rpx;
  background: #eef2f7;
}

.type-tabs button {
  height: 70rpx;
  border-radius: 20rpx;
  color: #64748b;
  font-size: 27rpx;
  font-weight: 800;
}

.type-tabs button.active {
  color: #008c7c;
  background: #ffffff;
}

.title-input,
.content-input,
.topic-row input {
  box-sizing: border-box;
  width: 100%;
  border: 2rpx solid rgba(15, 23, 42, 0.08);
  border-radius: 24rpx;
  color: #07111f;
  background: #f8fafc;
  font-size: 28rpx;
}

.title-input {
  height: 80rpx;
  padding: 0 22rpx;
}

.content-head {
  justify-content: space-between;
  color: #64748b;
  font-size: 25rpx;
}

.content-input {
  min-height: 360rpx;
  padding: 22rpx;
  line-height: 1.7;
}

.topic-row {
  gap: 14rpx;
}

.topic-row input {
  flex: 1;
  height: 76rpx;
  padding: 0 20rpx;
}

.topic-row button {
  width: 130rpx;
  height: 76rpx;
  border-radius: 26rpx;
  color: #008c7c;
  background: rgba(0, 216, 191, 0.12);
  font-size: 26rpx;
  font-weight: 800;
}

.topic-list {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
}

.topic-list button {
  height: 58rpx;
  padding: 0 18rpx;
  border-radius: 999rpx;
  color: #7b61ff;
  background: rgba(123, 97, 255, 0.12);
  font-size: 24rpx;
  font-weight: 800;
}

.submit-btn {
  height: 86rpx;
  border-radius: 30rpx;
  color: #041311;
  background: #00d8bf;
  font-size: 30rpx;
  font-weight: 900;
}

.submit-btn[disabled] {
  opacity: 0.55;
}
</style>
