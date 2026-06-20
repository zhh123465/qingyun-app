const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CHINESE_PATTERN = /[\u4e00-\u9fff]/;

export function validateEmail(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "请输入邮箱";
  if (CHINESE_PATTERN.test(trimmed)) return "邮箱不能包含中文字符";
  if (trimmed.length < 6 || trimmed.length > 128) return "邮箱长度需为 6-128 个字符";
  if (!EMAIL_PATTERN.test(trimmed)) return "请输入有效的邮箱地址";
  return "";
}

export function validatePassword(value: string): string {
  if (!value) return "请输入密码";
  if (value.length < 8 || value.length > 64) return "密码长度需为 8-64 位";
  if (!/(?=.*[A-Za-z])(?=.*\d)/.test(value)) return "密码必须同时包含字母和数字";
  return "";
}
