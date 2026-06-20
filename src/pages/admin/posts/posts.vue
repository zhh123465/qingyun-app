<script setup lang="ts">
import { ref } from "vue";
import { onLoad, onPullDownRefresh, onReachBottom } from "@dcloudio/uni-app";
import { getAdminPosts, setPostStatus, toggleEssence, togglePin } from "@/api/admin";
import type { PostVO } from "@/types/post";
import { toDisplayText } from "@/utils/content";

const posts = ref<PostVO[]>([]);
const loading = ref(false);
const hasMore = ref(true);
const keyword = ref("");

async function loadPosts(reset = false) {
  if (loading.value) return;
  loading.value = true;
  try {
    const last = posts.value[posts.value.length - 1];
    const list = await getAdminPosts({ keyword: keyword.value.trim() || undefined, cursor: reset ? undefined : last?.id, limit: 20 });
    posts.value = reset ? list : [...posts.value, ...list];
    hasMore.value = list.length >= 20;
  } catch (error) {
    uni.showToast({ title: error instanceof Error ? error.message : "帖子列表加载失败", icon: "none" });
  } finally {
    loading.value = false;
    uni.stopPullDownRefresh();
  }
}

async function runAction(action: () => Promise<void>) {
  try { await action(); uni.showToast({ title: "已更新", icon: "success" }); void loadPosts(true); }
  catch (error) { uni.showToast({ title: error instanceof Error ? error.message : "操作失败", icon: "none" }); }
}

function search() { posts.value = []; hasMore.value = true; void loadPosts(true); }
function goBack() { uni.navigateBack({ fail: () => uni.reLaunch({ url: "/pages/admin/dashboard/dashboard" }) }); }
onLoad(() => loadPosts(true));
onPullDownRefresh(() => loadPosts(true));
onReachBottom(() => { if (hasMore.value) void loadPosts(false); });
</script>

<template>
  <view class="page">
    <view class="topbar"><button @tap="goBack">返回</button><text>帖子管理</text><view /></view>
    <view class="search-row"><input v-model="keyword" placeholder="搜索帖子" confirm-type="search" @confirm="search" /><button @tap="search">搜索</button></view>
    <view class="list">
      <view v-for="post in posts" :key="post.id" class="card">
        <text class="title">{{ toDisplayText(post.title) || "无标题动态" }}</text>
        <text class="meta">{{ post.author?.nickname || "匿名" }} · 状态 {{ post.status }} · 赞 {{ post.likeCount }}</text>
        <text class="content">{{ toDisplayText(post.content) }}</text>
        <view class="actions">
          <button @tap="runAction(() => togglePin(post.id))">{{ post.isPinned ? "取消置顶" : "置顶" }}</button>
          <button @tap="runAction(() => toggleEssence(post.id))">{{ post.isEssence ? "取消精选" : "精选" }}</button>
          <button @tap="runAction(() => setPostStatus(post.id, post.status === 1 ? 0 : 1))">{{ post.status === 1 ? "下架" : "恢复" }}</button>
        </view>
      </view>
    </view>
    <view v-if="loading" class="state">加载中...</view>
  </view>
</template>

<style scoped>
.page{min-height:100vh;padding:28rpx;background:#f6f8fb}.topbar,.search-row,.actions{display:flex;align-items:center;gap:14rpx}.topbar{justify-content:space-between;margin-bottom:20rpx}.topbar button,.topbar view{width:110rpx}.topbar text{font-size:34rpx;font-weight:900}.search-row{margin-bottom:20rpx}.search-row input{flex:1;height:78rpx;padding:0 20rpx;border-radius:22rpx;background:#fff}.search-row button,.actions button{height:70rpx;border-radius:22rpx;background:#00d8bf;color:#041311;font-weight:900}.list{display:flex;flex-direction:column;gap:18rpx}.card{padding:24rpx;border-radius:28rpx;background:#fff}.title,.meta,.content{display:block}.title{font-size:30rpx;font-weight:900;color:#07111f}.meta{margin-top:8rpx;color:#64748b;font-size:24rpx}.content{margin-top:12rpx;color:#475569;font-size:26rpx;line-height:1.55;max-height:120rpx;overflow:hidden}.actions{margin-top:18rpx}.actions button{flex:1;font-size:24rpx}.state{text-align:center;color:#64748b;padding:30rpx}
</style>
