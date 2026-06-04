'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useAppStore } from '@/store/appStore';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Send, ShieldAlert, SkipForward, Mic, MicOff, Video as VideoIcon, 
  VideoOff, Monitor, AlertCircle, Sparkles, Smile, Globe, Loader2
} from 'lucide-react';

const ICE_SERVERS = {
  iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
};

export default function ChatRoom() {
  const {
    socket,
    user,
    activeRoomId,
    partner,
    messages,
    partnerIsTyping,
    chatType,
    enableTranslation,
    translateLanguage,
    call,
    sendMessage,
    sendTyping,
    skipPartner,
    setCall,
    setTranslationSettings,
  } = useAppStore();

  const [text, setText] = useState('');
  const [skipConfirm, setSkipConfirm] = useState(false);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [showTransSelector, setShowTransSelector] = useState(false);

  // Safety actions states
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState<'inappropriate' | 'spam' | 'harassment' | 'other'>('inappropriate');
  const [reportDetails, setReportDetails] = useState('');
  const [isReporting, setIsReporting] = useState(false);
  const [mediaError, setMediaError] = useState<string | null>(null);

  const token = useAppStore(state => state.token);
  const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5000';

  const handleBlock = async () => {
    if (!partner || !token) return;
    const confirmBlock = window.confirm(`Are you sure you want to block this stranger? You will not be matched with them again.`);
    if (!confirmBlock) return;

    try {
      const res = await fetch(`${BACKEND_URL}/api/blocks`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ blockedId: partner.id })
      });
      if (res.ok) {
        alert('Stranger blocked.');
        skipPartner();
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to block stranger.');
      }
    } catch (err) {
      console.error(err);
      alert('Error blocking user.');
    }
  };

  const handleReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!partner || !token || !activeRoomId) return;

    setIsReporting(true);
    try {
      const res = await fetch(`${BACKEND_URL}/api/reports`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          reportedId: partner.id,
          roomId: activeRoomId,
          reason: reportReason,
          details: reportDetails
        })
      });
      if (res.ok) {
        alert('Stranger reported. Match terminated.');
        setShowReportModal(false);
        setReportDetails('');
        skipPartner();
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to submit report.');
      }
    } catch (err) {
      console.error(err);
      alert('Error submitting report.');
    } finally {
      setIsReporting(false);
    }
  };

  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Auto-scroll chat window
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, partnerIsTyping]);

  // --- WEBRTC CORE IMPLEMENTATION ---
  useEffect(() => {
    if (chatType !== 'video' || !activeRoomId || !socket || !user || !partner) return;

    let pc: RTCPeerConnection | null = null;
    let localStreamInstance: MediaStream | null = null;
    let isDestroyed = false;

    // 1. Create peer connection synchronously
    pc = new RTCPeerConnection(ICE_SERVERS);
    setCall({ peerConnection: pc, connectionState: 'connecting' });

    // 2. ICE candidate handling
    pc.onicecandidate = (event) => {
      if (event.candidate && socket && activeRoomId && !isDestroyed) {
        socket.emit('ice_candidate', { roomId: activeRoomId, candidate: event.candidate });
      }
    };

    // Stream arrival
    pc.ontrack = (event) => {
      if (isDestroyed) return;
      setCall({ remoteStream: event.streams[0] });
      if (remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = event.streams[0];
      }
    };

    pc.onconnectionstatechange = () => {
      if (pc && !isDestroyed) {
        setCall({ connectionState: pc.connectionState });
      }
    };

    // 3. Obtain media access (returns Promise)
    const localStreamPromise = navigator.mediaDevices.getUserMedia({
      video: { width: 1280, height: 720, facingMode: 'user' },
      audio: { echoCancellation: true, noiseSuppression: true }
    }).then((stream) => {
      if (isDestroyed) {
        stream.getTracks().forEach(track => track.stop());
        return null;
      }
      localStreamInstance = stream;
      setCall({ localStream: stream });
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }
      
      // Add tracks to connection
      stream.getTracks().forEach((track) => {
        if (pc && pc.signalingState !== 'closed') {
          pc.addTrack(track, stream);
        }
      });
      return stream;
    }).catch(err => {
      console.warn('Error obtaining local media:', err);
      setMediaError('Camera or Microphone access was denied. Please enable permissions in browser settings.');
      return null;
    });

    const isCaller = user.id < partner.id;

    // 4. Set up socket signaling hooks synchronously
    socket.on('video_offer', async (data: { offer: RTCSessionDescriptionInit }) => {
      if (!pc || isDestroyed) return;
      try {
        // Wait for local stream tracks to be added first
        await localStreamPromise;
        await pc.setRemoteDescription(new RTCSessionDescription(data.offer));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        socket.emit('video_answer', { roomId: activeRoomId, answer });
      } catch (err) {
        console.error('Error handling video offer:', err);
      }
    });

    socket.on('video_answer', async (data: { answer: RTCSessionDescriptionInit }) => {
      if (!pc || isDestroyed) return;
      try {
        await pc.setRemoteDescription(new RTCSessionDescription(data.answer));
      } catch (err) {
        console.error('Error handling video answer:', err);
      }
    });

    socket.on('ice_candidate', async (data: { candidate: RTCIceCandidateInit }) => {
      if (!pc || isDestroyed) return;
      try {
        await pc.addIceCandidate(new RTCIceCandidate(data.candidate));
      } catch (err) {
        console.error('Error adding ICE candidate:', err);
      }
    });

    // 5. If caller, wait for local stream to resolve, then send offer
    localStreamPromise.then(async (stream) => {
      if (!stream || !pc || !isCaller || isDestroyed) return;
      try {
        // Wait a small 400ms buffer to let the callee's socket listener settle
        await new Promise((resolve) => setTimeout(resolve, 400));
        if (isDestroyed) return;
        
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        socket.emit('video_offer', { roomId: activeRoomId, offer });
      } catch (err) {
        console.error('Error creating video offer:', err);
      }
    });

    return () => {
      isDestroyed = true;
      // Cleanup WebRTC and streams
      if (localStreamInstance) {
        localStreamInstance.getTracks().forEach((track) => track.stop());
      }
      if (pc) {
        pc.close();
      }
      socket.off('video_offer');
      socket.off('video_answer');
      socket.off('ice_candidate');
      setCall({ localStream: null, remoteStream: null, peerConnection: null, connectionState: 'disconnected' });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeRoomId, chatType]);

  // --- AUDIO / VIDEO CONTROLS ---
  const toggleMute = () => {
    if (call.localStream) {
      const audioTrack = call.localStream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setCall({ isMuted: !audioTrack.enabled });
      }
    }
  };

  const toggleVideo = () => {
    if (call.localStream) {
      const videoTrack = call.localStream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        setCall({ isVideoOff: !videoTrack.enabled });
      }
    }
  };

  const toggleScreenShare = async () => {
    if (!call.peerConnection || !call.localStream) return;

    if (call.isScreenSharing) {
      // Revert to camera
      try {
        const cameraStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        const videoTrack = cameraStream.getVideoTracks()[0];
        
        // Replace sender track
        const sender = call.peerConnection.getSenders().find((s) => s.track?.kind === 'video');
        if (sender && videoTrack) {
          sender.replaceTrack(videoTrack);
        }

        // Stop screen share tracks
        call.localStream.getVideoTracks()[0].stop();
        
        setCall({ localStream: cameraStream, isScreenSharing: false });
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = cameraStream;
        }
      } catch (err) {
        console.error('Error reverting screen share:', err);
      }
    } else {
      // Start screen share
      try {
        const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
        const screenTrack = screenStream.getVideoTracks()[0];

        const sender = call.peerConnection.getSenders().find((s) => s.track?.kind === 'video');
        if (sender && screenTrack) {
          sender.replaceTrack(screenTrack);
        }

        // Handle stream stop from browser control
        screenTrack.onended = () => {
          toggleScreenShare();
        };

        setCall({ isScreenSharing: true });
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = screenStream;
        }
      } catch (err) {
        console.error('Error starting screen share:', err);
      }
    }
  };

  // --- TEXT INTERACTION EVENTS ---
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setText(e.target.value);
    sendTyping(true);

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      sendTyping(false);
    }, 1500);
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || !activeRoomId) return;

    sendMessage(text.trim());
    setText('');
    sendTyping(false);
  };

  const handleSkip = () => {
    if (!skipConfirm) {
      setSkipConfirm(true);
      // Auto cancel confirm after 4 seconds
      setTimeout(() => setSkipConfirm(false), 4000);
    } else {
      setSkipConfirm(false);
      skipPartner();
    }
  };

  const insertEmoji = (emoji: string) => {
    setText((prev) => prev + emoji);
    setEmojiOpen(false);
  };

  return (
    <div className="min-h-screen w-full flex flex-col md:flex-row bg-background text-foreground overflow-hidden">
      <div className="noise-bg" />

      {/* LEFT/TOP PANEL: WEBRTC MEDIA PANELS OR ROOM DETAILS */}
      <div className={`flex flex-col border-b md:border-b-0 md:border-r border-border bg-black/5 ${
        chatType === 'video' ? 'w-full md:w-1/2 p-4 justify-center gap-4' : 'w-full md:w-80 p-6 justify-between gap-6'
      }`}>
        
        {chatType === 'video' ? (
          // VIDEO CHAT PANEL
          <div className="flex flex-col gap-4 w-full max-w-2xl mx-auto">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 relative">
              {/* Remote Video (Stranger) */}
              <div className="video-container aspect-video border border-border">
                {call.remoteStream ? (
                  <video
                    ref={remoteVideoRef}
                    autoPlay
                    playsInline
                    className="video-feed"
                  />
                ) : (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-900 text-gray-500">
                    <Loader2 className="h-8 w-8 animate-spin text-accent mb-2" />
                    <span className="text-sm">Connecting video feed...</span>
                  </div>
                )}
                <div className="absolute bottom-3 left-3 bg-black/60 px-3 py-1 rounded-full text-xs font-semibold backdrop-blur text-white border border-white/5">
                  Stranger ({partner?.country || 'Unknown'})
                </div>
              </div>

              {/* Local Video (You) */}
              <div className="video-container aspect-video border border-border flex items-center justify-center">
                {mediaError ? (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-900 text-red-400 p-4 text-center">
                    <AlertCircle className="h-8 w-8 mb-2 animate-pulse" />
                    <span className="text-xs font-bold leading-normal">{mediaError}</span>
                  </div>
                ) : (
                  <video
                    ref={localVideoRef}
                    autoPlay
                    playsInline
                    muted
                    className="video-feed"
                  />
                )}
                <div className="absolute bottom-3 left-3 bg-black/60 px-3 py-1 rounded-full text-xs font-semibold backdrop-blur text-white border border-white/5">
                  You {call.isScreenSharing && '(Screen)'}
                </div>
              </div>
            </div>

            {/* Media Call Actions Control Strip */}
            <div className="flex justify-center gap-3 glass-panel p-3 rounded-2xl w-fit mx-auto border border-border/80">
              <button
                onClick={toggleMute}
                className={`p-3 rounded-xl transition-all ${
                  call.isMuted ? 'bg-red-500 text-white' : 'bg-black/20 hover:bg-black/30 text-foreground'
                }`}
                title={call.isMuted ? 'Unmute Mic' : 'Mute Mic'}
              >
                {call.isMuted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
              </button>
              <button
                onClick={toggleVideo}
                className={`p-3 rounded-xl transition-all ${
                  call.isVideoOff ? 'bg-red-500 text-white' : 'bg-black/20 hover:bg-black/30 text-foreground'
                }`}
                title={call.isVideoOff ? 'Turn Video On' : 'Turn Video Off'}
              >
                {call.isVideoOff ? <VideoOff className="h-5 w-5" /> : <VideoIcon className="h-5 w-5" />}
              </button>
              <button
                onClick={toggleScreenShare}
                className={`p-3 rounded-xl transition-all ${
                  call.isScreenSharing ? 'bg-accent text-accent-foreground' : 'bg-black/20 hover:bg-black/30 text-foreground'
                }`}
                title="Share Screen"
              >
                <Monitor className="h-5 w-5" />
              </button>
            </div>
          </div>
        ) : (
          // TEXT CHAT METADATA SIDEBAR
          <>
            <div className="flex flex-col gap-6">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-lg bg-accent flex items-center justify-center shadow-md shadow-violet-500/10">
                  <Sparkles className="h-4 w-4 text-accent-foreground" />
                </div>
                <span className="font-extrabold tracking-tight bg-gradient-to-r from-violet-300 to-indigo-300 bg-clip-text text-transparent">
                  AnonConnect
                </span>
              </div>

              <div className="flex flex-col gap-3 glass-panel p-5 rounded-2xl border border-border">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400">Matched Partner</h3>
                <div className="flex flex-col gap-1">
                  <p className="text-sm font-semibold">Anonymous Stranger</p>
                  <p className="text-xs text-gray-400">Language: {partner?.language.toUpperCase() || 'EN'}</p>
                  <p className="text-xs text-gray-400">Country: {partner?.country.toUpperCase() || 'US'}</p>
                  <div className="flex items-center gap-1.5 mt-2">
                    <span className="text-xs text-gray-400">Reputation Score:</span>
                    <span className={`text-xs font-bold ${
                      (partner?.trustScore || 100) > 70 ? 'text-green-400' : 'text-red-400'
                    }`}>{partner?.trustScore || 100}/100</span>
                  </div>
                </div>
              </div>

              {partner?.interests && partner.interests.length > 0 && (
                <div className="flex flex-col gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">Shared Interests:</span>
                  <div className="flex flex-wrap gap-1.5">
                    {partner.interests.map((tag) => (
                      <span key={tag} className="px-2.5 py-1 rounded-full text-xs font-semibold border border-accent/20 bg-accent/5 text-gray-300">
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-2 text-xs text-gray-500 bg-black/10 p-3 rounded-xl border border-border">
                <AlertCircle className="h-4 w-4 text-accent shrink-0" />
                <span>You can report offensive behavior directly to our AI scanning moderation desks.</span>
              </div>
            </div>
          </>
        )}
      </div>

      {/* RIGHT/MAIN PANEL: CHAT HISTORY LOGS & TEXT INPUT PANEL */}
      <div className="flex-1 flex flex-col justify-between h-[60vh] md:h-screen bg-background">
        
        {/* CHAT HEADER */}
        <div className="px-6 py-4 flex justify-between items-center border-b border-border bg-black/5 z-10">
          <div className="flex items-center gap-2">
            <div className={`h-2.5 w-2.5 rounded-full ${activeRoomId ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`} />
            <span className="text-xs font-semibold text-gray-400">
              {activeRoomId ? 'Connected to Stranger' : 'Stranger Disconnected'}
            </span>
          </div>
          {activeRoomId && partner && (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleBlock}
                className="px-3 py-1.5 rounded-xl text-xs font-bold border border-border bg-black/10 hover:border-red-500/40 text-gray-400 hover:text-red-400 transition cursor-pointer"
              >
                Block
              </button>
              <button
                type="button"
                onClick={() => setShowReportModal(true)}
                className="px-3 py-1.5 rounded-xl text-xs font-bold border border-border bg-black/10 hover:border-red-500/40 text-gray-400 hover:text-red-400 transition cursor-pointer"
              >
                Report
              </button>
            </div>
          )}
        </div>

        {/* MESSAGES LOG WINDOW */}
        <div 
          ref={scrollRef}
          className="flex-1 overflow-y-auto p-6 flex flex-col gap-4 border-b border-border"
        >
          <AnimatePresence>
            {messages.map((msg) => {
              const isSystem = msg.senderAnonymousId === 'system';
              const isSelf = msg.senderAnonymousId === user?.anonymousId;

              if (isSystem) {
                return (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="w-full flex justify-center text-center my-2"
                  >
                    <span className="text-xs font-semibold tracking-wide text-gray-500 bg-black/15 py-1 px-3 rounded-full border border-border/30">
                      {msg.text}
                    </span>
                  </motion.div>
                );
              }

              return (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex w-full ${isSelf ? 'justify-end' : 'justify-start'}`}
                >
                  <div className="flex flex-col max-w-[75%]">
                    {/* Message Bubble Container */}
                    <div className={`p-4 rounded-2xl text-sm leading-relaxed shadow-sm border ${
                      isSelf
                        ? 'bg-accent border-accent text-accent-foreground rounded-br-none font-medium'
                        : 'bg-black/10 border-border text-foreground rounded-bl-none'
                    }`}>
                      {msg.text}
                      
                      {/* Translation text display */}
                      {enableTranslation && msg.translatedText && msg.translatedText[translateLanguage.toLowerCase()] && (
                        <div className={`mt-2 pt-2 border-t text-xs border-current/25 italic`}>
                          {msg.translatedText[translateLanguage.toLowerCase()]}
                        </div>
                      )}
                    </div>
                    {/* Meta timestamp/flag status */}
                    <div className={`flex items-center gap-1.5 text-[10px] text-gray-500 mt-1 ${isSelf ? 'justify-end' : 'justify-start'}`}>
                      <span>{new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      {msg.toxicityFlag && (
                        <span className="text-red-400 font-semibold uppercase tracking-wider flex items-center gap-0.5">
                          <ShieldAlert className="h-3 w-3" /> Flagged
                        </span>
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>

          {/* typing indicators overlay */}
          {partnerIsTyping && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex justify-start w-full"
            >
              <div className="bg-black/10 border border-border p-3.5 rounded-2xl rounded-bl-none flex items-center gap-1.5">
                <span className="text-xs text-gray-500 font-semibold">Stranger is typing</span>
                <span className="flex gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-accent animate-bounce" />
                  <span className="h-1.5 w-1.5 rounded-full bg-accent animate-bounce [animation-delay:0.2s]" />
                  <span className="h-1.5 w-1.5 rounded-full bg-accent animate-bounce [animation-delay:0.4s]" />
                </span>
              </div>
            </motion.div>
          )}
        </div>

        {/* CONTROLS STRIP: INPUT FORM BAR AND SETTINGS */}
        <div className="p-4 flex flex-col gap-3 bg-black/5 border-t border-border">
          
          {/* Settings Row: Translate options */}
          <div className="flex justify-between items-center text-xs px-1">
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-1.5 text-gray-400 cursor-pointer">
                <input
                  type="checkbox"
                  checked={enableTranslation}
                  onChange={(e) => setTranslationSettings(e.target.checked, translateLanguage)}
                  className="rounded accent-accent"
                />
                <Globe className="h-3.5 w-3.5 text-accent" />
                <span>Auto-translate messages to:</span>
              </label>
              
              <div className="relative">
                <button
                  onClick={() => setShowTransSelector(!showTransSelector)}
                  className="bg-black/20 hover:bg-black/35 border border-border rounded px-2 py-0.5 font-bold uppercase tracking-wider text-gray-300 flex items-center gap-1"
                >
                  {translateLanguage}
                </button>
                {showTransSelector && (
                  <div className="absolute bottom-full mb-1 left-0 glass-panel rounded-lg py-1 border border-border flex flex-col w-24 z-20">
                    {['en', 'es', 'fr', 'de'].map((l) => (
                      <button
                        key={l}
                        onClick={() => {
                          setTranslationSettings(enableTranslation, l);
                          setShowTransSelector(false);
                        }}
                        className={`px-3 py-1.5 text-left text-xs uppercase hover:bg-accent/10 transition ${
                          translateLanguage === l ? 'font-bold text-accent' : 'text-gray-300'
                        }`}
                      >
                        {l}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
            
            <div className="text-gray-500">
              Double Escape or Click Skip to search next
            </div>
          </div>

          {/* Form Elements Row */}
          <form onSubmit={handleSend} className="flex gap-3">
            {/* Skip / Next stranger confirmation button */}
            <button
              type="button"
              onClick={handleSkip}
              className={`px-6 rounded-2xl font-extrabold tracking-wide uppercase transition-all select-none border-2 duration-150 cursor-pointer flex items-center justify-center gap-1.5 ${
                skipConfirm 
                  ? 'bg-red-500 border-red-500 text-white shadow-lg shadow-red-500/20' 
                  : 'bg-black/10 border-border hover:border-red-500/40 text-gray-400 hover:text-red-400'
              }`}
            >
              <SkipForward className="h-4 w-4" />
              <span>{skipConfirm ? 'Really?' : 'Skip'}</span>
            </button>

            {/* Input message field box */}
            <div className="flex-1 flex items-center glass-panel rounded-2xl px-4 border border-border relative">
              <input
                type="text"
                value={text}
                onChange={handleInputChange}
                placeholder={activeRoomId ? 'Type a message to stranger...' : 'Stranger disconnected.'}
                disabled={!activeRoomId}
                className="flex-1 bg-transparent py-4 text-sm text-foreground outline-none border-none placeholder:text-gray-500 disabled:opacity-50"
              />

              {/* Simple emoji trigger */}
              <button
                type="button"
                onClick={() => setEmojiOpen(!emojiOpen)}
                disabled={!activeRoomId}
                className="p-2 text-gray-500 hover:text-foreground hover:bg-black/10 rounded-xl transition"
              >
                <Smile className="h-5 w-5" />
              </button>

              {emojiOpen && (
                <div className="absolute bottom-full right-4 mb-2 glass-panel p-3 rounded-2xl border border-border grid grid-cols-6 gap-2 w-48 z-20">
                  {['😀', '😂', '🔥', '👍', '🙏', '💯', '❤️', '🎉', '👋', '💀', '👀', '🤔'].map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => insertEmoji(emoji)}
                      className="text-lg hover:scale-125 transition duration-150"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Submit send message action button */}
            <button
              type="submit"
              disabled={!text.trim() || !activeRoomId}
              className="p-4 rounded-2xl bg-accent text-accent-foreground hover:opacity-90 active:scale-95 disabled:opacity-50 disabled:active:scale-100 transition shadow-lg shadow-violet-500/10 cursor-pointer"
            >
              <Send className="h-5 w-5" />
            </button>
          </form>
        </div>

      </div>

      {/* REPORT MODAL */}
      <AnimatePresence>
        {showReportModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.95, y: 10 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 10 }}
              className="glass-panel p-6 rounded-3xl max-w-sm w-full text-left flex flex-col gap-4"
            >
              <div className="flex flex-col gap-1 text-center">
                <h3 className="text-lg font-bold text-foreground">Report Stranger</h3>
                <p className="text-xs text-gray-400">Your report helps train our AI scanners to protect users.</p>
              </div>

              <form onSubmit={handleReport} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-gray-400">Reason</label>
                  <select
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value as 'inappropriate' | 'spam' | 'harassment' | 'other')}
                    className="w-full glass-panel rounded-xl px-4 py-3 border border-border text-sm text-foreground outline-none cursor-pointer appearance-none font-semibold"
                  >
                    <option value="inappropriate" className="bg-background text-foreground">Inappropriate Behavior</option>
                    <option value="spam" className="bg-background text-foreground">Spam or Self-promotion</option>
                    <option value="harassment" className="bg-background text-foreground">Harassment / Hate Speech</option>
                    <option value="other" className="bg-background text-foreground">Other Reason</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-gray-400">Additional Details</label>
                  <textarea
                    placeholder="Describe the incident (optional)..."
                    value={reportDetails}
                    onChange={(e) => setReportDetails(e.target.value)}
                    maxLength={200}
                    rows={3}
                    className="w-full glass-panel rounded-xl px-4 py-3 border border-border text-sm outline-none text-foreground resize-none"
                  />
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowReportModal(false)}
                    disabled={isReporting}
                    className="flex-1 py-3 px-4 rounded-xl border border-border bg-black/10 hover:bg-black/20 text-gray-300 font-semibold transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isReporting}
                    className="flex-1 py-3 px-4 rounded-xl bg-red-600 text-white font-semibold hover:bg-red-500 transition shadow-md shadow-red-500/10 flex items-center justify-center gap-1.5"
                  >
                    {isReporting ? 'Submitting...' : 'Submit Report'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
