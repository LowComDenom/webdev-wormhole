import { useState } from "react";
import { BarChart3, Camera, Hash, ImagePlus, KeyRound, Mic, Plus, Search, Send, Sparkles, Trash2, Users } from "lucide-react";
import { createAudioBlobUrl, extractWaveformFromBlob } from "@/lib/audioSynth";
import { ACCENT_SWATCHES, AVATAR_PRESETS, INITIAL_CONVERSATIONS, INITIAL_USERS, createSeedMessages, type RelayAttachment, type RelayConversation, type RelayMessage, type RelayUser } from "./relayData";
import { AudioMessagePlayer } from "./AudioMessagePlayer";
import { RelaySearchPanel } from "./RelaySearchPanel";
import { RelayStatsView } from "./RelayStatsView";
import { XRAY_TOPICS, XRayDrawer, type XRayTopic } from "./XRayDrawer";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

const initials = (name: string) => name.trim().split(/\s+/).map((p) => p[0] ?? "").join("").slice(0, 2).toUpperCase() || "?";
const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

// Center-crop uploaded photos to a crisp 256x256 square data URL (falls back to FileReader if canvas is unavailable)
async function cropSquareAvatar(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.readAsDataURL(file);
  });
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Unsupported image format."));
      el.src = dataUrl;
    });
    const size = 256, side = Math.min(img.width, img.height);
    const sx = Math.floor((img.width - side) / 2), sy = Math.floor((img.height - side) / 2);
    const canvas = document.createElement("canvas");
    canvas.width = size; canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) return dataUrl;
    ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
    return canvas.toDataURL("image/png");
  } catch {
    return dataUrl;
  }
}

function UserAvatar({ name, accentColor, avatarUrl, className = "h-8 w-8", textClass = "text-[11px]" }: {
  name: string; accentColor: string; avatarUrl?: string; className?: string; textClass?: string;
}) {
  return (
    <Avatar className={className}>
      {avatarUrl && <AvatarImage src={avatarUrl} alt={`${name} avatar`} />}
      <AvatarFallback className={`text-white ${textClass}`} style={{ backgroundColor: accentColor }}>
        {initials(name)}
      </AvatarFallback>
    </Avatar>
  );
}

