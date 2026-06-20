<script setup lang="ts">
import { ref } from "vue";
import { onLoad, onPullDownRefresh, onReachBottom } from "@dcloudio/uni-app";
import AppIcon from "@/components/AppIcon.vue";
import AppTabBar from "@/components/AppTabBar.vue";
import AppTopBar from "@/components/AppTopBar.vue";
import { getResources } from "@/api/resources";
import { getSpaces, joinSpace, leaveSpace } from "@/api/spaces";
import { useAuthStore } from "@/stores/auth";
import type { ResourceVO } from "@/types/resource";
import type { SpaceVO } from "@/types/space";

const authStore = useAuthStore();
const spaces = ref<SpaceVO[]>([]);
const resources = ref<ResourceVO[]>([]);
const loading = ref(false);
const resourceLoading = ref(false);
const hasMore = ref(true);
const category = ref<"all" | "INTEREST" | "CLASS" | "PROJECT">("all");

const featureItems = [
  { label: "学习小组", icon: "users", tone: "blue", category: "all" },
  { label: "参考资料", icon: "book", tone: "purple", category: "CLASS" },
  { label: "备考资源", icon: "cap", tone: "orange", category: "PROJECT" },
] as const;

function categoryText(value: string) {
  if (value === "INTEREST") return "兴趣";
  if (value === "CLASS") return "课程";
  if (value === "PROJECT") return "项目";
  return "圈子";
}

function formatFileSize(bytes: number) {
  if (!bytes) return "0 KB";
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function fileType(resource: ResourceVO) {
  return (resource.fileType || resource.fileName.split(".").pop() || "FILE").toUpperCase();
}

async function loadSpaces(reset = false) {
  if (loading.value) return;
  loading.value = true;
  try {
    const last = spaces.value[spaces.value.length - 1];
    const list = await getSpaces({
      category: category.value === "all" ? undefined : category.value,
      cursor: reset ? undefined : last?.id,
      limit: 10,
    });
    spaces.value = reset ? list : [...spaces.value, ...list];
    hasMore.value = list.length >= 10;
  } catch (error) {
    uni.showToast({ title: error instanceof Error ? error.message : "学习圈加载失败", icon: "none" });
  } finally {
    loading.value = false;
    uni.stopPullDownRefresh();
  }
}

async function loadResources() {
  resourceLoading.value = true;
  try {
    resources.value = await getResources({ limit: 4 });
  } catch (error) {
    uni.showToast({ title: error instanceof Error ? error.message : "资源加载失败", icon: "none" });
  } finally {
    resourceLoading.value = false;
  }
}

function switchCategory(value: typeof category.value) {
  if (category.value === value) return;
  category.value = value;
  spaces.value = [];
  hasMore.value = true;
  void loadSpaces(true);
}

function openSpace(space: SpaceVO) {
  uni.navigateTo({ url: `/pages/spaces/detail/detail?id=${space.id}` });
}

function openResource(resource: ResourceVO) {
  uni.navigateTo({ url: `/pages/resources/detail/detail?id=${resource.id}` });
}

function openResources() {
  uni.navigateTo({ url: "/pages/resources/resources" });
}

async function toggleJoin(space: SpaceVO) {
  if (authStore.user?.role === "GUEST") {
    uni.showToast({ title: "请先登录后加入学习圈", icon: "none" });
    return;
  }
  try {
    const updated = space.isMember ? await leaveSpace(space.id).then(() => ({ ...space, isMember: false })) : await joinSpace(space.id);
    Object.assign(space, updated);
    uni.showToast({ title: space.isMember ? "已加入" : "已退出", icon: "success" });
  } catch (error) {
    uni.showToast({ title: error instanceof Error ? error.message : "操作失败", icon: "none" });
  }
}

onLoad(() => {
  void loadSpaces(true);
  void loadResources();
});

onPullDownRefresh(() => {
  hasMore.value = true;
  void Promise.all([loadSpaces(true), loadResources()]);
});

onReachBottom(() => {
  if (hasMore.value) void loadSpaces(false);
});
</script>

<template>
  <view class="shell">
    <AppTopBar title="Campus Square" home-target="/pages/square/square" />

    <view class="page">
      <view class="hero">
        <text class="hero-title">学习圈</text>
        <text class="hero-subtitle">探索小组、资料与备考资源</text>
      </view>

      <view class="feature-row">
        <button
          v-for="item in featureItems"
          :key="item.label"
          class="feature"
          :class="item.tone"
          @tap="item.category === 'all' ? switchCategory('all') : switchCategory(item.category)"
        >
          <view class="feature-icon">
            <AppIcon :name="item.icon" :size="36" />
          </view>
          <text>{{ item.label }}</text>
        </button>
      </view>

      <view class="section-title">
        <text>活跃圈子</text>
      </view>

      <view v-if="spaces.length === 0 && !loading" class="empty-card">
        <text class="empty-title">暂无学习圈</text>
        <text class="empty-text">换个分类或下拉刷新试试。</text>
      </view>

      <view class="circle-list">
        <view v-for="space in spaces" :key="space.id" class="circle-card" @tap="openSpace(space)">
          <view class="circle-head">
            <view class="circle-icon">
              <text>{{ space.name.slice(0, 1) }}</text>
            </view>
            <view class="circle-copy">
              <view class="circle-title-row">
                <text class="circle-name">{{ space.name }}</text>
                <text class="member-count">☉ {{ space.memberCount }}</text>
              </view>
              <text class="circle-desc">{{ space.description || space.postNotice || "这个学习圈还没有简介。" }}</text>
            </view>
          </view>
          <button class="join-btn" :class="{ joined: space.isMember }" @tap.stop="toggleJoin(space)">
            {{ space.isMember ? "已加入" : "加入圈子" }}
          </button>
          <text class="circle-meta">{{ categoryText(space.category) }} · {{ space.postCount }} 条动态</text>
        </view>
      </view>

      <view class="section-title resource-head">
        <text>最近资源</text>
        <button @tap="openResources">查看全部</button>
      </view>

      <view v-if="resources.length === 0 && !resourceLoading" class="empty-card compact">
        <text class="empty-title">暂无资源</text>
        <text class="empty-text">上传后的资料会展示在这里。</text>
      </view>

      <view class="resource-list">
        <view v-for="resource in resources" :key="resource.id" class="resource-item" @tap="openResource(resource)">
          <view class="file-icon" :class="fileType(resource).includes('PDF') ? 'pdf' : 'doc'">
            <AppIcon name="file" :size="28" />
          </view>
          <view class="resource-copy">
            <text class="resource-title">{{ resource.fileName }}</text>
            <text class="resource-meta">{{ fileType(resource) }} · {{ formatFileSize(resource.fileSize) }}</text>
          </view>
          <AppIcon name="download" :size="27" color="#005bc8" />
        </view>
      </view>

      <view v-if="loading" class="state-text">加载中...</view>
      <view v-else-if="!hasMore && spaces.length > 0" class="state-text">已经到底了</view>
    </view>

    <AppTabBar active="spaces" />
  </view>
</template>

<style scoped>
.shell {
  min-height: 100vh;
  background: #f7f7fb;
}

.page {
  min-height: 100vh;
  padding: 42rpx 34rpx 132rpx;
}

.hero-title,
.hero-subtitle,
.feature text,
.section-title text,
.circle-name,
.circle-desc,
.circle-meta,
.resource-title,
.resource-meta,
.empty-title,
.empty-text {
  display: block;
}

.hero-title {
  color: #0d1118;
  font-size: 50rpx;
  font-weight: 900;
  line-height: 1;
}

.hero-subtitle {
  margin-top: 24rpx;
  color: #283447;
  font-size: 28rpx;
}

.feature-row {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 30rpx;
  margin: 72rpx 0 78rpx;
}

.feature {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 22rpx;
  color: #0d1118;
  font-size: 29rpx;
  font-weight: 500;
}

.feature-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 94rpx;
  height: 94rpx;
  border-radius: 28rpx;
  box-shadow: 0 16rpx 34rpx rgba(34, 43, 68, 0.04);
}

