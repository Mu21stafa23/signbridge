"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import SignAvatar from "@/components/SignAvatar";
import { PHRASES, type Lang, type Phrase } from "@/lib/phrases";
import { textToSign } from "@/lib/aiApi";

type Msg = { id: number; from: "me" | "peer"; text: string; gloss?: string[] };
type WireMsg =
  | { type: "chat"; text: string; gloss: string[]; phraseId: string | null }
  | { type: "sign"; phraseId: string };

const T = {
  ar: {
    subtitle: "دردشة ومكالمة فيديو بترجمة فورية بين الإشارة والنص والصوت",
    demo: "وضع تجريبي — غير متصل",
    live: "متصل — مكالمة حقيقية",
    createRoom: "إنشاء غرفة",
    join: "انضمام",
    roomCode: "رمز الغرفة",
    yourCode: "رمزك",
    copy: "نسخ",
    copied: "تم النسخ ✓",
    endCall: "إنهاء المكالمة",
    camera: "الكاميرا",
    mic: "الميكروفون",
    chat: "الدردشة",
    typeHere: "اكتب رسالة… ستتحول إلى إشارة",
    send: "إرسال",
    speak: "🎤 تحدث",
    listening: "أستمع…",
    signPhrases: "عبارات بالإشارة — اضغط لتتحول إلى نص وصوت",
    captionIdle: "الترجمة الفورية ستظهر هنا",
    peerJoined: "انضم الطرف الآخر ✓",
    waiting: "بانتظار انضمام الطرف الآخر… شارك الرمز معه",
    errCamera: "تعذّر تشغيل الكاميرا/الميكروفون. تحقق من الإذن في المتصفح.",
    errPeer: "تعذّر الاتصال بخادم المكالمات. تحقق من الإنترنت وحاول مجددًا.",
    errCode: "أدخل رمز غرفة صحيحًا من 6 خانات.",
    errSpeech: "التعرف على الصوت غير مدعوم في هذا المتصفح (جرّب Chrome).",
    avatarSigns: "الأفاتار يوقّع الترجمة",
  },
  en: {
    subtitle: "Chat & video calls with live translation between sign, text, and voice",
    demo: "Demo mode — not connected",
    live: "Connected — real call",
    createRoom: "Create room",
    join: "Join",
    roomCode: "Room code",
    yourCode: "Your code",
    copy: "Copy",
    copied: "Copied ✓",
    endCall: "End call",
    camera: "Camera",
    mic: "Microphone",
    chat: "Chat",
    typeHere: "Type a message… it becomes signing",
    send: "Send",
    speak: "🎤 Speak",
    listening: "Listening…",
    signPhrases: "Sign phrases — tap to turn into text & voice",
    captionIdle: "Live translation will appear here",
    peerJoined: "The other person joined ✓",
    waiting: "Waiting for the other person… share your code",
    errCamera: "Could not start camera/microphone. Check browser permission.",
    errPeer: "Could not reach the call server. Check your connection and retry.",
    errCode: "Enter a valid 6-character room code.",
    errSpeech: "Speech recognition is not supported in this browser (try Chrome).",
    avatarSigns: "Avatar signing the translation",
  },
} as const;

function randomCode() {
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
}

