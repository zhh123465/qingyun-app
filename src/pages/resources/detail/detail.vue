<script setup lang="ts">
import { computed, ref } from "vue";
import { onLoad, onPullDownRefresh } from "@dcloudio/uni-app";
import { getDownloadUrl, getPreviewUrl, getResourceById, getResourcePreviewText } from "@/api/resources";
import { useAuthStore } from "@/stores/auth";
import type { ResourcePreviewVO, ResourceVO } from "@/types/resource";

const authStore = useAuthStore();
const resourceId = ref<number | null>(null);
const resource = ref<ResourceVO | null>(null);
const preview = ref<ResourcePreviewVO | null>(null);
const loading = ref(false);
const previewLoading = ref(false);
const downloadLoading = ref(false);
const errorText = ref("");
const previewError = ref("");

const isUploader = computed(() => Boolean(resource.value && resource.value.uploaderId === authStore.user?.id));

function formatSize(size?: number) {
  const value = Number(size || 0);
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${(value / 1024 / 1024).toFixed(1)} MB`;
}

function formatDate(value?: string) {
  if (!value) return "未知";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value.split("T")[0] || value;
  return `${date.getFullYear()}-${`${date.getMonth() + 1}`.padStart(2, "0")}-${`${date.getDate()}`.padStart(2, "0")}`;
}

function visibilityLabel(value?: string) {
  if (value === "PUBLIC") return "公开";
  if (value === "SPACE") return "学习圈";
  if (value === "PRIVATE") return "私有";
  return value || "未知";
}

async function loadResource() {
  if (!resourceId.value) return;
  loading.value = true;
  errorText.value = "";
  try {
    resource.value = await getResourceById(resourceId.value);
  } catch (error) {
    resource.value = null;
    errorText.value = error instanceof Error ? error.message : "资源加载失败";
    uni.showToast({ title: errorText.value, icon: "none" });
  } finally {
    loading.value = false;
    uni.stopPullDownRefresh();
  }
}

async function loadPreview() {
  if (!resource.value || previewLoading.value) return;
  previewLoading.value = true;
  previewError.value = "";
  try {
    preview.value = await getResourcePreviewText(resource.value.id);
  } catch (error) {
    const message = error instanceof Error ? error.message : "暂不可预览";
    previewError.value = message.includes("资源不存在")
      ? "资源记录存在，但后端读取源文件失败。请检查对象存储文件是否存在，或重新上传该资源。"
      : message;
    uni.showModal({ title: "预览失败", content: previewError.value, showCancel: false });
  } finally {
    previewLoading.value = false;
  }
}

async function copyUrl(action: "download" | "preview") {
  if (!resource.value) return;
  try {
    const url = action === "download" ? await getDownloadUrl(resource.value.id) : await getPreviewUrl(resource.value.id);
    uni.setClipboardData({
      data: url,
      success: () => {
        uni.showToast({ title: action === "download" ? "下载链接已复制" : "预览链接已复制", icon: "none" });
      },
    });
  } catch (error) {
    uni.showModal({
      title: "链接获取失败",
      content: error instanceof Error ? error.message : "请确认已登录，并检查后端签名链接接口。",
      showCancel: false,
    });
  }
}

async function downloadFile() {
  if (!resource.value || downloadLoading.value) return;
  downloadLoading.value = true;
  try {
    const url = await getDownloadUrl(resource.value.id);
    uni.downloadFile({
      url,
      success: (result) => {
        if (result.statusCode >= 200 && result.statusCode < 300) {
          uni.openDocument({
            filePath: result.tempFilePath,
            showMenu: true,
            fail: () => {
              uni.setClipboardData({ data: url });
              uni.showToast({ title: "文件已下载，链接也已复制", icon: "none" });
            },
          });
          void loadResource();
        } else {
          uni.setClipboardData({ data: url });
          uni.showToast({ title: `下载失败(${result.statusCode})，链接已复制`, icon: "none" });
        }
      },
      fail: () => {
        uni.setClipboardData({ data: url });
        uni.showToast({ title: "下载受限，链接已复制", icon: "none" });
      },
      complete: () => {
        downloadLoading.value = false;
      },
    });
  } catch (error) {
    downloadLoading.value = false;
    uni.showModal({
      title: "下载失败",
      content: error instanceof Error ? error.message : "请确认已登录，并检查后端文件存储。",
      showCancel: false,
    });
  }
}

function goBack() {
  const pages = getCurrentPages();
  if (pages.length > 1) {
    uni.navigateBack();
  } else {
    uni.reLaunch({ url: "/pages/resources/resources" });
  }
}

onLoad((query) => {
  const id = Number(query?.id);
  if (!Number.isFinite(id) || id <= 0) {
    errorText.value = "资源参数错误";
    uni.showToast({ title: errorText.value, icon: "none" });
    return;
  }
  resourceId.value = id;
  void loadResource();
});

onPullDownRefresh(() => {
  void loadResource();
});
</script>

<template>
  <view class="page">
    <view class="topbar">
      <button class="nav-btn" @tap="goBack">返回</button>
      <text class="top-title">资源详情</text>
      <view class="spacer" />
    </view>

    <view v-if="loading && !resource" class="state-card">加载中...</view>

    <view v-else-if="resource" class="content">
      <view class="resource-card">
        <view class="file-head">
          <view class="file-icon">{{ resource.fileType.toUpperCase().slice(0, 4) }}</view>
          <view class="file-main">
            <text class="file-name">{{ resource.fileName }}</text>
            <text class="file-meta">{{ visibilityLabel(resource.visibility) }} · {{ formatSize(resource.fileSize) }}</text>
          </view>
        </view>

        <text v-if="resource.description" class="desc">{{ resource.description }}</text>

        <view class="info-grid">
          <view>
            <text class="info-label">上传者</text>
            <text class="info-value">{{ resource.uploader?.nickname || "匿名" }}</text>
          </view>
          <view>
            <text class="info-label">上传时间</text>
            <text class="info-value">{{ formatDate(resource.createdAt) }}</text>
          </view>
          <view>
            <text class="info-label">下载</text>
            <text class="info-value">{{ resource.downloadCount }} 次</text>
          </view>
          <view>
            <text class="info-label">收藏</text>
            <text class="info-value">{{ resource.collectCount }} 次</text>
          </view>
        </view>

        <view v-if="resource.college || resource.major || resource.course || resource.semester" class="meta-list">
          <text v-if="resource.college">{{ resource.college }}</text>
          <text v-if="resource.major">{{ resource.major }}</text>
          <text v-if="resource.course">{{ resource.course }}</text>
          <text v-if="resource.semester">{{ resource.semester }}</text>
        </view>

        <view v-if="resource.tags?.length" class="tag-row">
          <text v-for="tag in resource.tags" :key="tag" class="tag">{{ tag }}</text>
        </view>

        <view class="actions">
          <button class="primary-btn" :loading="downloadLoading" @tap="downloadFile">下载 / 打开</button>
          <button class="secondary-btn" @tap="copyUrl('download')">复制下载链接</button>
          <button class="secondary-btn" @tap="copyUrl('preview')">复制预览链接</button>
        </view>

        <text v-if="isUploader" class="owner-tip">这是你上传的资源。</text>
      </view>

      <view class="preview-card">
        <view class="section-head">
          <text>文本预览</text>
          <button :loading="previewLoading" @tap="loadPreview">加载预览</button>
        </view>
        <text v-if="preview?.content" class="preview-text">{{ preview.content }}</text>
        <text v-else-if="previewError" class="empty-preview error">{{ previewError }}</text>
        <text v-else class="empty-preview">点击加载预览。若源文件缺失或后端存储不可读，会显示具体错误。</text>
      </view>
    </view>

    <view v-else class="state-card">{{ errorText || "资源不存在或已被删除" }}</view>
  </view>
</template>

<style scoped>
.page {
  min-height: 100vh;
  padding: 28rpx 28rpx 72rpx;
  background: #f6f8fb;
}

.topbar,
.file-head,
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

.content {
  display: flex;
  flex-direction: column;
  gap: 22rpx;
}

.resource-card,
.preview-card,
.state-card {
  padding: 28rpx;
  border: 2rpx solid rgba(15, 23, 42, 0.08);
  border-radius: 30rpx;
  background: #ffffff;
  box-shadow: 0 18rpx 46rpx rgba(15, 23, 42, 0.06);
}

.state-card {
  padding: 70rpx 32rpx;
  color: #64748b;
  text-align: center;
  font-size: 28rpx;
}

.file-head {
  gap: 18rpx;
}

.file-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 92rpx;
  height: 92rpx;
  border-radius: 28rpx;
  color: #7b61ff;
  background: rgba(123, 97, 255, 0.12);
  font-size: 23rpx;
  font-weight: 900;
}

.file-main {
  flex: 1;
  min-width: 0;
}

.file-name,
.file-meta,
.desc,
.info-label,
.info-value,
.preview-text,
.empty-preview,
.owner-tip {
  display: block;
}

.file-name {
  color: #07111f;
  font-size: 34rpx;
  font-weight: 900;
  line-height: 1.35;
}

.file-meta,
.info-label,
.empty-preview,
.owner-tip {
  margin-top: 8rpx;
  color: #7b8aa0;
  font-size: 24rpx;
}

.empty-preview.error {
  color: #dc2626;
}

.desc {
  margin-top: 22rpx;
  color: #526174;
  font-size: 28rpx;
  line-height: 1.65;
}

.info-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14rpx;
  margin-top: 24rpx;
}

.info-grid view {
  padding: 20rpx;
  border-radius: 22rpx;
  background: #f6f8fb;
}

.info-value {
  margin-top: 8rpx;
  color: #07111f;
  font-size: 27rpx;
  font-weight: 800;
}

.meta-list,
.tag-row {
  display: flex;
  flex-wrap: wrap;
  gap: 10rpx;
  margin-top: 22rpx;
}

.meta-list text,
.tag {
  padding: 8rpx 14rpx;
  border-radius: 999rpx;
  font-size: 23rpx;
  font-weight: 800;
}

.meta-list text {
  color: #008c7c;
  background: rgba(0, 216, 191, 0.12);
}

.tag {
  color: #7b61ff;
  background: rgba(123, 97, 255, 0.12);
}

.actions {
  display: flex;
  flex-direction: column;
  gap: 14rpx;
  margin-top: 28rpx;
}

.primary-btn,
.secondary-btn,
.section-head button {
  height: 76rpx;
  border-radius: 28rpx;
  font-size: 27rpx;
  font-weight: 900;
}

.primary-btn {
  color: #041311;
  background: #00d8bf;
}

.secondary-btn,
.section-head button {
  color: #008c7c;
  background: rgba(0, 216, 191, 0.12);
}

.section-head {
  justify-content: space-between;
  gap: 18rpx;
  margin-bottom: 18rpx;
}

.section-head text {
  color: #07111f;
  font-size: 31rpx;
  font-weight: 900;
}

.section-head button {
  width: 170rpx;
  height: 64rpx;
  font-size: 24rpx;
}

.preview-text {
  max-height: 760rpx;
  color: #334155;
  font-size: 27rpx;
  line-height: 1.75;
  white-space: pre-wrap;
}
</style>