export function RelayApp() {
  const [users, setUsers] = useState<RelayUser[]>(INITIAL_USERS);
  const [currentUserId, setCurrentUserId] = useState("u_maya");
  const [conversations, setConversations] = useState<RelayConversation[]>(INITIAL_CONVERSATIONS);
  const [messages, setMessages] = useState<RelayMessage[]>(() => createSeedMessages());
  const [activeConvId, setActiveConvId] = useState("c_edge");
  const [draft, setDraft] = useState("");
  const [viewMode, setViewMode] = useState<"chat" | "stats">("chat");
  const [searchOpen, setSearchOpen] = useState(false);
  const [xrayMode, setXrayMode] = useState(false);
  const [xrayTopic, setXrayTopic] = useState<XRayTopic | null>(null);
  const [highlightMsgId, setHighlightMsgId] = useState<string | null>(null);
  const [lightboxAtt, setLightboxAtt] = useState<RelayAttachment | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [newGroupOpen, setNewGroupOpen] = useState(false);
  const [typingUser, setTypingUser] = useState<string | null>(null);
  const [pendingAttachments, setPendingAttachments] = useState<RelayAttachment[]>([]);
  const [ocrDraft, setOcrDraft] = useState("");

  const currentUser = users.find((u) => u.id === currentUserId) ?? users[0];
  const [prof, setProf] = useState({ name: currentUser.displayName, status: currentUser.statusText, bio: currentUser.bio, accentColor: currentUser.accentColor, avatarUrl: currentUser.avatarUrl });
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [groupTitle, setGroupTitle] = useState("");
  const [groupSelected, setGroupSelected] = useState<string[]>(["u_noah", "u_lin"]);

  const activeConv = conversations.find((c) => c.id === activeConvId) ?? conversations[0];
  const activeMessages = messages.filter((m) => m.conversationId === activeConv.id);

  const getConvLabel = (conv: RelayConversation) =>
    conv.kind === "group"
      ? (conv.title ?? "Untitled Group")
      : (users.find((u) => u.id === (conv.memberIds.find((id) => id !== currentUserId) ?? conv.memberIds[0]))?.displayName ?? "Direct Message");

  const selectConversation = (id: string) => {
    setActiveConvId(id);
    setViewMode("chat");
    setConversations((prev) => prev.map((c) => (c.id === id ? { ...c, unreadCount: 0 } : c)));
  };

  const handleImagePick = (file: File) => {
    setPendingAttachments((p) => [...p, { id: `att_${Date.now()}`, kind: "image", filename: file.name, url: URL.createObjectURL(file), byteSize: file.size, caption: ocrDraft.trim() || file.name, ocrText: ocrDraft.trim() || undefined }]);
    setOcrDraft("");
  };

  const handleAudioPick = async (file: File) => {
    let peaks = Array.from({ length: 40 }, (_, i) => 0.25 + ((i * 19) % 70) / 100);
    let durationSec = 4;
    try { ({ peaks, durationSec } = await extractWaveformFromBlob(file, 40)); } catch { /* fallback */ }
    setPendingAttachments((p) => [...p, { id: `att_${Date.now()}`, kind: "audio", filename: file.name, url: URL.createObjectURL(file), byteSize: file.size, durationSec, peaks, transcript: ocrDraft.trim() || `Uploaded audio memo (${file.name}).` }]);
    setOcrDraft("");
  };

  const attachVoiceMemo = () => {
    const synth = createAudioBlobUrl(Math.floor(Math.random() * 8) + 1, 3.6);
    setPendingAttachments((p) => [...p, { id: `att_${Date.now()}`, kind: "audio", filename: `voice-note-${p.length + 1}.wav`, ...synth, transcript: ocrDraft.trim() || "Quick voice update: all D1 SQLite queries and passkey assertions look healthy!" }]);
    setOcrDraft("");
  };

  const sendMessage = () => {
    const text = draft.trim();
    if (!text && !pendingAttachments.length) return;
    setMessages((p) => [...p, { id: `rm_${Date.now()}`, conversationId: activeConv.id, senderId: currentUserId, body: text || (pendingAttachments[0].kind === "image" ? "Shared an image" : "Sent a voice note"), createdAt: Date.now(), attachments: pendingAttachments }]);
    setDraft("");
    setPendingAttachments([]);
    const peer = users.find((u) => u.id === activeConv.memberIds.find((id) => id !== currentUserId));
    if (peer) {
      setTypingUser(peer.displayName);
      setTimeout(() => {
        setTypingUser(null);
        setMessages((p) => [...p, { id: `rm_rep_${Date.now()}`, conversationId: activeConv.id, senderId: peer.id, body: `Got it! Indexed "${text.slice(0, 32) || "attachment"}" for instant group search.`, createdAt: Date.now(), attachments: [] }]);
      }, 1100);
    }
  };

  const handleAvatarUpload = async (file: File) => {
    if (file.size > MAX_AVATAR_BYTES) { setAvatarError("Profile picture must be 2 MB or smaller."); return; }
    if (!file.type.startsWith("image/")) { setAvatarError("Select a PNG, JPEG, WebP, or GIF image."); return; }
    setAvatarError(null);
    try {
      const cropped = await cropSquareAvatar(file);
      setProf((prev) => ({ ...prev, avatarUrl: cropped }));
    } catch (err) {
      setAvatarError(err instanceof Error ? err.message : "Could not process image.");
    }
  };

  const openProfileDialog = () => {
    setAvatarError(null);
    setProf({ name: currentUser.displayName, status: currentUser.statusText, bio: currentUser.bio, accentColor: currentUser.accentColor, avatarUrl: currentUser.avatarUrl });
    setProfileOpen(true);
  };

  const saveProfile = () => {
    setUsers((prev) => prev.map((u) => u.id === currentUserId
      ? { ...u, displayName: prof.name.trim() || u.displayName, statusText: prof.status.trim() || u.statusText, bio: prof.bio.trim(), accentColor: prof.accentColor, avatarUrl: prof.avatarUrl }
      : u));
    setProfileOpen(false);
  };

  const createGroup = () => {
    if (!groupTitle.trim() || groupSelected.length < 2) return;
    const conv: RelayConversation = { id: `c_grp_${Date.now()}`, kind: "group", title: groupTitle.trim(), description: `Custom group with ${groupSelected.length + 1} members.`, memberIds: [currentUserId, ...groupSelected], unreadCount: 0 };
    setConversations((p) => [conv, ...p]);
    setActiveConvId(conv.id);
    setViewMode("chat");
    setGroupTitle("");
    setNewGroupOpen(false);
  };

  const jumpToMessage = (id: string) => {
    setHighlightMsgId(id);
    setTimeout(() => document.getElementById(`relay-msg-${id}`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 60);
    setTimeout(() => setHighlightMsgId(null), 3200);
  };

  const xrayPin = (key: keyof typeof XRAY_TOPICS, label: string) =>
    xrayMode ? (
      <button type="button" onClick={() => setXrayTopic(XRAY_TOPICS[key])} className="inline-flex items-center gap-1 rounded-full border border-indigo-400 bg-indigo-500/20 px-2 py-0.5 text-[10px] font-bold text-indigo-700 dark:text-indigo-200 hover:bg-indigo-500/35 cursor-pointer animate-pulse">
        <Sparkles className="h-2.5 w-2.5" />{label}
      </button>
    ) : null;

  return (
    <div className="rounded-2xl border border-border bg-card shadow-lg overflow-hidden flex flex-col min-h-[640px]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/50 px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-primary-foreground text-xs font-bold">R</div>
          <span className="font-bold text-sm tracking-tight">Relay Messaging</span>
          {xrayPin("auth", "Auth X-Ray")}
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <label className="flex items-center gap-1.5 text-xs font-medium cursor-pointer">
            <Switch checked={xrayMode} onCheckedChange={setXrayMode} />
            <span className={xrayMode ? "text-primary font-semibold" : "text-muted-foreground"}>X-Ray Mode</span>
          </label>
          {xrayPin("profile", "Profile X-Ray")}
          <Button size="sm" variant="outline" className="h-7 text-xs gap-1.5 pl-1.5" onClick={openProfileDialog}>
            <UserAvatar name={currentUser.displayName} accentColor={currentUser.accentColor} avatarUrl={currentUser.avatarUrl} className="h-5 w-5" textClass="text-[9px]" />
            {currentUser.displayName}
          </Button>
        </div>
      </div>

      <div className="grid flex-1 md:grid-cols-[260px_1fr] min-h-0">
        <aside className="border-b md:border-b-0 md:border-r border-border bg-sidebar p-3 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between px-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1">Groups (3+) {xrayPin("groups", "SQL")}</span>
                <button type="button" onClick={() => setNewGroupOpen(true)} className="rounded p-0.5 text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer" aria-label="New group"><Plus className="h-3.5 w-3.5" /></button>
              </div>
              {conversations.filter((c) => c.kind === "group").map((conv) => (
                <button key={conv.id} type="button" onClick={() => selectConversation(conv.id)} className={`w-full flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors cursor-pointer ${activeConvId === conv.id && viewMode === "chat" ? "bg-primary text-primary-foreground font-medium" : "hover:bg-accent text-foreground"}`}>
                  <span className="flex items-center gap-2 truncate"><Hash className="h-3.5 w-3.5 shrink-0 opacity-80" /><span className="truncate">{conv.title}</span></span>
                  <span className="text-[10px] opacity-75 shrink-0">{conv.memberIds.length}</span>
                </button>
              ))}
            </div>

            <div className="space-y-1.5">
              <span className="px-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block">Direct Messages</span>
              {conversations.filter((c) => c.kind === "dm").map((conv) => {
                const peer = users.find((u) => u.id === (conv.memberIds.find((id) => id !== currentUserId) ?? conv.memberIds[0]));
                return (
                  <button key={conv.id} type="button" onClick={() => selectConversation(conv.id)} className={`w-full flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors cursor-pointer ${activeConvId === conv.id && viewMode === "chat" ? "bg-primary text-primary-foreground font-medium" : "hover:bg-accent text-foreground"}`}>
                    <span className="flex items-center gap-2 truncate">
                      <span className="relative shrink-0">
                        <UserAvatar name={peer?.displayName ?? "DM"} accentColor={peer?.accentColor ?? "#6366f1"} avatarUrl={peer?.avatarUrl} className="h-6 w-6" textClass="text-[9px]" />
                        <span className={`absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full ring-1 ring-sidebar ${peer?.online ? "bg-emerald-500" : "bg-muted-foreground/40"}`} />
                      </span>
                      <span className="truncate">{peer?.displayName}</span>
                    </span>
                    {conv.unreadCount > 0 && <span className="rounded-full bg-amber-500 px-1.5 py-0.2 text-[10px] font-bold text-black">{conv.unreadCount}</span>}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-2.5 space-y-2">
            <div className="flex items-center gap-2">
              <UserAvatar name={currentUser.displayName} accentColor={currentUser.accentColor} avatarUrl={currentUser.avatarUrl} className="h-8 w-8 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-semibold truncate">{currentUser.displayName}</p>
                <p className="text-[10px] text-muted-foreground truncate flex items-center gap-1"><KeyRound className="h-2.5 w-2.5" />{currentUser.authBadge}</p>
              </div>
            </div>
            <div className="flex items-center gap-1 flex-wrap">
              {users.slice(0, 3).map((u) => (
                <button key={u.id} type="button" onClick={() => setCurrentUserId(u.id)} className={`rounded px-1.5 py-0.5 text-[10px] border cursor-pointer ${currentUserId === u.id ? "border-primary bg-primary/15 text-primary font-semibold" : "border-border text-muted-foreground hover:text-foreground"}`}>@{u.handle}</button>
              ))}
            </div>
          </div>
        </aside>

        <section className="flex flex-col min-h-[540px] max-h-[680px]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2.5 bg-background/70">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm font-bold truncate">{viewMode === "stats" ? "User Statistics & Data" : getConvLabel(activeConv)}</h2>
                {viewMode === "chat" && <Badge variant="outline" className="text-[10px] gap-1"><Users className="h-2.5 w-2.5" />{activeConv.memberIds.length} members</Badge>}
              </div>
              {viewMode === "chat" && activeConv.description && <p className="text-[11px] text-muted-foreground truncate">{activeConv.description}</p>}
            </div>
            <div className="flex items-center gap-1.5">
              {xrayPin("search", "Search X-Ray")}
              <Button size="sm" variant={searchOpen && viewMode === "chat" ? "default" : "outline"} className="h-7 text-xs gap-1" onClick={() => { setViewMode("chat"); setSearchOpen((v) => !v); }}>
                <Search className="h-3.5 w-3.5" />Search
              </Button>
              {xrayPin("stats", "Stats X-Ray")}
              <Button size="sm" variant={viewMode === "stats" ? "default" : "outline"} className="h-7 text-xs gap-1" onClick={() => setViewMode((m) => (m === "stats" ? "chat" : "stats"))}>
                <BarChart3 className="h-3.5 w-3.5" />Stats
              </Button>
            </div>
          </div>

          {viewMode === "stats" ? (
            <RelayStatsView messages={messages} conversations={conversations} users={users} currentUserId={currentUserId} />
          ) : (
            <>
              {searchOpen && <RelaySearchPanel conversationTitle={getConvLabel(activeConv)} messages={activeMessages} users={users} onJumpToMessage={jumpToMessage} onClose={() => setSearchOpen(false)} />}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {activeMessages.map((msg) => {
                  const sender = users.find((u) => u.id === msg.senderId) ?? currentUser;
                  const mine = msg.senderId === currentUserId;
                  return (
                    <div key={msg.id} id={`relay-msg-${msg.id}`} className={`flex gap-2.5 animate-msg-pop ${mine ? "flex-row-reverse" : ""} ${msg.id === highlightMsgId ? "rounded-xl p-1.5 animate-highlight-jump" : ""}`}>
                      <UserAvatar name={sender.displayName} accentColor={sender.accentColor} avatarUrl={sender.avatarUrl} className="h-8 w-8 shrink-0 mt-0.5" />
                      <div className={`space-y-1.5 max-w-[78%] ${mine ? "items-end flex flex-col" : ""}`}>
                        <div className="flex items-center gap-2 text-[11px]">
                          <span className="font-semibold">{sender.displayName}</span>
                          <span className="text-muted-foreground">{new Date(msg.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                        </div>
                        <div className={`rounded-2xl px-3.5 py-2 text-sm leading-relaxed ${mine ? "bg-primary text-primary-foreground rounded-tr-sm" : "bg-muted text-foreground rounded-tl-sm"}`}>{msg.body}</div>
                        {msg.attachments.map((att) => (
                          <div key={att.id} className="space-y-1">
                            {xrayPin("media", "Media 206")}
                            {att.kind === "image" ? (
                              <button type="button" onClick={() => setLightboxAtt(att)} className="overflow-hidden rounded-xl border border-border bg-background hover:border-primary transition-colors cursor-pointer block text-left max-w-[340px]">
                                <img src={att.url} alt={att.caption || att.filename} className="w-full h-auto max-h-56 object-cover" />
                                <div className="px-2.5 py-1.5 text-[10.5px] text-muted-foreground flex items-center justify-between gap-2">
                                  <span className="truncate font-mono">{att.filename}</span>
                                  {att.ocrText && <Badge variant="cyan" className="text-[9px] px-1 py-0">OCR</Badge>}
                                </div>
                              </button>
                            ) : <AudioMessagePlayer attachment={att} />}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
                {typingUser && (
                  <div className="flex items-center gap-2 text-xs text-muted-foreground pl-10">
                    <span>{typingUser} is typing</span>
                    <span className="flex gap-1">{[0, 1, 2].map((d) => <span key={d} className="h-1.5 w-1.5 rounded-full bg-primary animate-typing-dot" style={{ animationDelay: `${d * 140}ms` }} />)}</span>
                  </div>
                )}
              </div>

              <div className="border-t border-border bg-muted/30 p-3 space-y-2">
                {pendingAttachments.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {pendingAttachments.map((att) => (
                      <Badge key={att.id} variant="indigo" className="gap-1.5 py-1">
                        {att.filename}
                        <button type="button" onClick={() => setPendingAttachments((p) => p.filter((x) => x.id !== att.id))} className="hover:opacity-70 cursor-pointer">×</button>
                      </Badge>
                    ))}
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <label className="inline-flex h-8 items-center gap-1 rounded-md border border-input bg-background px-2.5 text-xs font-medium hover:bg-accent cursor-pointer shrink-0">
                    <ImagePlus className="h-3.5 w-3.5 text-cyan-500" /><span className="hidden sm:inline">Image</span>
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && handleImagePick(e.target.files[0])} />
                  </label>
                  <label className="inline-flex h-8 items-center gap-1 rounded-md border border-input bg-background px-2.5 text-xs font-medium hover:bg-accent cursor-pointer shrink-0">
                    <Mic className="h-3.5 w-3.5 text-rose-500" /><span className="hidden sm:inline">Audio</span>
                    <input type="file" accept="audio/*" className="hidden" onChange={(e) => e.target.files?.[0] && void handleAudioPick(e.target.files[0])} />
                  </label>
                  <Button size="sm" variant="outline" className="h-8 text-xs shrink-0" onClick={attachVoiceMemo}>+ Demo Voice</Button>
                  <Input value={ocrDraft} onChange={(e) => setOcrDraft(e.target.value)} placeholder="Optional caption/transcript for search..." className="h-8 text-xs hidden lg:block" />
                </div>
                <div className="flex gap-2">
                  <Input value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); } }} placeholder={`Message ${getConvLabel(activeConv)}...`} className="flex-1" />
                  <Button onClick={sendMessage}><Send className="h-4 w-4" />Send</Button>
                </div>
              </div>
            </>
          )}
        </section>
      </div>

      <Dialog open={Boolean(lightboxAtt)} onOpenChange={(o) => !o && setLightboxAtt(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>{lightboxAtt?.filename}</DialogTitle><DialogDescription>{lightboxAtt?.caption}</DialogDescription></DialogHeader>
          {lightboxAtt && (
            <div className="space-y-3">
              <img src={lightboxAtt.url} alt={lightboxAtt.caption} className="w-full rounded-lg border border-border" />
              {lightboxAtt.ocrText && <div className="rounded-lg bg-muted p-3 text-xs"><p className="font-semibold mb-1">Indexed OCR Text (Searchable):</p><code className="font-mono text-muted-foreground">{lightboxAtt.ocrText}</code></div>}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={profileOpen} onOpenChange={setProfileOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Edit Profile &amp; Picture</DialogTitle><DialogDescription>Changes to your avatar, display name, and accent color sync immediately across every message bubble, DM row, and stats leaderboard.</DialogDescription></DialogHeader>
          <div className="space-y-4">
            <div className="flex items-center gap-4 rounded-xl border border-border bg-muted/35 p-3">
              <UserAvatar name={prof.name || currentUser.displayName} accentColor={prof.accentColor} avatarUrl={prof.avatarUrl} className="h-16 w-16 shrink-0 ring-2 ring-primary/50" textClass="text-lg" />
              <div className="space-y-1.5 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-input bg-background px-2.5 text-xs font-semibold hover:bg-accent">
                    <Camera className="h-3.5 w-3.5 text-primary" />Upload Photo
                    <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void handleAvatarUpload(f); }} />
                  </label>
                  {prof.avatarUrl && (
                    <Button type="button" size="sm" variant="ghost" className="h-8 px-2 text-xs text-muted-foreground hover:text-destructive" onClick={() => { setAvatarError(null); setProf((p) => ({ ...p, avatarUrl: undefined })); }}>
                      <Trash2 className="h-3.5 w-3.5" />Remove
                    </Button>
                  )}
                </div>
                <p className="text-[11px] text-muted-foreground">Auto-cropped square (PNG/JPEG/WebP, max 2 MB).</p>
                {avatarError && <p role="alert" className="text-[11px] text-destructive">{avatarError}</p>}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Quick Preset Avatars</Label>
              <div className="flex flex-wrap items-center gap-2">
                {AVATAR_PRESETS.map((preset) => (
                  <button key={preset.id} type="button" onClick={() => { setAvatarError(null); setProf((p) => ({ ...p, avatarUrl: preset.url })); }} aria-label={`Use ${preset.label} avatar`} title={preset.label} className={`rounded-full p-0.5 transition-all cursor-pointer ${prof.avatarUrl === preset.url ? "ring-2 ring-primary scale-105" : "opacity-80 hover:opacity-100"}`}>
                    <img src={preset.url} alt={preset.label} className="h-9 w-9 rounded-full object-cover" />
                  </button>
                ))}
                <div className="ml-auto flex items-center gap-1.5">
                  {ACCENT_SWATCHES.map((hex) => (
                    <button key={hex} type="button" onClick={() => setProf((p) => ({ ...p, accentColor: hex }))} aria-label={`Accent ${hex}`} className={`h-5 w-5 rounded-full cursor-pointer transition-transform ${prof.accentColor === hex ? "ring-2 ring-offset-2 ring-offset-background ring-foreground scale-110" : "opacity-75 hover:opacity-100"}`} style={{ backgroundColor: hex }} />
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-1"><Label>Display Name</Label><Input value={prof.name} onChange={(e) => setProf({ ...prof, name: e.target.value })} /></div>
            <div className="space-y-1"><Label>Status Text</Label><Input value={prof.status} onChange={(e) => setProf({ ...prof, status: e.target.value })} /></div>
            <div className="space-y-1"><Label>Bio</Label><Textarea value={prof.bio} onChange={(e) => setProf({ ...prof, bio: e.target.value })} /></div>
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setProfileOpen(false)}>Cancel</Button><Button onClick={saveProfile}>Save Profile</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={newGroupOpen} onOpenChange={setNewGroupOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Create Message Group (3+ People)</DialogTitle><DialogDescription>Pick at least 2 other members so the group has 3 or more total participants.</DialogDescription></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1"><Label>Group Name</Label><Input value={groupTitle} onChange={(e) => setGroupTitle(e.target.value)} placeholder="e.g. Workers Perf Guild" /></div>
            <div className="space-y-2">
              <Label>Select Members ({groupSelected.length + 1} total)</Label>
              {users.filter((u) => u.id !== currentUserId).map((u) => (
                <label key={u.id} className="flex items-center gap-2.5 text-sm cursor-pointer">
                  <Checkbox checked={groupSelected.includes(u.id)} onCheckedChange={(c) => setGroupSelected((p) => c ? [...p, u.id] : p.filter((id) => id !== u.id))} />
                  <UserAvatar name={u.displayName} accentColor={u.accentColor} avatarUrl={u.avatarUrl} className="h-6 w-6" textClass="text-[9px]" />
                  <span>{u.displayName}</span><span className="text-xs text-muted-foreground">@{u.handle}</span>
                </label>
              ))}
            </div>
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setNewGroupOpen(false)}>Cancel</Button><Button onClick={createGroup} disabled={!groupTitle.trim() || groupSelected.length < 2}>Create Group</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <XRayDrawer topic={xrayTopic} onClose={() => setXrayTopic(null)} />
    </div>
  );
}
