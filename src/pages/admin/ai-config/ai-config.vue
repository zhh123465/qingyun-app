<script setup lang="ts">
import { ref } from "vue";
import { onLoad } from "@dcloudio/uni-app";
import { getTenantAiConfig, getTenants, updateTenantAiConfig } from "@/api/tenants";
import type { TenantVO } from "@/types/tenant";
const tenantId=ref<number|null>(null); const tenants=ref<TenantVO[]>([]); const provider=ref(""); const baseUrl=ref(""); const apiKey=ref(""); const model=ref(""); const loading=ref(false);
async function init(id?:number){loading.value=true;try{if(id){tenantId.value=id;}else{tenants.value=await getTenants({limit:20});tenantId.value=tenants.value[0]?.id||null;} if(tenantId.value){const cfg=await getTenantAiConfig(tenantId.value);provider.value=cfg.provider||"";baseUrl.value=cfg.baseUrl||"";apiKey.value=cfg.apiKey||"";model.value=cfg.model||"";}}catch(e){uni.showToast({title:e instanceof Error?e.message:"AI 配置加载失败",icon:"none"});}finally{loading.value=false;}}
async function save(){if(!tenantId.value)return uni.showToast({title:"没有可配置租户",icon:"none"});try{await updateTenantAiConfig(tenantId.value,{provider:provider.value.trim(),baseUrl:baseUrl.value.trim(),apiKey:apiKey.value.trim(),model:model.value.trim()});uni.showToast({title:"已保存",icon:"success"});}catch(e){uni.showToast({title:e instanceof Error?e.message:"保存失败",icon:"none"});}}
function goBack(){uni.navigateBack({fail:()=>uni.reLaunch({url:"/pages/admin/dashboard/dashboard"})});}
onLoad((q)=>init(Number(q?.id)||undefined));
</script>
<template><view class="page"><view class="topbar"><button @tap="goBack">返回</button><text>AI 配置</text><view /></view><view class="form"><text class="hint">租户 ID：{{ tenantId || "无" }}</text><input v-model="provider" placeholder="Provider"/><input v-model="baseUrl" placeholder="Base URL"/><input v-model="model" placeholder="Model"/><input v-model="apiKey" password placeholder="API Key（掩码不修改则保持原值）"/><button :loading="loading" @tap="save">保存配置</button></view></view></template>
<style scoped>.page{min-height:100vh;padding:28rpx;background:#f6f8fb}.topbar{display:flex;align-items:center;justify-content:space-between;margin-bottom:20rpx}.topbar button,.topbar view{width:110rpx}.topbar text{font-size:34rpx;font-weight:900}.form{display:flex;flex-direction:column;gap:16rpx;padding:24rpx;border-radius:28rpx;background:#fff}.hint{color:#64748b;font-size:25rpx}input{height:82rpx;padding:0 20rpx;border-radius:22rpx;background:#f6f8fb;font-size:27rpx}button{height:82rpx;border-radius:24rpx;background:#00d8bf;color:#041311;font-weight:900}</style>
