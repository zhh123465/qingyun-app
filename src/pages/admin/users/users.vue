<script setup lang="ts">
import { ref } from "vue";
import { onLoad, onPullDownRefresh, onReachBottom } from "@dcloudio/uni-app";
import { banUser, changeUserRole, getAdminUsers, unbanUser } from "@/api/admin";
import type { AdminUserItem } from "@/types/admin";

const users = ref<AdminUserItem[]>([]);
const loading = ref(false);
const hasMore = ref(true);
const keyword = ref("");

async function loadUsers(reset = false) {
  if (loading.value) return;
  loading.value = true;
  try {
    const last = users.value[users.value.length - 1];
    const list = await getAdminUsers({ keyword: keyword.value.trim() || undefined, cursor: reset ? undefined : last?.id, limit: 20 });
    users.value = reset ? list : [...users.value, ...list];
    hasMore.value = list.length >= 20;
  } catch (error) {
    uni.showToast({ title: error instanceof Error ? error.message : "用户列表加载失败", icon: "none" });
  } finally {
    loading.value = false;
    uni.stopPullDownRefresh();
  }
}

async function toggleBan(user: AdminUserItem) {
  try {
    if (user.status === 0) {
      await unbanUser(user.id);
      user.status = 1;
    } else {
      await banUser(user.id);
      user.status = 0;
    }
    uni.showToast({ title: "已更新", icon: "success" });
  } catch (error) {
    uni.showToast({ title: error instanceof Error ? error.message : "操作失败", icon: "none" });
  }
}

async function setRole(user: AdminUserItem) {
  const roles = ["USER", "MODERATOR", "ADMIN", "SUPER_ADMIN"];
  uni.showActionSheet({
    itemList: roles,
    success: async (res) => {
      try {
        await changeUserRole(user.id, roles[res.tapIndex]);
        user.role = roles[res.tapIndex];
        uni.showToast({ title: "角色已更新", icon: "success" });
      } catch (error) {
        uni.showToast({ title: error instanceof Error ? error.message : "操作失败", icon: "none" });
      }
    },
  });
}

function search() { users.value = []; hasMore.value = true; void loadUsers(true); }
function goBack() { uni.navigateBack({ fail: () => uni.reLaunch({ url: "/pages/admin/dashboard/dashboard" }) }); }
onLoad(() => loadUsers(true));
onPullDownRefresh(() => loadUsers(true));
onReachBottom(() => { if (hasMore.value) void loadUsers(false); });
</script>

<template>
  <view class="page">
    <view class="topbar"><button @tap="goBack">返回</button><text>用户管理</text><view /></view>
    <view class="search-row"><input v-model="keyword" placeholder="搜索昵称/邮箱" confirm-type="search" @confirm="search" /><button @tap="search">搜索</button></view>
    <view class="list">
      <view v-for="user in users" :key="user.id" class="card">
        <text class="title">{{ user.nickname }} · {{ user.role }}</text>
        <text class="meta">{{ user.email }} · 状态 {{ user.status }}</text>
        <view class="actions"><button @tap="setRole(user)">角色</button><button @tap="toggleBan(user)">{{ user.status === 0 ? "解禁" : "封禁" }}</button></view>
      </view>
    </view>
    <view v-if="loading" class="state">加载中...</view>
  </view>
</template>

<style scoped>
.page{min-height:100vh;padding:28rpx;background:#f6f8fb}.topbar,.search-row,.actions{display:flex;align-items:center;gap:14rpx}.topbar{justify-content:space-between;margin-bottom:20rpx}.topbar button,.topbar view{width:110rpx}.topbar text{font-size:34rpx;font-weight:900;color:#07111f}.search-row{margin-bottom:20rpx}.search-row input{flex:1;height:78rpx;padding:0 20rpx;border-radius:22rpx;background:#fff}.search-row button,.actions button{height:70rpx;border-radius:22rpx;background:#00d8bf;color:#041311;font-weight:900}.list{display:flex;flex-direction:column;gap:18rpx}.card{padding:24rpx;border-radius:28rpx;background:#fff;box-shadow:0 14rpx 38rpx rgba(15,23,42,.06)}.title,.meta{display:block}.title{font-size:30rpx;font-weight:900;color:#07111f}.meta{margin-top:8rpx;color:#64748b;font-size:24rpx}.actions{margin-top:18rpx}.actions button{flex:1}.state{padding:30rpx;text-align:center;color:#64748b}
</style>
