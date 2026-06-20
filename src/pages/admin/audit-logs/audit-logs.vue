<script setup lang="ts">
import { ref } from "vue";
import { onLoad, onPullDownRefresh, onReachBottom } from "@dcloudio/uni-app";
import { getAuditLogs } from "@/api/admin";
import type { AuditLogVO } from "@/types/admin";
const logs = ref<AuditLogVO[]>([]); const loading = ref(false); const hasMore = ref(true);
async function loadLogs(reset=false){ if(loading.value)return; loading.value=true; try{ const last=logs.value[logs.value.length-1]; const list=await getAuditLogs({cursor:reset?undefined:last?.id,limit:20}); logs.value=reset?list:[...logs.value,...list]; hasMore.value=list.length>=20;}catch(e){uni.showToast({title:e instanceof Error?e.message:"审计日志加载失败",icon:"none"});}finally{loading.value=false;uni.stopPullDownRefresh();}}
function goBack(){uni.navigateBack({fail:()=>uni.reLaunch({url:"/pages/admin/dashboard/dashboard"})});}
onLoad(()=>loadLogs(true)); onPullDownRefresh(()=>loadLogs(true)); onReachBottom(()=>{if(hasMore.value)void loadLogs(false);});
</script>
<template><view class="page"><view class="topbar"><button @tap="goBack">返回</button><text>审计日志</text><view /></view><view class="list"><view v-for="log in logs" :key="log.id" class="card"><text class="title">{{ log.action }} · {{ log.targetType }} #{{ log.targetId }}</text><text class="meta">{{ log.operatorName }} · {{ log.ipAddress }} · {{ log.createdAt }}</text><text class="content">{{ log.detail }}</text></view></view><view v-if="loading" class="state">加载中...</view></view></template>
<style scoped>.page{min-height:100vh;padding:28rpx;background:#f6f8fb}.topbar{display:flex;align-items:center;justify-content:space-between;margin-bottom:20rpx}.topbar button,.topbar view{width:110rpx}.topbar text{font-size:34rpx;font-weight:900}.list{display:flex;flex-direction:column;gap:18rpx}.card{padding:24rpx;border-radius:28rpx;background:#fff}.title,.meta,.content{display:block}.title{font-size:29rpx;font-weight:900}.meta{margin-top:8rpx;color:#64748b;font-size:23rpx}.content{margin-top:12rpx;color:#475569;font-size:25rpx}.state{text-align:center;color:#64748b;padding:30rpx}</style>
