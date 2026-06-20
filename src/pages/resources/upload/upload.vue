<script setup lang="ts">
import { computed, ref } from "vue";
import { uploadResource } from "@/api/resources";

interface SelectedFile {
  path: string;
  name: string;
  size: number;
}

const file = ref<SelectedFile | null>(null);
const visibility = ref<"PUBLIC" | "SPACE">("PUBLIC");
const college = ref("");
const major = ref("");
const course = ref("");
const semester = ref("");
const tagsInput = ref("");
const description = ref("");
const uploading = ref(false);

const canSubmit = computed(() => !!file.value && !uploading.value);

function showToast(title: string) {
  uni.showToast({ title, icon: "none" });
}

function formatSize(size: number) {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / 1024 / 1024).toFixed(1)} MB`;
}

function normalizeTags() {
  return tagsInput.value
    .split(/[,，\s]+/)
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 8);
}

function chooseFile() {
  uni.chooseMessageFile({
    count: 1,
    type: "file",
    success(result) {
      const selected = result.tempFiles?.[0];
      if (!selected) return;
      if (selected.size > 50 * 1024 * 1024) {
        showToast("文件不能超过 50MB");
        return;
      }
      file.value = {
        path: selected.path,
        name: selected.name || "未命名文件",
        size: selected.size,
      };
    },
    fail(error) {
      if (!error.errMsg?.includes("cancel")) {
        showToast(error.errMsg || "选择文件失败");
      }
    },
  });
}

async function submitUpload() {
  if (!file.value) {
    showToast("请先选择文件");
    return;
  }
  uploading.value = true;
  try {
    const resource = await uploadResource(file.value.path, {
      visibility: visibility.value,
      college: college.value.trim() || undefined,
      major: major.value.trim() || undefined,
      course: course.value.trim() || undefined,
      semester: semester.value.trim() || undefined,
      tags: normalizeTags(),
      description: description.value.trim() || undefined,
    });
    uni.showToast({ title: "上传成功", icon: "success" });
    setTimeout(() => {
      uni.redirectTo({ url: `/pages/resources/detail/detail?id=${resource.id}` });
    }, 450);
  } catch (error) {
    showToast(error instanceof Error ? error.message : "上传失败");
  } finally {
    uploading.value = false;
  }
}

function goBack() {
  const pages = getCurrentPages();
  if (pages.length > 1) uni.navigateBack();
  else uni.reLaunch({ url: "/pages/resources/resources" });
}
</script>

<template>
  <view class="page">
    <view class="topbar">
      <button class="nav-btn" @tap="goBack">返回</button>
      <text class="top-title">上传资源</text>
      <view class="spacer" />
    </view>

    <view class="form-card">
      <button class="file-picker" @tap="chooseFile">
        <text class="file-name">{{ file?.name || "选择文件" }}</text>
        <text class="file-meta">{{ file ? formatSize(file.size) : "支持文档、图片、压缩包等学习资料" }}</text>
      </button>

      <view class="segmented">
        <button :class="{ active: visibility === 'PUBLIC' }" @tap="visibility = 'PUBLIC'">公开</button>
        <button :class="{ active: visibility === 'SPACE' }" @tap="visibility = 'SPACE'">学习圈</button>
      </view>

      <input v-model="college" placeholder="学院（选填）" />
      <input v-model="major" placeholder="专业（选填）" />
      <input v-model="course" placeholder="课程（选填）" />
      <input v-model="semester" placeholder="学期（选填）" />
      <input v-model="tagsInput" placeholder="标签，用空格或逗号分隔" />
      <textarea v-model="description" placeholder="资源说明" maxlength="500" />

      <button class="submit" :disabled="!canSubmit" :loading="uploading" @tap="submitUpload">
        {{ uploading ? "上传中..." : "上传" }}
      </button>
    </view>
  </view>
</template>

<style scoped>
.page {
  min-height: 100vh;
  padding: 28rpx 28rpx 72rpx;
  background: #f6f8fb;
}
.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 28rpx;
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
  font-size: 36rpx;
  font-weight: 900;
}
.form-card {
  display: flex;
  flex-direction: column;
  gap: 18rpx;
  padding: 30rpx;
  border: 2rpx solid rgba(15, 23, 42, 0.08);
  border-radius: 30rpx;
  background: #ffffff;
}
.file-picker {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  min-height: 136rpx;
  padding: 22rpx;
  border-radius: 24rpx;
  color: #07111f;
  background: rgba(0, 216, 191, 0.12);
  text-align: left;
}
.file-name,
.file-meta {
  display: block;
}
.file-name {
  font-size: 30rpx;
  font-weight: 900;
}
.file-meta {
  margin-top: 8rpx;
  color: #64748b;
  font-size: 24rpx;
}
input,
textarea {
  box-sizing: border-box;
  width: 100%;
  border-radius: 22rpx;
  background: #f6f8fb;
  color: #07111f;
  font-size: 28rpx;
}
input {
  height: 86rpx;
  padding: 0 22rpx;
}
textarea {
  height: 170rpx;
  padding: 20rpx 22rpx;
}
.segmented {
  display: flex;
  gap: 12rpx;
}
.segmented button {
  flex: 1;
  height: 72rpx;
  border-radius: 22rpx;
  color: #64748b;
  background: #eef2f7;
  font-size: 26rpx;
  font-weight: 800;
}
.segmented button.active {
  color: #041311;
  background: #00d8bf;
}
.submit {
  height: 88rpx;
  border-radius: 44rpx;
  color: #041311;
  background: #00d8bf;
  font-size: 31rpx;
  font-weight: 900;
}
button[disabled] {
  opacity: 0.55;
}
</style>
