<script setup lang="ts">
import { ref } from "vue";
import { onLoad, onPullDownRefresh, onReachBottom } from "@dcloudio/uni-app";
import { getReports, handleReport } from "@/api/report";
import type { ReportVO } from "@/types/report";

const reports = ref<ReportVO[]>([]);
const loading = ref(false);
const hasMore = ref(true);

async function loadReports(reset = false) {
  if (loading.value) return;
  loading.value = true;
  try {
    const last = reports.value[reports.value.length - 1];
    const list = await getReports({ cursor: reset ? undefined : last?.id, limit: 20 });
    reports.value = reset ? list : [...reports.value, ...list];
    hasMore.value = list.length >= 20;
  } catch (error) {
    uni.showToast({ title: error instanceof Error ? error.message : "举报列表加载失败", icon: "none" });
  } finally {
    loading.value = false;
    uni.stopPullDownRefresh();
  }
}

async function deal(report: ReportVO, status: number) {
  try {
    await handleReport(report.id, { status, note: status === 1 ? "小程序端通过" : "小程序端驳回" });
    report.status = status;
    uni.showToast({ title: "已处理", icon: "success" });
  } catch (error) {
    uni.showToast({ title: error instanceof Error ? error.message : "处理失败", icon: "none" });
  }
}
function goBack(){uni.navigateBack({fail:()=>uni.reLaunch({url:"/pages/admin/dashboard/dashboard"})});}
onLoad(() => loadReports(true)); onPullDownRefresh(() => loadReports(true)); onReachBottom(() => { if (hasMore.value) void loadReports(false); });
</script>
<template><view class="page"><view class="topbar"><button @tap="goBack">返回</button><text>举报处理</text><view /></view><view class="list"><view v-for="item in reports" :key="item.id" class="card"><text class="title">{{ item.targetType }} #{{ item.targetId }} · 状态 {{ item.status }}</text><text class="meta">{{ item.reporterName }} · {{ item.reason }}</text><text class="content">{{ item.description || "无补充说明" }}</text><view class="actions"><button @tap="deal(item, 1)">通过</button><button @tap="deal(item, 2)">驳回</button></view></view></view><view v-if="loading" class="state">加载中...</view></view></template>
<style scoped>.page{min-height:100vh;padding:28rpx;background:#f6f8fb}.topbar,.actions{display:flex;align-items:center;gap:14rpx}.topbar{justify-content:space-between;margin-bottom:20rpx}.topbar button,.topbar view{width:110rpx}.topbar text{font-size:34rpx;font-weight:900}.list{display:flex;flex-direction:column;gap:18rpx}.card{padding:24rpx;border-radius:28rpx;background:#fff}.title,.meta,.content{display:block}.title{font-size:30rpx;font-weight:900}.meta{margin-top:8rpx;color:#64748b;font-size:24rpx}.content{margin-top:12rpx;color:#475569;font-size:26rpx}.actions{margin-top:18rpx}.actions button{flex:1;height:70rpx;border-radius:22rpx;background:#00d8bf;color:#041311;font-weight:900}.state{text-align:center;color:#64748b;padding:30rpx}</style>
