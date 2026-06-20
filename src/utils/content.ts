export function toDisplayText(value: unknown): string {
  if (value === null || value === undefined || typeof value === "boolean") return "";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "bigint") return String(value);

  if (Array.isArray(value)) {
    return value.map((item) => toDisplayText(item)).filter(Boolean).join("");
  }

  if (typeof value === "object") {
    const record = value as Record<string, unknown>;
    const candidate =
      record.text ??
      record.content ??
      record.value ??
      record.label ??
      record.name ??
      record.title ??
      record.insert ??
      record.children;
    return candidate === undefined ? "" : toDisplayText(candidate);
  }

  return "";
}

export function toDisplayList(value: unknown): string[] {
  const source = Array.isArray(value) ? value : typeof value === "string" ? value.split(/[,，\s]+/) : [];
  return source.map((item) => toDisplayText(item).trim()).filter(Boolean);
}
