import { create } from 'zustand';
import { io, Socket } from 'socket.io-client';
import { UserProfile, StrangerProfile, ChatMessage, QueueState, CallSession } from '@/types/chat';
import { getDeviceFingerprint } from '@/lib/fingerprint';
import confetti from 'canvas-confetti';

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5000';

interface AppState {
  // Authentication & Settings
  token: string | null;
  user: UserProfile | null;
  fingerprint: string | null;
  interests: string[];
  preferredLanguage: string;
  translateLanguage: string;
  enableTranslation: boolean;
  chatType: 'text' | 'video';
  theme: 'light' | 'dark' | 'amoled';

  // Queue & Room States
  queueStatus: QueueState;
  activeRoomId: string | null;
  partner: StrangerProfile | null;
  messages: ChatMessage[];
  partnerIsTyping: boolean;
  socket: Socket | null;
  error: string | null;

  // WebRTC States
  call: CallSession;

  // Actions
  setPreferences: (interests: string[], chatType: 'text' | 'video', preferredLanguage: string) => void;
  setTranslationSettings: (enableTranslation: boolean, translateLanguage: string) => void;
  setTheme: (theme: 'light' | 'dark' | 'amoled') => void;
  initSession: () => Promise<void>;
  connectSocket: () => void;
  disconnectSocket: () => void;
  joinQueue: () => void;
  leaveQueue: () => void;
  sendMessage: (text: string) => void;
  sendTyping: (isTyping: boolean) => void;
  skipPartner: () => void;
  addMessage: (msg: ChatMessage) => void;
  resetChatState: () => void;
  setCall: (updater: Partial<CallSession> | ((state: CallSession) => Partial<CallSession>)) => void;
  setError: (err: string | null) => void;
}

const initialCallState: CallSession = {
  localStream: null,
  remoteStream: null,
  peerConnection: null,
  isMuted: false,
  isVideoOff: false,
  isScreenSharing: false,
  connectionState: 'disconnected',
};

