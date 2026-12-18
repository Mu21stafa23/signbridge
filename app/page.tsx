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

  /** Text (typed or spoken) -> avatar signing + caption + send to peer. */
  const sendText = useCallback(
    async (raw: string) => {
      const text = raw.trim();
      if (!text) return;
      const result = await textToSign(text, lang);
      addMsg("me", text, result.gloss);
      showSigning(result.phraseId, result.gloss, text);
      connRef.current?.send({ type: "chat", text, gloss: result.gloss, phraseId: result.phraseId } satisfies WireMsg);
    },
    [lang, addMsg, showSigning]
  );

  /** Sign phrase button -> text + voice + send to peer. */
  const sendSign = useCallback(
    (phrase: Phrase) => {
      const text = lang === "ar" ? phrase.ar : phrase.en;
      const gloss = lang === "ar" ? phrase.glossAr : phrase.glossAsl;
      addMsg("me", text, gloss);
      showSigning(phrase.id, gloss, text);
      speak(text);
      connRef.current?.send({ type: "sign", phraseId: phrase.id } satisfies WireMsg);
    },
    [lang, addMsg, showSigning, speak]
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

  const setupPeer = useCallback(
    async (code: string, joinTarget: string | null) => {
      setError("");
      const stream = await getStream();
      try {
        const { default: Peer } = await import("peerjs");
        const peer = new Peer(`signbridge-${code}`, {
          debug: 1,
          config: {
            iceServers: [
              { urls: "stun:stun.l.google.com:19302" },
              { urls: "stun:global.stun.twilio.com:3478" },
              { urls: "turn:openrelay.metered.ca:80", username: "openrelayproject", credential: "openrelayproject" },
              { urls: "turn:openrelay.metered.ca:443", username: "openrelayproject", credential: "openrelayproject" },
            ],
          },
        });
        peerRef.current = peer;

        peer.on("error", () => setError(t.errPeer));
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        peer.on("connection", (conn: any) => {
          connRef.current = conn;
          conn.on("data", (d: unknown) => handleWireRef.current(d as WireMsg));
          conn.on("open", () => {
            setConnected(true);
            setCaption(t.peerJoined);
            setStatus(t.peerJoined);
            if (stream && conn.peer) {
              const call = peer.call(conn.peer, stream);
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              call?.on("stream", (remote: any) => {
                if (remoteVideoRef.current) {
                  remoteVideoRef.current.srcObject = remote;
                  remoteVideoRef.current.play().catch(() => {});
                }
              });
            }
          });
          conn.on("close", () => setConnected(false));
        });
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        peer.on("call", (call: any) => {
          call.answer(stream ?? undefined);
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          call.on("stream", (remote: any) => {
            if (remoteVideoRef.current) {
              remoteVideoRef.current.srcObject = remote;
              remoteVideoRef.current.play().catch(() => {});
            }
            setConnected(true);
          });
        });

        peer.on("open", () => {
          setMyCode(code);
          if (joinTarget) {
            const conn = peer.connect(`signbridge-${joinTarget}`, { reliable: true });
            connRef.current = conn;
            conn.on("data", (d: unknown) => handleWireRef.current(d as WireMsg));
            conn.on("open", () => {
              setConnected(true);
              setCaption(t.peerJoined);
            });
            conn.on("close", () => setConnected(false));
            if (stream) {
              const call = peer.call(`signbridge-${joinTarget}`, stream);
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              call?.on("stream", (remote: any) => {
                if (remoteVideoRef.current) {
                  remoteVideoRef.current.srcObject = remote;
                  remoteVideoRef.current.play().catch(() => {});
                }
                setConnected(true);
              });
            }
          } else {
            setCaption(t.waiting);
            setStatus(t.waiting);
          }
        });
      } catch {
        setError(t.errPeer);
      }
    },
    [getStream, t]
  );

  const createRoom = () => setupPeer(randomCode(), null);
  const joinRoom = () => {
    const code = joinCode.trim().toUpperCase();
    if (code.length !== 6) {
      setError(t.errCode);
      return;
    }
    setupPeer(randomCode(), code);
  };

  const endCall = () => {
    connRef.current?.close();
    peerRef.current?.destroy();
    connRef.current = null;
    peerRef.current = null;
    setConnected(false);
    setMyCode(null);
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
