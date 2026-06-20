<script setup lang="ts">
import { ref } from "vue";
import { onLoad, onPullDownRefresh, onReachBottom } from "@dcloudio/uni-app";
import { adminDeleteSpace, getAdminSpaces, setSpaceStatus } from "@/api/admin";
import type { SpaceVO } from "@/types/space";

const spaces = ref<SpaceVO[]>([]);
const loading = ref(false);
const hasMore = ref(true);
const keyword = ref("");

async function loadSpaces(reset = false) {
  if (loading.value) return;
  loading.value = true;
  try {
    const last = spaces.value[spaces.value.length - 1];
    const list = await getAdminSpaces({ keyword: keyword.value.trim() || undefined, cursor: reset ? undefined : last?.id, limit: 20 });
    spaces.value = reset ? list : [...spaces.value, ...list];
    hasMore.value = list.length >= 20;
  } catch (error) {
    uni.showToast({ title: error instanceof Error ? error.message : "学习圈列表加载失败", icon: "none" });
  } finally {
    loading.value = false;
    uni.stopPullDownRefresh();
  }
}

function updateStatus(space: SpaceVO) {
  void setSpaceStatus(space.id, space.status === 1 ? 0 : 1).then(() => loadSpaces(true)).catch((e) => uni.showToast({ title: e.message || "操作失败", icon: "none" }));
}
function dismiss(space: SpaceVO) {
  uni.showModal({ title: "解散学习圈", content: `确认解散 ${space.name}？`, success: (res) => { if (res.confirm) void adminDeleteSpace(space.id).then(() => loadSpaces(true)); } });
}
function search() { spaces.value = []; hasMore.value = true; void loadSpaces(true); }
function goBack() { uni.navigateBack({ fail: () => uni.reLaunch({ url: "/pages/admin/dashboard/dashboard" }) }); }
onLoad(() => loadSpaces(true)); onPullDownRefresh(() => loadSpaces(true)); onReachBottom(() => { if (hasMore.value) void loadSpaces(false); });
</script>
<template><view class="page"><view class="topbar"><button @tap="goBack">返回</button><text>学习圈管理</text><view /></view><view class="search-row"><input v-model="keyword" placeholder="搜索学习圈" @confirm="search"/><button @tap="search">搜索</button></view><view class="list"><view v-for="space in spaces" :key="space.id" class="card"><text class="title">{{ space.name }}</text><text class="meta">{{ space.category }} · 状态 {{ space.status }} · {{ space.memberCount }} 成员</text><text class="content">{{ space.description || "暂无简介" }}</text><view class="actions"><button @tap="updateStatus(space)">{{ space.status === 1 ? "停用" : "启用" }}</button><button @tap="dismiss(space)">解散</button></view></view></view><view v-if="loading" class="state">加载中...</view></view></template>
<style scoped>.page{min-height:100vh;padding:28rpx;background:#f6f8fb}.topbar,.search-row,.actions{display:flex;align-items:center;gap:14rpx}.topbar{justify-content:space-between;margin-bottom:20rpx}.topbar button,.topbar view{width:110rpx}.topbar text{font-size:34rpx;font-weight:900}.search-row{margin-bottom:20rpx}.search-row input{flex:1;height:78rpx;padding:0 20rpx;border-radius:22rpx;background:#fff}.search-row button,.actions button{height:70rpx;border-radius:22rpx;background:#00d8bf;color:#041311;font-weight:900}.list{display:flex;flex-direction:column;gap:18rpx}.card{padding:24rpx;border-radius:28rpx;background:#fff}.title,.meta,.content{display:block}.title{font-size:30rpx;font-weight:900}.meta{margin-top:8rpx;color:#64748b;font-size:24rpx}.content{margin-top:12rpx;color:#475569;font-size:26rpx}.actions{margin-top:18rpx}.actions button{flex:1}.state{text-align:center;color:#64748b;padding:30rpx}</style>
