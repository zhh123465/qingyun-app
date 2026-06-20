import { request } from "./request";
import type {
  CheckinChallengeVO,
  CheckinRecordVO,
  CreateCheckinChallengeRequest,
  CreateCheckinRecordRequest,
  LeaderboardEntry,
} from "@/types/checkin";

export function createChallenge(data: CreateCheckinChallengeRequest): Promise<CheckinChallengeVO> {
  return request<CheckinChallengeVO>({ method: "POST", url: "/checkin/challenges", data }).then((res) => res.data);
}

export function getChallenges(params: { spaceId?: number; cursor?: number; limit?: number }): Promise<CheckinChallengeVO[]> {
  return request<CheckinChallengeVO[]>({ method: "GET", url: "/checkin/challenges", params }).then((res) => res.data);
}

export function getChallengeById(id: number): Promise<CheckinChallengeVO> {
  return request<CheckinChallengeVO>({ method: "GET", url: `/checkin/challenges/${id}` }).then((res) => res.data);
}

export function checkin(id: number, data: CreateCheckinRecordRequest): Promise<CheckinRecordVO> {
  return request<CheckinRecordVO>({ method: "POST", url: `/checkin/challenges/${id}/checkin`, data }).then((res) => res.data);
}

export function getRecords(id: number, cursor?: number, limit = 30): Promise<CheckinRecordVO[]> {
  return request<CheckinRecordVO[]>({
    method: "GET",
    url: `/checkin/challenges/${id}/records`,
    params: { cursor, limit },
  }).then((res) => res.data);
}

export function getLeaderboard(id: number): Promise<LeaderboardEntry[]> {
  return request<LeaderboardEntry[]>({ method: "GET", url: `/checkin/challenges/${id}/leaderboard` }).then((res) => res.data);
}

export function shareCheckinRecord(recordId: number): Promise<{ postId: number }> {
  return request<{ postId: number }>({ method: "POST", url: `/checkin/records/${recordId}/share` }).then((res) => res.data);
}