export const useAppStore = create<AppState>((set, get) => ({
  // Authentication & Settings
  token: null,
  user: null,
  fingerprint: null,
  interests: [],
  preferredLanguage: 'en',
  translateLanguage: 'es',
  enableTranslation: false,
  chatType: 'text',
  theme: 'dark',

  // Queue & Room States
  queueStatus: 'idle',
  activeRoomId: null,
  partner: null,
  messages: [],
  partnerIsTyping: false,
  socket: null,
  error: null,

  // WebRTC States
  call: initialCallState,

  // Actions
  setPreferences: (interests, chatType, preferredLanguage) => {
    set({ interests, chatType, preferredLanguage });
  },

  setTranslationSettings: (enableTranslation, translateLanguage) => {
    set({ enableTranslation, translateLanguage });
  },

  setTheme: (theme) => {
    if (typeof window !== 'undefined') {
      const root = document.documentElement;
      root.classList.remove('light', 'dark', 'amoled');
      root.classList.add(theme);
    }
    set({ theme });
  },

  initSession: async () => {
    try {
      const fp = getDeviceFingerprint();
      const { interests, preferredLanguage } = get();

      const response = await fetch(`${BACKEND_URL}/api/session/init`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fingerprint: fp,
          interests,
          language: preferredLanguage,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to initialize session');
      }

      set({
        token: data.token,
        user: data.user,
        fingerprint: fp,
        error: null,
      });

      // Connect socket immediately after session init
      get().connectSocket();
    } catch (err: unknown) {
      console.error('Session initialization error:', err);
      const message = err instanceof Error ? err.message : 'Failed to initialize session';
      set({ error: message, queueStatus: 'idle' });
    }
  },

  connectSocket: () => {
    const { token, socket } = get();
    if (!token) return;
    if (socket?.connected) return;

    // Disconnect old socket if it exists
    if (socket) {
      socket.disconnect();
    }

    const newSocket = io(BACKEND_URL, {
      auth: { token },
      transports: ['websocket'],
    });

    // Register Event Listeners
    newSocket.on('connect', () => {
      console.log('Socket connected successfully');
      set({ socket: newSocket, error: null });
    });

    newSocket.on('waiting_in_queue', () => {
      set({ queueStatus: 'waiting' });
    });

    newSocket.on('match_found', (data: { roomId: string; partner: StrangerProfile }) => {
      set({
        queueStatus: 'matched',
        activeRoomId: data.roomId,
        partner: data.partner,
        messages: [
          {
            id: 'system-match',
            senderAnonymousId: 'system',
            text: `You are connected with a stranger! ${
              data.partner.interests.length > 0
                ? `You both like: ${data.partner.interests.join(', ')}`
                : 'Say hi!'
            }`,
            createdAt: new Date(),
          },
        ],
      });

      // Visual wow factor on successful matching
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.85 },
      });
    });

    newSocket.on('message', (msg: ChatMessage) => {
      set((state) => ({
        messages: [...state.messages, msg],
      }));
    });

    newSocket.on('typing', () => {
      set({ partnerIsTyping: true });
    });

    newSocket.on('stop_typing', () => {
      set({ partnerIsTyping: false });
    });

    newSocket.on('partner_disconnected', (reason: { reason: string }) => {
      // Add system message
      set((state) => ({
        partnerIsTyping: false,
        messages: [
          ...state.messages,
          {
            id: `system-disconnect-${Date.now()}`,
            senderAnonymousId: 'system',
            text: `Stranger has left the chat (${reason.reason === 'skipped' ? 'Skipped' : 'Disconnected'}).`,
            createdAt: new Date(),
          },
        ],
      }));

      // Close call streams
      const { call } = get();
      if (call.localStream) {
        call.localStream.getTracks().forEach((track) => track.stop());
      }
      if (call.peerConnection) {
        call.peerConnection.close();
      }

      set({
        call: initialCallState,
        activeRoomId: null, // Room closed, but keep messages visual until skipped
      });
    });

    newSocket.on('connect_error', (err) => {
      console.error('Socket connection error:', err);
      set({ error: err.message });
      if (err.message.includes('banned')) {
        set({ queueStatus: 'banned' });
      }
    });

    newSocket.on('error', (errMsg: string) => {
      set({ error: errMsg });
    });

    newSocket.on('disconnect', () => {
      console.log('Socket disconnected');
    });

    set({ socket: newSocket });
  },

  disconnectSocket: () => {
    const { socket } = get();
    if (socket) {
      socket.disconnect();
      set({ socket: null });
    }
  },

  joinQueue: () => {
    const { socket, chatType, token } = get();
    if (!token) {
      get().initSession().then(() => {
        const activeSocket = get().socket;
        if (activeSocket) {
          set({ queueStatus: 'waiting', messages: [], partner: null });
          activeSocket.emit('join_queue', { type: chatType });
        }
      });
      return;
    }

    if (socket) {
      set({ queueStatus: 'waiting', messages: [], partner: null });
      socket.emit('join_queue', { type: chatType });
    }
  },

  leaveQueue: () => {
    const { socket } = get();
    if (socket) {
      socket.emit('leave_queue');
    }
    set({ queueStatus: 'idle' });
  },

  sendMessage: (text) => {
    const { socket, activeRoomId, enableTranslation, translateLanguage } = get();
    if (socket && activeRoomId) {
      socket.emit('message', {
        roomId: activeRoomId,
        text,
        translateTo: enableTranslation ? translateLanguage : undefined,
      });
    }
  },

  sendTyping: (isTyping) => {
    const { socket, activeRoomId } = get();
    if (socket && activeRoomId) {
      socket.emit(isTyping ? 'typing' : 'stop_typing', { roomId: activeRoomId });
    }
  },

  skipPartner: () => {
    const { socket, activeRoomId } = get();

    // Notify server to close current room
    if (socket && activeRoomId) {
      socket.emit('next_stranger', { roomId: activeRoomId });
    }

    // Clean calling state
    const { call } = get();
    if (call.localStream) {
      call.localStream.getTracks().forEach((track) => track.stop());
    }
    if (call.peerConnection) {
      call.peerConnection.close();
    }

    set({
      activeRoomId: null,
      partner: null,
      messages: [],
      partnerIsTyping: false,
      call: initialCallState,
    });

    // Auto join queue again
    get().joinQueue();
  },

  addMessage: (msg) => {
    set((state) => ({
      messages: [...state.messages, msg],
    }));
  },

  resetChatState: () => {
    const { call } = get();
    if (call.localStream) {
      call.localStream.getTracks().forEach((track) => track.stop());
    }
    if (call.peerConnection) {
      call.peerConnection.close();
    }

    set({
      queueStatus: 'idle',
      activeRoomId: null,
      partner: null,
      messages: [],
      partnerIsTyping: false,
      call: initialCallState,
    });
  },

  setCall: (updater) => {
    set((state) => ({
      call: typeof updater === 'function' ? { ...state.call, ...updater(state.call) } : { ...state.call, ...updater },
    }));
  },

  setError: (err) => {
    set({ error: err });
  },
}));
