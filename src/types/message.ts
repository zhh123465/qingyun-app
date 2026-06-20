export interface MessageUser {
  id: number;
  nickname: string;
  avatarUrl?: string | null;
}

export interface MessageVO {
  id: number;
  senderId: number;
  receiverId: number;
  sender: MessageUser | null;
  receiver: MessageUser | null;
  content: string;
  imageUrl?: string | null;
  isRead: boolean;
  createdAt: string;
}