export default function Home() {
  const [lang, setLang] = useState<Lang>("ar");
  const t = T[lang];
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [myCode, setMyCode] = useState<string | null>(null);
  const [connected, setConnected] = useState(false);
  const [caption, setCaption] = useState("");
  const [error, setError] = useState("");
  const [camOn, setCamOn] = useState(true);
  const [micOn, setMicOn] = useState(true);
  const [listening, setListening] = useState(false);
  const [copied, setCopied] = useState(false);
  const [avatarPhrase, setAvatarPhrase] = useState<Phrase | null>(null);
  const [avatarGloss, setAvatarGloss] = useState<string[]>([]);
  const [signNonce, setSignNonce] = useState(0);
  const [status, setStatus] = useState("");

  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const peerRef = useRef<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const connRef = useRef<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const mqttRef = useRef<any>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const roomRef = useRef<string | null>(null);
  const clientIdRef = useRef(Math.random().toString(36).slice(2, 10));
  const idRef = useRef(0);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);

  const addMsg = useCallback((from: "me" | "peer", text: string, gloss?: string[]) => {
    idRef.current += 1;
    setMessages((m) => [...m, { id: idRef.current, from, text, gloss }]);
  }, []);

  const speak = useCallback(
    (text: string) => {
      try {
        const u = new SpeechSynthesisUtterance(text);
        u.lang = lang === "ar" ? "ar-SA" : "en-US";
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(u);
      } catch {
        /* TTS unavailable */
      }
    },
    [lang]
  );

  const showSigning = useCallback((phraseId: string | null, gloss: string[], captionText: string) => {
    setAvatarPhrase(PHRASES.find((p) => p.id === phraseId) ?? null);
    setAvatarGloss([...gloss]);
    setCaption(captionText);
    setSignNonce((n) => n + 1);
  }, []);

  const sendWire = useCallback((msg: WireMsg) => {
    if (roomRef.current) {
      const data = { kind: "msg", id: Math.random().toString(36).slice(2), from: clientIdRef.current, ...msg };
      // Repeat a few times: serverless instances don't share memory,
      // so repeats raise the chance the peer's instance receives it.
      for (let i = 0; i < 5; i++) {
        setTimeout(() => {
          fetch("/api/room", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ room: roomRef.current, data }),
          }).catch(() => {});
        }, i * 800);
      }
    }
  }, []);

  /** Text (typed or spoken) -> avatar signing + caption + send to peer. */
  const sendText = useCallback(
    async (raw: string) => {
      const text = raw.trim();
      if (!text) return;
      const result = await textToSign(text, lang);
      addMsg("me", text, result.gloss);
      showSigning(result.phraseId, result.gloss, text);
      sendWire({ type: "chat", text, gloss: result.gloss, phraseId: result.phraseId });
    },
    [lang, addMsg, showSigning, sendWire]
  );

  /** Sign phrase button -> text + voice + send to peer. */
  const sendSign = useCallback(
    (phrase: Phrase) => {
      const text = lang === "ar" ? phrase.ar : phrase.en;
      const gloss = lang === "ar" ? phrase.glossAr : phrase.glossAsl;
      addMsg("me", text, gloss);
      showSigning(phrase.id, gloss, text);
      speak(text);
      sendWire({ type: "sign", phraseId: phrase.id });
    },
    [lang, addMsg, showSigning, speak, sendWire]
  );

  const handleWire = useCallback(
    (data: WireMsg) => {
      if (data.type === "chat") {
        addMsg("peer", data.text, data.gloss);
        showSigning(data.phraseId, data.gloss, data.text);
        speak(data.text);
      } else if (data.type === "sign") {
        const phrase = PHRASES.find((p) => p.id === data.phraseId);
        if (!phrase) return;
        const text = lang === "ar" ? phrase.ar : phrase.en;
        const gloss = lang === "ar" ? phrase.glossAr : phrase.glossAsl;
        addMsg("peer", text, gloss);
        showSigning(phrase.id, gloss, text);
        speak(text);
      }
    },
    [lang, addMsg, showSigning, speak]
  );
  const handleWireRef = useRef(handleWire);
  handleWireRef.current = handleWire;

  const getStream = useCallback(async () => {
    if (streamRef.current) return streamRef.current;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      streamRef.current = stream;
      if (localVideoRef.current) localVideoRef.current.srcObject = stream;
      return stream;
    } catch {
      setError(t.errCamera);
      return null;
    }
  }, [t]);

  // Local camera preview on load (demo mode included).
  useEffect(() => {
    getStream();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setupRoom = useCallback(
    async (code: string, isHost: boolean) => {
      setError("");
      const stream = await getStream();
      roomRef.current = code;
      setMyCode(code);
      setStatus(isHost ? t.waiting : t.peerJoined);
      if (isHost) setCaption(t.waiting);
      try {
        const publish = (kind: string, extra: Record<string, unknown> = {}) => {
          const data = { kind, id: Math.random().toString(36).slice(2), from: clientIdRef.current, ...extra };
          const times = kind === "ice" || kind === "presence" ? 2 : 5;
          for (let i = 0; i < times; i++) {
            setTimeout(() => {
              fetch("/api/room", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ room: code, data }),
              }).catch(() => {});
            }, i * 800);
          }
        };

        const makePC = () => {
          if (pcRef.current) return pcRef.current;
          const pc = new RTCPeerConnection({
            iceServers: [
              { urls: "stun:stun.l.google.com:19302" },
              { urls: "stun:global.stun.twilio.com:3478" },
              { urls: "turn:openrelay.metered.ca:80", username: "openrelayproject", credential: "openrelayproject" },
              { urls: "turn:openrelay.metered.ca:443", username: "openrelayproject", credential: "openrelayproject" },
            ],
          });
          pcRef.current = pc;
          if (stream) stream.getTracks().forEach((tr) => pc.addTrack(tr, stream));
          pc.ontrack = (e) => {
            if (remoteVideoRef.current && e.streams[0]) {
              remoteVideoRef.current.srcObject = e.streams[0];
              remoteVideoRef.current.play().catch(() => {});
            }
            setConnected(true);
          };
          pc.onicecandidate = (e) => {
            if (e.candidate) publish("ice", { candidate: e.candidate });
          };
          pc.onconnectionstatechange = () => {
            if (pc.connectionState === "connected") setConnected(true);
            if (pc.connectionState === "failed") pc.restartIce();
          };
          return pc;
        };

        let since = Date.now() - 1000;
        const seenIds = new Set<string>();
        let stopped = false;
        const poll = async () => {
          while (!stopped) {
            try {
              const res = await fetch(`/api/room?room=${code}&since=${since}`);
              const json = await res.json();
              for (const entry of json.messages ?? []) {
                since = Math.max(since, entry.ts);
                const data = entry.data;
                if (!data || data.from === clientIdRef.current) continue;
                if (data.id) {
                  if (seenIds.has(data.id)) continue;
                  seenIds.add(data.id);
                }
                const kind = data.kind;
                if (kind === "presence" || kind === "hello") {
                  setConnected(true);
                  setCaption(t.peerJoined);
                  setStatus(t.peerJoined);
                  if (isHost && kind === "hello" && !pcRef.current) {
                    const pc = makePC();
                    const offer = await pc.createOffer();
                    await pc.setLocalDescription(offer);
                    publish("offer", { sdp: pc.localDescription });
                  }
                } else if (kind === "offer" && !isHost) {
                  const pc = makePC();
                  if (!pc.currentRemoteDescription) {
                    await pc.setRemoteDescription(data.sdp);
                    const answer = await pc.createAnswer();
                    await pc.setLocalDescription(answer);
                    publish("answer", { sdp: pc.localDescription });
                  }
                } else if (kind === "answer" && isHost) {
                  const pc = makePC();
                  if (!pc.currentRemoteDescription) await pc.setRemoteDescription(data.sdp);
                } else if (kind === "ice") {
                  const pc = makePC();
                  try { await pc.addIceCandidate(data.candidate); } catch { /* ignore */ }
                } else if (kind === "msg") {
                  handleWireRef.current(data as WireMsg);
                }
              }
            } catch { /* retry */ }
            await new Promise((r) => setTimeout(r, 900));
          }
        };
        mqttRef.current = { close: () => { stopped = true; } };
        poll();
        publish("presence", { role: isHost ? "host" : "guest" });
        if (!isHost) publish("hello");
        // Re-announce so a host who joined later still sees us.
        const announce = setInterval(() => {
          if (stopped) { clearInterval(announce); return; }
          publish("presence", { role: isHost ? "host" : "guest" });
          if (!isHost && !pcRef.current) publish("hello");
        }, 4000);
      } catch {
        setError(t.errPeer);
      }
    },
    [getStream, t]
  );

  const createRoom = () => setupRoom(randomCode(), true);
  const joinRoom = () => {
    const code = joinCode.trim().toUpperCase();
    if (code.length !== 6) {
      setError(t.errCode);
      return;
    }
    setupRoom(code, false);
  };

  const endCall = () => {
    mqttRef.current?.close?.();
    pcRef.current?.close();
    mqttRef.current = null;
    pcRef.current = null;
    roomRef.current = null;
    setConnected(false);
    setMyCode(null);
    setStatus("");
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
  };

  const toggleTrack = (kind: "video" | "audio") => {
    const track = streamRef.current?.getTracks().find((tr) => tr.kind === kind);
    if (track) {
      track.enabled = !track.enabled;
      if (kind === "video") setCamOn(track.enabled);
      else setMicOn(track.enabled);
    }
  };

  const startListening = () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      setError(t.errSpeech);
      return;
    }
    const rec = new SR();
    rec.lang = lang === "ar" ? "ar-SA" : "en-US";
    rec.interimResults = false;
    setListening(true);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    rec.onresult = (e: any) => {
      const text = e.results?.[0]?.[0]?.transcript ?? "";
      if (text) sendText(text);
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    rec.start();
  };

  return (
    <>
      <header className="top">
        <div className="logo">
          🤟 SignBridge
          <small>{t.subtitle}</small>
        </div>
        <button className="secondary" onClick={() => setLang(lang === "ar" ? "en" : "ar")}>
          {lang === "ar" ? "English" : "العربية"}
        </button>
      </header>

      <main className="layout">
        <section>
          <div className="stage">
            <span className={connected ? "badge live" : "badge"}>{connected ? t.live : t.demo}</span>
            {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
            <video ref={remoteVideoRef} className="remote" autoPlay playsInline style={{ display: connected ? "block" : "none" }} />
            {!connected && (
              <div className="avatar-box main">
                <SignAvatar key={signNonce} phrase={avatarPhrase} gloss={avatarGloss} label={t.avatarSigns} />
              </div>
            )}
            {connected && (
              <div className="avatar-box">
                <SignAvatar key={signNonce} phrase={avatarPhrase} gloss={avatarGloss} label={t.avatarSigns} />
              </div>
            )}
            {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
            <video ref={localVideoRef} className="local-video" autoPlay playsInline muted />
            <div className="caption-bar">{caption || t.captionIdle}</div>
          </div>

          {error && <p className="error">{error}</p>}
          {status && !error && <p className="status">{status}</p>}

          <div className="controls">
            {!myCode && (
              <>
                <button onClick={createRoom}>{t.createRoom}</button>
                <input
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder={t.roomCode}
                  maxLength={6}
                  dir="ltr"
                />
                <button className="secondary" onClick={joinRoom}>{t.join}</button>
              </>
            )}
            {myCode && (
              <>
                <span>
                  {t.yourCode}: <strong dir="ltr">{myCode}</strong>
                </span>
                <button
                  className="secondary"
                  onClick={() => {
                    navigator.clipboard?.writeText(myCode);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                  }}
                >
                  {copied ? t.copied : t.copy}
                </button>
                <button className="danger" onClick={endCall}>{t.endCall}</button>
              </>
            )}
            <button className="secondary" onClick={() => toggleTrack("video")}>
              {t.camera}: {camOn ? "✓" : "✕"}
            </button>
            <button className="secondary" onClick={() => toggleTrack("audio")}>
              {t.mic}: {micOn ? "✓" : "✕"}
            </button>
          </div>

          <div className="panel" style={{ marginTop: 14 }}>
            <h2>{t.signPhrases}</h2>
            <div className="phrases">
              {PHRASES.map((p) => (
                <button key={p.id} onClick={() => sendSign(p)}>
                  {lang === "ar" ? p.ar : p.en}
                </button>
              ))}
            </div>
          </div>
        </section>

        <aside className="panel">
          <h2>{t.chat}</h2>
          <div className="chat">
            {messages.map((m) => (
              <div key={m.id} className={m.from === "me" ? "msg me" : "msg"}>
                {m.text}
                {m.gloss && m.gloss.length > 0 && <small dir="ltr">{m.gloss.join(" · ")}</small>}
              </div>
            ))}
          </div>
          <form
            className="row"
            onSubmit={(e) => {
              e.preventDefault();
              sendText(input);
              setInput("");
            }}
          >
            <input value={input} onChange={(e) => setInput(e.target.value)} placeholder={t.typeHere} />
            <button type="submit">{t.send}</button>
          </form>
          <button className="secondary" onClick={startListening} disabled={listening}>
            {listening ? t.listening : t.speak}
          </button>
        </aside>
      </main>
    </>
  );
}
