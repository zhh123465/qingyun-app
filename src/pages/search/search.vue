<script setup lang="ts">
import { ref } from "vue";
import { search } from "@/api/search";
import type { SearchResult } from "@/types/search";

const keyword = ref("");
const activeType = ref("all");
const loading = ref(false);
const searched = ref(false);
const results = ref<SearchResult[]>([]);

const typeTabs = [
  { key: "all", label: "全部" },
  { key: "post", label: "帖子" },
  { key: "resource", label: "资源" },
  { key: "space", label: "学习圈" },
];

function typeLabel(type: string) {
  if (type.toLowerCase().includes("post")) return "帖子";
  if (type.toLowerCase().includes("resource")) return "资源";
  if (type.toLowerCase().includes("space")) return "学习圈";
  return type || "结果";
}

function descriptionOf(item: SearchResult) {
  return item.description || item.author?.nickname || item.category || "暂无摘要";
}

async function doSearch() {
  const value = keyword.value.trim();
  if (!value) {
    uni.showToast({ title: "请输入关键词", icon: "none" });
    return;
  }

  loading.value = true;
  searched.value = true;
  try {
    results.value = await search({
      keyword: value,
      type: activeType.value === "all" ? undefined : activeType.value,
      limit: 20,
    });
  } catch (error) {
    uni.showToast({ title: error instanceof Error ? error.message : "搜索失败", icon: "none" });
  } finally {
    loading.value = false;
  }
}

function switchType(type: string) {
  activeType.value = type;
  if (keyword.value.trim()) void doSearch();
}

function openResult(item: SearchResult) {
  const type = item.type.toLowerCase();
  if (type.includes("post")) {
    uni.navigateTo({ url: `/pages/post/detail?id=${item.id}` });
    return;
  }
  if (type.includes("resource")) {
    uni.navigateTo({ url: `/pages/resources/detail/detail?id=${item.id}` });
    return;
  }
  if (type.includes("space")) {
    uni.reLaunch({ url: "/pages/spaces/spaces" });
    return;
  }
  uni.showToast({ title: "暂不支持打开该结果", icon: "none" });
}

function goSquare() {
  uni.reLaunch({ url: "/pages/square/square" });
}
</script>

<template>
  <view class="page">
    <view class="topbar">
      <view>
        <text class="eyebrow">Search</text>
        <text class="title">搜索</text>
      </view>
      <button class="nav-btn" @tap="goSquare">广场</button>
    </view>

    <view class="search-box">
      <input v-model="keyword" confirm-type="search" placeholder="搜索帖子、资源、学习圈" @confirm="doSearch" />
      <button :loading="loading" @tap="doSearch">搜索</button>
    </view>

    <view class="tabs">
      <button
        v-for="item in typeTabs"
        :key="item.key"
        class="tab"
        :class="{ active: activeType === item.key }"
        @tap="switchType(item.key)"
      >
        {{ item.label }}
      </button>
    </view>

    <view v-if="searched && results.length === 0 && !loading" class="empty-card">
      <text class="empty-title">没有找到结果</text>
      <text class="empty-text">换个关键词或分类再试试。</text>
    </view>

    <view class="list">
      <view v-for="item in results" :key="`${item.type}-${item.id}`" class="result-card" @tap="openResult(item)">
        <view class="result-head">
          <text class="badge">{{ typeLabel(item.type) }}</text>
          <text class="stats" v-if="item.likeCount || item.commentCount || item.downloadCount">
            {{ item.likeCount || item.downloadCount || 0 }} / {{ item.commentCount || item.viewCount || 0 }}
          </text>
        </view>
        <text class="result-title">{{ item.title }}</text>
        <text class="result-desc">{{ descriptionOf(item) }}</text>
      </view>
    </view>

    <view v-if="loading" class="state-text">搜索中...</view>
  </view>
</template>

<style scoped>
.page {
  min-height: 100vh;
  padding: 34rpx 28rpx 70rpx;
  background: #f6f8fb;
}

.topbar,
.search-box,
.tabs,
.result-head {
  display: flex;
  align-items: center;
}

.topbar {
  justify-content: space-between;
  margin-bottom: 24rpx;
}

.eyebrow,
.title,
.result-title,
.result-desc,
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
.search-box button {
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

.search-box {
  gap: 14rpx;
  margin-bottom: 18rpx;
}

.search-box input {
  flex: 1;
  height: 78rpx;
  padding: 0 22rpx;
  border-radius: 26rpx;
  background: #ffffff;
  font-size: 28rpx;
}

.search-box button {
  width: 148rpx;
  height: 78rpx;
}

.tabs {
  gap: 10rpx;
  padding: 10rpx;
  margin-bottom: 24rpx;
  border-radius: 26rpx;
  background: #eef2f7;
}

.tab {
  flex: 1;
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
  gap: 18rpx;
}

.result-card,
.empty-card {
  padding: 28rpx;
  border: 2rpx solid rgba(15, 23, 42, 0.08);
  border-radius: 30rpx;
  background: #ffffff;
  box-shadow: 0 18rpx 46rpx rgba(15, 23, 42, 0.06);
}

.result-head {
  justify-content: space-between;
  margin-bottom: 12rpx;
}

.badge {
  padding: 8rpx 16rpx;
  border-radius: 999rpx;
  color: #008c7c;
  background: rgba(0, 216, 191, 0.12);
  font-size: 22rpx;
  font-weight: 800;
}

.stats,
.result-desc,
.empty-text {
  color: #7b8aa0;
  font-size: 24rpx;
}

.result-title {
  color: #07111f;
  font-size: 30rpx;
  font-weight: 900;
  line-height: 1.4;
}

.result-desc {
  margin-top: 10rpx;
  line-height: 1.6;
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
