<script setup lang="ts">
import { ref } from "vue";
import { onLoad, onPullDownRefresh, onReachBottom } from "@dcloudio/uni-app";
import { getResourcePreviewText, getResources } from "@/api/resources";
import type { ResourceVO } from "@/types/resource";

const resources = ref<ResourceVO[]>([]);
const loading = ref(false);
const hasMore = ref(true);
const activeType = ref<"all" | "doc" | "sheet" | "image" | "archive">("all");

const typeTabs = [
  { key: "all", label: "全部" },
  { key: "doc", label: "文档" },
  { key: "sheet", label: "表格" },
  { key: "image", label: "图片" },
  { key: "archive", label: "压缩包" },
] as const;

function formatSize(size: number) {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / 1024 / 1024).toFixed(1)} MB`;
}

function formatTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "刚刚";
  return `${date.getMonth() + 1}-${date.getDate()}`;
}

function matchesType(resource: ResourceVO) {
  const type = resource.fileType.toLowerCase();
  if (activeType.value === "doc") return ["pdf", "doc", "docx", "ppt", "pptx", "md", "markdown"].includes(type);
  if (activeType.value === "sheet") return ["xls", "xlsx", "csv"].includes(type);
  if (activeType.value === "image") return ["jpg", "jpeg", "png", "gif", "webp"].includes(type);
  if (activeType.value === "archive") return ["zip", "rar", "7z"].includes(type);
  return true;
}

function visibleResources() {
  return resources.value.filter(matchesType);
}

async function loadResources(reset = false) {
  if (loading.value) return;
  loading.value = true;
  try {
    const last = resources.value[resources.value.length - 1];
    const list = await getResources({
      cursor: reset ? undefined : last?.id,
      limit: 10,
    });
    resources.value = reset ? list : [...resources.value, ...list];
    hasMore.value = list.length >= 10;
  } catch (error) {
    uni.showToast({ title: error instanceof Error ? error.message : "资源加载失败", icon: "none" });
  } finally {
    loading.value = false;
    uni.stopPullDownRefresh();
  }
}

function switchType(value: typeof activeType.value) {
  activeType.value = value;
}

function findResource(id: number) {
  return resources.value.find((item) => item.id === id);
}

async function previewResourceById(id: number) {
  const resource = findResource(id);
  if (!resource) {
    uni.showToast({ title: `资源 ${id} 不在当前列表`, icon: "none" });
    return;
  }
  try {
    const preview = await getResourcePreviewText(resource.id);
    uni.showModal({
      title: preview.fileName,
      content: preview.content ? preview.content.slice(0, 900) : "该资源暂时没有可预览文本。",
      showCancel: false,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "暂不可预览";
    uni.showModal({
      title: "预览失败",
      content: message.includes("资源不存在")
        ? "资源记录存在，但后端读取源文件失败。请检查对象存储文件是否存在，或重新上传该资源。"
        : message,
      showCancel: false,
    });
  }
}

function openResourceById(id: number) {
  if (!Number.isFinite(id) || id <= 0) {
    uni.showToast({ title: "资源参数错误", icon: "none" });
    return;
  }
  uni.navigateTo({
    url: `/pages/resources/detail/detail?id=${id}`,
    fail: (error) => {
      uni.showModal({
        title: "页面打开失败",
        content: error.errMsg || `无法打开资源详情：${id}`,
        showCancel: false,
      });
    },
  });
}

function handleResourceCardTap(event: { currentTarget?: { dataset?: Record<string, unknown> } }) {
  openResourceById(Number(event.currentTarget?.dataset?.id));
}

function handleResourceDetailTap(event: { currentTarget?: { dataset?: Record<string, unknown> } }) {
  openResourceById(Number(event.currentTarget?.dataset?.id));
}

function handleResourcePreviewTap(event: { currentTarget?: { dataset?: Record<string, unknown> } }) {
  void previewResourceById(Number(event.currentTarget?.dataset?.id));
}

function goSquare() {
  uni.reLaunch({ url: "/pages/square/square" });
}

function goUpload() {
  uni.navigateTo({ url: "/pages/resources/upload/upload" });
}

onLoad(() => {
  void loadResources(true);
});

onPullDownRefresh(() => {
  hasMore.value = true;
  void loadResources(true);
});

onReachBottom(() => {
  if (hasMore.value) void loadResources(false);
});
</script>

<template>
  <view class="page">
    <view class="topbar">
      <view>
        <text class="eyebrow">Study Resources</text>
        <text class="title">学习资源</text>
      </view>
      <button class="nav-btn" @click="goSquare">广场</button>
    </view>

    <button class="upload-btn" @tap="goUpload">上传资源</button>

    <view class="tabs">
      <button
        v-for="item in typeTabs"
        :key="item.key"
        class="tab"
        :class="{ active: activeType === item.key }"
        @click="switchType(item.key)"
      >
        {{ item.label }}
      </button>
    </view>

    <view v-if="visibleResources().length === 0 && !loading" class="empty-card">
      <text class="empty-title">暂无资源</text>
      <text class="empty-text">换个分类或下拉刷新试试。</text>
    </view>

    <view class="list">
      <view v-for="resource in visibleResources()" :key="resource.id" class="resource-card" :data-id="resource.id" @tap="handleResourceCardTap">
        <view class="card-head">
          <view class="file-icon">{{ resource.fileType.toUpperCase().slice(0, 4) }}</view>
          <view class="main">
            <text class="file-name">{{ resource.fileName }}</text>
            <text class="file-meta">
              {{ formatSize(resource.fileSize) }} · {{ formatTime(resource.createdAt) }} · {{ resource.uploader?.nickname || "匿名" }}
            </text>
          </view>
        </view>

        <text v-if="resource.description" class="desc">{{ resource.description }}</text>

        <view v-if="resource.tags?.length" class="tag-row">
          <text v-for="tag in resource.tags" :key="tag" class="tag">{{ tag }}</text>
        </view>

        <view class="stats">
          <text>下载 {{ resource.downloadCount }}</text>
          <text>收藏 {{ resource.collectCount }}</text>
          <text v-if="resource.course">{{ resource.course }}</text>
        </view>

        <view class="resource-actions">
          <button class="detail-btn" :data-id="resource.id" @tap.stop="handleResourceDetailTap">查看详情</button>
          <button class="preview-btn" :data-id="resource.id" @tap.stop="handleResourcePreviewTap">预览文本</button>
        </view>
      </view>
    </view>

    <view v-if="loading" class="state-text">加载中...</view>
    <view v-else-if="!hasMore && resources.length > 0" class="state-text">已经到底了</view>
  </view>
</template>

<style scoped>
.page {
  min-height: 100vh;
  padding: 34rpx 28rpx 70rpx;
  background: #f6f8fb;
}

.topbar,
.card-head,
.stats {
  display: flex;
  align-items: center;
}

.topbar {
  justify-content: space-between;
  margin-bottom: 28rpx;
}

.eyebrow,
.title,
.file-name,
.file-meta,
.desc {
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

.nav-btn {
  height: 66rpx;
  padding: 0 24rpx;
  border-radius: 33rpx;
  color: #008c7c;
  background: rgba(0, 216, 191, 0.12);
  font-size: 26rpx;
  font-weight: 800;
}

.upload-btn {
  width: 100%;
  height: 82rpx;
  margin-bottom: 20rpx;
  border-radius: 33rpx;
  color: #041311;
  background: #00d8bf;
  font-size: 29rpx;
  font-weight: 900;
}

.tabs {
  display: flex;
  gap: 10rpx;
  padding: 10rpx;
  margin-bottom: 24rpx;
  border-radius: 26rpx;
  background: #eef2f7;
  overflow-x: auto;
}

.tab {
  min-width: 112rpx;
  height: 70rpx;
  border-radius: 20rpx;
  color: #64748b;
  font-size: 26rpx;
  font-weight: 800;
}

.tab.active {
  color: #008c7c;
  background: #ffffff;
}

.list {
  display: flex;
  flex-direction: column;
  gap: 22rpx;
}

.resource-card,
.empty-card {
  border: 2rpx solid rgba(15, 23, 42, 0.08);
  border-radius: 30rpx;
  background: #ffffff;
  box-shadow: 0 18rpx 46rpx rgba(15, 23, 42, 0.06);
}

.resource-card {
  padding: 28rpx;
}

.card-head {
  gap: 18rpx;
}

.file-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 84rpx;
  height: 84rpx;
  border-radius: 24rpx;
  color: #7b61ff;
  background: rgba(123, 97, 255, 0.12);
  font-size: 22rpx;
  font-weight: 900;
}

.main {
  flex: 1;
  min-width: 0;
}

.file-name {
  color: #07111f;
  font-size: 31rpx;
  font-weight: 900;
  line-height: 1.35;
}

.file-meta {
  margin-top: 8rpx;
  color: #94a3b8;
  font-size: 23rpx;
}

.desc {
  margin-top: 20rpx;
  color: #475569;
  font-size: 27rpx;
  line-height: 1.6;
}

.tag-row,
.stats {
  flex-wrap: wrap;
  gap: 10rpx;
  margin-top: 20rpx;
}

.tag,
.stats text {
  padding: 7rpx 14rpx;
  border-radius: 16rpx;
  font-size: 24rpx;
}

.tag {
  color: #008c7c;
  background: rgba(0, 216, 191, 0.12);
}

.stats text {
  color: #64748b;
  background: #f6f8fb;
}

.resource-actions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14rpx;
  margin-top: 24rpx;
}

.preview-btn,
.detail-btn {
  height: 76rpx;
  border-radius: 38rpx;
  font-size: 27rpx;
  font-weight: 900;
}

.preview-btn {
  color: #041311;
  background: #00d8bf;
}

.detail-btn {
  color: #008c7c;
  background: rgba(0, 216, 191, 0.12);
}

.empty-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12rpx;
  padding: 70rpx 32rpx;
}

.empty-title {
  color: #07111f;
  font-size: 34rpx;
  font-weight: 900;
}

.empty-text,
.state-text {
  color: #64748b;
  font-size: 26rpx;
}

.state-text {
  padding: 28rpx 0;
  text-align: center;
}
</style>