.feature.blue .feature-icon {
  color: #005bc8;
  background: #edf4ff;
}

.feature.purple .feature-icon {
  color: #4b43d8;
  background: #f1efff;
}

.feature.orange .feature-icon {
  color: #a83c08;
  background: #fff0ea;
}

.section-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 28rpx;
}

.section-title text {
  color: #0d1118;
  font-size: 43rpx;
  font-weight: 900;
}

.section-title button {
  color: #005bc8;
  font-size: 26rpx;
  font-weight: 800;
}

.circle-list {
  display: flex;
  flex-direction: column;
  gap: 22rpx;
}

.circle-card {
  padding: 30rpx 24rpx 24rpx;
  border-radius: 30rpx;
  background: #ffffff;
  box-shadow: 0 18rpx 44rpx rgba(34, 43, 68, 0.06);
}

.circle-head {
  display: flex;
  gap: 22rpx;
}

.circle-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 56rpx;
  height: 56rpx;
  flex: 0 0 56rpx;
  border-radius: 50%;
  background: #e6e7ec;
  color: #394150;
  font-size: 24rpx;
  font-weight: 900;
}

.circle-copy {
  flex: 1;
  min-width: 0;
}

.circle-title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18rpx;
}

.circle-name {
  color: #151820;
  font-size: 30rpx;
  font-weight: 600;
}

.member-count {
  color: #283447;
  font-size: 22rpx;
}

.circle-desc {
  margin-top: 22rpx;
  color: #283447;
  font-size: 24rpx;
  line-height: 1.45;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.join-btn {
  width: 100%;
  height: 56rpx;
  margin-top: 20rpx;
  border-radius: 30rpx;
  background: #005bc8;
  color: #ffffff;
  font-size: 24rpx;
  font-weight: 800;
}

.join-btn.joined {
  background: #eef3ff;
  color: #005bc8;
}

.circle-meta {
  margin-top: 16rpx;
  color: #8a91a2;
  font-size: 22rpx;
}

.resource-head {
  margin-top: 72rpx;
}

.resource-list {
  display: flex;
  flex-direction: column;
}

.resource-item {
  display: flex;
  align-items: center;
  gap: 22rpx;
  min-height: 104rpx;
  border-bottom: 1rpx solid #e2e4eb;
}

.file-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 60rpx;
  height: 60rpx;
  border-radius: 50%;
}

.file-icon.pdf {
  color: #c81722;
  background: #fff0f2;
}

.file-icon.doc {
  color: #005bc8;
  background: #dbeaff;
}

.resource-copy {
  flex: 1;
  min-width: 0;
}

.resource-title {
  overflow: hidden;
  color: #151820;
  font-size: 27rpx;
  font-weight: 500;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.resource-meta {
  margin-top: 10rpx;
  color: #283447;
  font-size: 22rpx;
}

.empty-card {
  padding: 56rpx 30rpx;
  border-radius: 30rpx;
  background: #ffffff;
  box-shadow: 0 18rpx 44rpx rgba(34, 43, 68, 0.06);
  text-align: center;
}

.empty-card.compact {
  padding: 40rpx 24rpx;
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
  padding: 28rpx 0;
  text-align: center;
}
</style>
