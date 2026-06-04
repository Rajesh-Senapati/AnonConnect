export interface UserProfile {
  id: string;
  anonymousId: string;
  username: string;
  role: 'user';
  interests: string[];
  language: string;
  country: string;
  trustScore: number;
}

export interface StrangerProfile {
  id: string;
  anonymousId: string;
  interests: string[];
  language: string;
  country: string;
  trustScore: number;
}

export interface ChatMessage {
  id: string;
  senderAnonymousId: string;
  text: string;
  translatedText?: Record<string, string>;
  toxicityFlag?: boolean;
  createdAt: string | Date;
}

export type QueueState = 'idle' | 'waiting' | 'matched' | 'banned';

export interface CallSession {
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  peerConnection: RTCPeerConnection | null;
  isMuted: boolean;
  isVideoOff: boolean;
  isScreenSharing: boolean;
  connectionState: RTCPeerConnectionState | 'disconnected';
}
