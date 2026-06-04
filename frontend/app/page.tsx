'use client';

import React, { useEffect } from 'react';
import { useAppStore } from '@/store/appStore';
import LandingPage from '@/components/LandingPage';
import MatchmakingQueue from '@/components/MatchmakingQueue';
import ChatRoom from '@/components/ChatRoom';
import BannedScreen from '@/components/BannedScreen';

export default function Home() {
  const { queueStatus, initSession, disconnectSocket } = useAppStore();

  useEffect(() => {
    // Initialize temporary anonymous profile and socket connection
    initSession();

    return () => {
      disconnectSocket();
    };
  }, [initSession, disconnectSocket]);

  switch (queueStatus) {
    case 'waiting':
      return <MatchmakingQueue />;
    case 'matched':
      return <ChatRoom />;
    case 'banned':
      return <BannedScreen />;
    case 'idle':
    default:
      return <LandingPage />;
  }
}
