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
    <AppTopBar title="学习圈" home-target="/pages/square/square" />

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
          <AppIcon name="download" :size="27" color="#0058bc" />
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
  background: #faf9fe;
}

.page {
  min-height: 100vh;
  padding: 48rpx 40rpx 152rpx;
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
  color: #1a1b1f;
  font-size: 56rpx;
  font-weight: 600;
  line-height: 68rpx;
}

.hero-subtitle {
  margin-top: 16rpx;
  color: #414755;
  font-size: 32rpx;
  line-height: 48rpx;
}

.feature-row {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 32rpx;
  margin: 48rpx 0 88rpx;
}

.feature {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16rpx;
  color: #1a1b1f;
  font-size: 32rpx;
  font-weight: 500;
}

.feature-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 112rpx;
  height: 112rpx;
  border-radius: 32rpx;
  box-shadow: 0 8rpx 60rpx rgba(0, 0, 0, 0.03);
}

.feature.blue .feature-icon {
  color: #0058bc;
  background: rgba(216, 226, 255, 0.3);
}

.feature.purple .feature-icon {
  color: #4b43d8;
  background: rgba(226, 223, 255, 0.3);
}

.feature.orange .feature-icon {
  color: #a83c08;
  background: rgba(255, 219, 204, 0.3);
}

.section-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 32rpx;
}

.section-title text {
  color: #1a1b1f;
  font-size: 48rpx;
  font-weight: 500;
  line-height: 64rpx;
}

.section-title button {
  color: #0058bc;
  font-size: 28rpx;
  font-weight: 600;
}

.circle-list {
  display: flex;
  flex-direction: column;
  gap: 24rpx;
}

.circle-card {
  padding: 24rpx;
  overflow: hidden;
  border-radius: 48rpx;
  background: rgba(242, 242, 247, 0.8);
  box-shadow: 0 8rpx 60rpx rgba(0, 0, 0, 0.03);
  backdrop-filter: blur(20rpx);
}

.circle-head {
  display: flex;
  gap: 24rpx;
}

.circle-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 56rpx;
  height: 56rpx;
  flex: 0 0 56rpx;
  border-radius: 50%;
  background: #e3e2e7;
  color: #414755;
  font-size: 22rpx;
  font-weight: 700;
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
  color: #1a1b1f;
  font-size: 32rpx;
  font-weight: 500;
  line-height: 48rpx;
}

.member-count {
  color: #414755;
  font-size: 22rpx;
}

.circle-desc {
  margin-top: 16rpx;
  color: #414755;
  font-size: 26rpx;
  line-height: 39rpx;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.join-btn {
  width: 100%;
  height: 60rpx;
  margin-top: 16rpx;
  border-radius: 64rpx;
  background-color: #0058bc !important;
  color: #ffffff;
  font-size: 24rpx;
  font-weight: 500;
}

.join-btn.joined {
  background-color: rgba(216, 226, 255, 0.5) !important;
  color: #0058bc;
}

.circle-meta {
  margin-top: 16rpx;
  color: #8a91a2;
  font-size: 22rpx;
}

.resource-head {
  margin-top: 88rpx;
}

.resource-list {
  display: flex;
  flex-direction: column;
}

.resource-item {
  display: flex;
  align-items: center;
  gap: 24rpx;
  min-height: 116rpx;
  border-bottom: 1rpx solid rgba(193, 198, 215, 0.3);
}

.file-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 80rpx;
  height: 80rpx;
  border-radius: 50%;
}

.file-icon.pdf {
  color: #ba1a1a;
  background: rgba(255, 218, 214, 0.2);
}

.file-icon.doc {
  color: #0058bc;
  background: rgba(0, 112, 235, 0.2);
}

.resource-copy {
  flex: 1;
  min-width: 0;
}

.resource-title {
  overflow: hidden;
  color: #1a1b1f;
  font-size: 32rpx;
  font-weight: 500;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.resource-meta {
  margin-top: 10rpx;
  color: #414755;
  font-size: 22rpx;
}

.empty-card {
  padding: 56rpx 30rpx;
  border-radius: 48rpx;
  background: rgba(242, 242, 247, 0.8);
  box-shadow: 0 8rpx 60rpx rgba(0, 0, 0, 0.03);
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
