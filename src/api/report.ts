import { request } from "./request";
import type { ReportVO } from "@/types/report";

export function getReports(params?: {
  cursor?: number;
  limit?: number;
  targetType?: string;
  status?: number;
}): Promise<ReportVO[]> {
  return request<ReportVO[]>({ method: "GET", url: "/admin/reports", params }).then((res) => res.data);
}

export function handleReport(id: number, data: { status: number; note?: string }): Promise<void> {
  return request<void>({ method: "PUT", url: `/admin/reports/${id}/handle`, data }).then(() => undefined);
}
