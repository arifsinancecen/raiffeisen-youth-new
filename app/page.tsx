"use client";
// ============================================================
// Raiffeisen Youth — "Play, Invite, Belong"  ·  FRONTEND (API-connected)
// Same UI/mascot/animations as the prototype, but all stat changes now
// come from the backend. Source of truth = GET /api/user/:id snapshot.
// Only `userId` is stored in localStorage. No reward logic lives here.
// Paste at: app/page.tsx   (requires lib/api-client.ts + the API routes)
// ============================================================
import { useState, useEffect } from "react";
import {
  Home, Sparkles, Flame, Users, Trophy, Gift, MessageCircle,
  Zap, Check, ChevronRight, Star, Plus, TrendingUp, MapPin, Award,
  HelpCircle, Type, X, ArrowLeft, Upload, Camera, ShieldCheck, User, Loader2, Lightbulb,
} from "lucide-react";
import { api } from "@/lib/api-client";

const LS_KEY = "ry_userId";
// guarded localStorage (never throws — safe in any environment)
const ls = {
  get: () => { try { return localStorage.getItem(LS_KEY); } catch { return null; } },
  set: (v: string) => { try { localStorage.setItem(LS_KEY, v); } catch {} },
  clear: () => { try { localStorage.removeItem(LS_KEY); } catch {} },
};
const firstNameOf = (full?: string | null) => (full ? full.trim().split(/\s+/)[0] : "");

const UNIVERSITIES = ["UNYT", "University of Tirana", "Epoka University", "Polis University", "Canadian Institute of Technology", "Other"];
// Question text lives here; backend authorizes the reward. `correct` is only
// used to colour the options instantly — the XP/Sparks come from the API.
const QUIZ_POOL = [
  { id: 0,  q: "Smartest first step to start saving as a student?", a: ["Save a small fixed amount every week", "Wait until you earn a lot more", "Keep everything in checking"], correct: 0 },
  { id: 1,  q: "A friend texts asking for your card PIN to 'send you money'. You…", a: ["Never share your PIN — no one needs it", "Share it quickly to get the money", "Share just the first two digits"], correct: 0 },
  { id: 2,  q: "Which is the easiest 'unnecessary spend' a student can trim?", a: ["Daily delivery coffee", "Rent", "Textbooks"], correct: 0 },
  { id: 3,  q: "What's the difference between a 'need' and a 'want'?", a: ["They cost the same", "A need is essential; a want is nice-to-have", "A want is always urgent"], correct: 1 },
  { id: 4,  q: "An 'emergency fund' is money you keep for…", a: ["Your next holiday", "Daily coffee", "Unexpected costs like a phone repair"], correct: 2 },
  { id: 5,  q: "You have streaming subscriptions you rarely use. Best move?", a: ["Cancel the ones you don't watch", "Keep them all just in case", "Add a fourth one"], correct: 0 },
  { id: 6,  q: "A 'budget' is basically…", a: ["A type of bank account", "A plan for money coming in and going out", "A loan from the bank"], correct: 1 },
  { id: 7,  q: "You get your monthly allowance. A healthy habit is to…", a: ["Set aside savings first, then spend the rest", "Spend first, save what's left", "Spend it all in the first week"], correct: 0 },
  { id: 8,  q: "An email says you won a prize — just 'confirm your bank login'. You…", a: ["Log in quickly to claim it", "Forward your password to be safe", "Ignore and delete it — it's a scam"], correct: 2 },
  { id: 9,  q: "Why can saving small amounts early still help?", a: ["Saving early has no real benefit", "Money can grow as it adds up over time", "You must save a lot or nothing"], correct: 1 },
  { id: 10, q: "Your debit card is lost. The first thing to do is…", a: ["Freeze or block the card right away", "Wait a few days to see if it turns up", "Post about it online"], correct: 0 },
  { id: 11, q: "Which keeps your online accounts safer?", a: ["One simple password everywhere", "Your birthday as the password", "A strong, unique password per account"], correct: 2 },
  { id: 12, q: "Tracking your spending each week helps you…", a: ["See where your money goes and adjust", "Spend more without noticing", "Avoid ever saving"], correct: 0 },
  { id: 13, q: "What does 'credit' generally mean?", a: ["Free money you never repay", "Borrowing money you'll pay back later", "Money only banks can use"], correct: 1 },
  { id: 14, q: "Best way to handle a small money gift (a windfall)?", a: ["Save part of it before spending", "Spend all of it immediately", "Lend it all to a friend"], correct: 0 },
];
// Show a daily-rotating set of 3 questions from the pool (deterministic by day).
// `QUIZ` keeps its original name + shape, so the quiz UI and API calls are unchanged.
const QUIZ_DAY = Math.floor(Date.now() / 86400000);
const QUIZ = Array.from({ length: 3 }, (_, k) => QUIZ_POOL[(QUIZ_DAY * 3 + k) % QUIZ_POOL.length]);
// Finance word-of-the-day pool (all 4 letters). One is chosen per day,
// deterministically, so it changes daily and is the same for everyone that day.
const WORDS = ["SAVE", "CARD", "GOAL", "CASH", "BANK", "COIN", "BILL", "PLAN", "FUND", "LOAN"];
const WORD = WORDS[Math.floor(Date.now() / 86400000) % WORDS.length];

// Pool of youth-friendly money tips for the "Read a money tip" mission.
const TIPS = [
  "Save before you spend. Even €0.50 a day builds a real habit.",
  "Never share your PIN, even with friends. Banks will never ask for it.",
  "Cancel one unused subscription and move that money into savings.",
  "A budget is not a restriction — it's a plan for your freedom.",
  "Small daily spending choices can become big monthly savings.",
  "Use a strong password and never reuse it for banking apps.",
  "An emergency fund protects you from surprise costs.",
  "Before buying, ask: do I need this, or do I just want it today?",
  "Track your spending for one week — you'll immediately see patterns.",
  "The best saving habit is consistency, not the amount.",
];

const styles = `
@keyframes floatUp{0%{opacity:0;transform:translateY(6px) scale(.9)}15%{opacity:1}100%{opacity:0;transform:translateY(-34px) scale(1.05)}}
@keyframes popIn{0%{transform:scale(.85);opacity:0}60%{transform:scale(1.04)}100%{transform:scale(1);opacity:1}}
@keyframes slideUp{0%{transform:translateY(20px);opacity:0}100%{transform:translateY(0);opacity:1}}
@keyframes bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}
@keyframes bounce2{0%,100%{transform:translateY(0) scale(1)}30%{transform:translateY(-12px) scale(1.05)}60%{transform:translateY(0) scale(.97)}}
.an-pop{animation:popIn .35s ease both}.an-slide{animation:slideUp .3s ease both}
.an-bob{animation:bob 2.4s ease-in-out infinite}.an-cele{animation:bounce2 .7s ease}
`;

/* ---------------- MASCOT (unchanged) ---------------- */
function Mascot({ size = 64, bob = true }: { size?: number; mood?: string; bob?: boolean }) {
  return (
    <img
      src="/mascot.png"
      alt="Raiffeisen Youth mascot"
      className={bob ? "an-bob" : ""}
      style={{ height: size, width: "auto", objectFit: "contain", display: "block" }}
      draggable={false}
    />
  );
}
function MascotBubble({ text, mood = "happy", size = 56 }: { text: string; mood?: string; size?: number }) {
  return (<div className="flex items-end gap-2"><Mascot size={size} mood={mood} /><div className="bg-white rounded-2xl rounded-bl-sm px-4 py-2.5 text-sm text-gray-800 shadow-sm border border-yellow-200 flex-1">{text}</div></div>);
}
// tiny inline spinner used inside buttons while an API call runs
const Spin = () => <Loader2 size={16} className="animate-spin" />;

export default function App() {
  const [booting, setBooting] = useState(true);
  const [view, setView] = useState<"landing" | "onboarding" | "app">("landing");
  const [userId, setUserId] = useState<string | null>(null);
  const [data, setData] = useState<any>(null);          // the snapshot = source of truth
  const [pending, setPending] = useState<string | null>(null); // which action is in-flight
  const [tab, setTab] = useState("home");
  const [toast, setToast] = useState<any>(null);
  const [popup, setPopup] = useState<any>(null);
  const [moneyTip, setMoneyTip] = useState<string | null>(null); // "Read a money tip" overlay
  const [panel, setPanel] = useState<string | null>(null);
  const [chat, setChat] = useState<any[]>([]);
  const [firsts, setFirsts] = useState([
    { key: "saver", label: "First Saver", holder: null as string | null },
    { key: "invite", label: "First Squad Invite", holder: null as string | null },
    { key: "quiz", label: "First Quiz Winner", holder: null as string | null },
    { key: "branch", label: "First Branch Check-In", holder: null as string | null },
    { key: "hero", label: "First Campus Hero", holder: null as string | null },
  ]);
  // quiz local UI state
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizSel, setQuizSel] = useState<number | null>(null);
  const [quizExplain, setQuizExplain] = useState("");
  const [quizScore, setQuizScore] = useState(0);
  const [quizDone, setQuizDone] = useState(false);
  // word + branch are local mini-games (no backend endpoint) — cosmetic only
  const [wordGuesses, setWordGuesses] = useState<string[]>([]);
  const [wordInput, setWordInput] = useState("");
  const [wordStatus, setWordStatus] = useState("playing");
  const [wordDone, setWordDone] = useState(false);
  const [branchDone, setBranchDone] = useState(false);

  const user = data?.user;
  const firstName = firstNameOf(user?.full_name);
  const campusName = data?.campus?.name || "your campus";

  // ---------- helpers ----------
  function showToast(msg: string, tone = "ok") {
    const id = Date.now() + Math.random();
    setToast({ msg, tone, id });
    setTimeout(() => setToast((t: any) => (t && t.id === id ? null : t)), 2600);
  }
  function bigCelebrate(p: any) { setPopup(p); }
  function claimFirst(key: string, fallback: any) {
    // purely cosmetic badge popup — does NOT touch XP/Sparks
    setFirsts((arr) => {
      const f = arr.find((x) => x.key === key);
      if (f && f.holder === null) { setTimeout(() => bigCelebrate({ title: "Badge unlocked!", ...fallback }), 0); return arr.map((x) => (x.key === key ? { ...x, holder: "You" } : x)); }
      return arr;
    });
  }

  // re-fetch the snapshot — called after every successful action
  async function hydrate(id: string) {
    const res = await api.getUser(id);
    if (res?.ok) { setData(res); return res; }
    return null;
  }

  // generic action runner: sets loading, calls API, refreshes, handles errors
  async function run(key: string, fn: () => Promise<any>, onOk?: (res: any) => void) {
    if (pending || !userId) return;
    setPending(key);
    try {
      const res = await fn();
      if (!res || res.ok === false) { showToast(res?.error || "Something went wrong", "warn"); return res; }
      await hydrate(userId);           // snapshot stays the source of truth
      onOk?.(res);
      return res;
    } catch {
      showToast("Network error — is the backend running?", "warn");
    } finally {
      setPending(null);
    }
  }

  // ---------- hydration on load ----------
  useEffect(() => {
    (async () => {
      // Hidden developer helper (NOT a public feature): visiting the app with
      // ?reset clears only THIS browser's stored userId, so the booth operator
      // can start a fresh user between sessions. No visible button.
      try {
        if (new URLSearchParams(window.location.search).get("reset") !== null) {
          ls.clear();
          window.history.replaceState({}, "", window.location.pathname);
        }
      } catch {}

      const id = ls.get();
      if (!id) { setBooting(false); return; }
      setUserId(id);
      const res = await hydrate(id);
      if (res?.ok) setView(res.user.onboarding_step >= 3 ? "app" : "onboarding");
      else ls.clear();               // stale id -> start fresh
      setBooting(false);
    })();
  }, []);

  // ---------- ONBOARDING ----------
  async function submitProfile(form: any) {
    setPending("profile");
    try {
      const res = await api.submitProfile(form);          // creates user on first call
      if (!res?.ok) { showToast(res?.error || "Could not save profile", "warn"); return; }
      const id = res.user.id;
      ls.set(id); setUserId(id);                          // remember only the id
      await hydrate(id);
      showToast(`Profile completed! Welcome, ${firstNameOf(res.user.full_name)}.`);
    } catch { showToast("Network error — is the backend running?", "warn"); }
    finally { setPending(null); }
  }
  function verify() { run("verify", () => api.verify(userId!), (res) => showToast(res.message || "Vault unlocked.")); }

  // ---------- gameplay ----------
  function saveStreak() { run("streak", () => api.saveStreak(userId!), (res) => { claimFirst("saver", { badge: "First Saver", sub: "First to save today!", mascotText: "Day one of building wealth!" }); showToast(res.message); }); }
  function completeMission(key: string) { run(`mission:${key}`, () => api.completeMission(userId!, key), () => showToast("Mission complete!")); }
  // "Read a money tip": show a tip first; complete only after "Got it". All other missions behave exactly as before.
  function onMissionGo(key: string) {
    if (key === "read_tip") {
      const m = data?.missions?.find((x: any) => x.key === "read_tip");
      if (m?.done) return;                       // already done -> no-op (Go is also disabled)
      setMoneyTip(TIPS[Math.floor(Math.random() * TIPS.length)]);
      return;
    }
    completeMission(key);
  }
  function inviteFriend() { run("invite", () => api.inviteFriend(userId!), (res) => { claimFirst("invite", { badge: "First Squad Invite", sub: "You filled your squad first!", mascotText: "Nice recruiting!" }); showToast(res.message); }); }
  function completeSquad() { run("squad", () => api.completeSquad(userId!), () => bigCelebrate({ title: "Squad Quest complete!", sub: "Your squad saved €100 together.", mascotText: "Teamwork pays off!" })); }
  function contributeCampus() { run("campus", () => api.contributeCampus(userId!), (res) => { claimFirst("hero", { badge: "First Campus Hero", sub: "You pushed your campus up!", mascotText: "Your campus salutes you!" }); showToast(res.message); }); }
  function redeem(r: any) { run(`reward:${r.key}`, () => api.redeemReward(userId!, r.key), () => bigCelebrate({ title: "Reward redeemed!", sub: r.name, mascotText: "Enjoy — you earned it." })); }

  // quiz: backend awards on correct; we colour options with the local key
  async function answerQuiz(i: number) {
    if (quizSel !== null || !userId) return;
    setQuizSel(i);
    const res = await api.answerQuiz(userId, QUIZ[quizIdx].id, i);
    if (res?.ok) { setQuizExplain(res.explanation || ""); if (res.correct) { setQuizScore((s) => s + 1); await hydrate(userId); } }
  }
  function nextQuiz() {
    if (quizIdx + 1 < QUIZ.length) { setQuizIdx((q) => q + 1); setQuizSel(null); setQuizExplain(""); }
    else { setQuizDone(true); setPanel(null); claimFirst("quiz", { badge: "First Quiz Winner", sub: "First to ace today's quiz!", mascotText: "Money-smart and quick!" }); showToast("Daily quiz complete!"); }
  }
  // coach: GET /api/coach?userId=
  async function askCoach() {
    if (pending || !userId) return;
    setPending("coach");
    try { const res = await api.askCoach(userId); if (res?.ok) setChat((c) => [...c, { text: res.message }]); else showToast(res?.error || "Coach unavailable", "warn"); }
    catch { showToast("Network error", "warn"); }
    finally { setPending(null); }
  }

  // word + branch: local-only mini-games (no backend) — cosmetic celebration
  function feedback(guess: string) {
    const res = Array(4).fill("absent"); const t = WORD.split(""); const g = guess.split("");
    g.forEach((c, i) => { if (c === t[i]) { res[i] = "correct"; t[i] = ""; } });
    g.forEach((c, i) => { if (res[i] === "absent") { const j = t.indexOf(c); if (j > -1) { res[i] = "present"; t[j] = ""; } } });
    return res;
  }
  function submitWord() {
    const g = wordInput.toUpperCase();
    if (g.length !== 4 || !/^[A-Z]{4}$/.test(g)) return showToast("Type a 4-letter word.", "warn");
    const next = [...wordGuesses, g]; setWordGuesses(next); setWordInput("");
    if (g === WORD) { setWordStatus("won"); setWordDone(true); setTimeout(() => { setPanel(null); bigCelebrate({ title: "Word of the Day solved!", sub: `It was "${WORD}"`, mascotText: "Sharp!" }); }, 700); }
    else if (next.length >= 6) setWordStatus("lost");
  }
  function branchCheckIn() {
    if (branchDone) return showToast("Already checked in today!", "warn");
    setBranchDone(true);
    claimFirst("branch", { badge: "First Branch Check-In", sub: "First to visit a branch today!", mascotText: "Branch Quest complete!" });
    showToast("Branch Quest completed!");
  }

  // ---------- booting screen ----------
  if (booting) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-[#0c0c0d]">
        <style>{styles}</style>
        <div className="flex flex-col items-center gap-3"><Mascot size={80} /><div className="text-[#FFD400] font-semibold text-sm flex items-center gap-2"><Spin /> Loading your money game…</div></div>
      </div>
    );
  }

  const level = user?.level ?? 1;
  const lvlPctRaw = user ? Math.min(100, ((user.xp - [0,100,250,450,700,1000,1400,1900,2500][level - 1]) / (([0,100,250,450,700,1000,1400,1900,2500][level] ?? (([0,100,250,450,700,1000,1400,1900,2500][level-1]??0)+600)) - ([0,100,250,450,700,1000,1400,1900,2500][level - 1] ?? 0))) * 100) : 0;

  return (
    <div className="min-h-screen w-full flex justify-center bg-[#0a0a0b]">
      <style>{styles}</style>
      <div className="relative w-full max-w-md bg-[#0c0c0d] overflow-hidden flex flex-col sm:my-6 sm:rounded-3xl sm:shadow-2xl" style={{ minHeight: "100vh" }}>

        {view === "landing" && <Landing onStart={() => setView("onboarding")} />}

        {view === "onboarding" && (
          <Onboarding
            step={user?.onboarding_step ?? 1}
            firstName={firstName}
            busy={pending}
            onSubmitProfile={submitProfile}
            onVerify={verify}
            onEnter={() => { setView("app"); setTab("home"); }}
          />
        )}

        {view === "app" && user && (
          <>
            <StatBar user={user} level={level} lvlPct={lvlPctRaw} />
            <div className="flex-1 overflow-y-auto px-4 pb-24 pt-3">
              {tab === "home" && <HomeScreen data={data} firstName={firstName} campus={campusName} level={level} go={setTab} onMission={onMissionGo} pending={pending} />}
              {tab === "play" && <PlayScreen data={data} quizDone={quizDone} wordDone={wordDone} branchDone={branchDone} pending={pending} onMission={onMissionGo} openQuiz={() => { setQuizIdx(0); setQuizSel(null); setQuizExplain(""); setQuizScore(0); setPanel("quiz"); }} openWord={() => setPanel("word")} onBranch={branchCheckIn} />}
              {tab === "streak" && <StreakScreen user={user} onSave={saveStreak} busy={pending === "streak"} />}
              {tab === "squad" && <SquadScreen squad={data.squad} members={data.members} onInvite={inviteFriend} onComplete={completeSquad} pending={pending} />}
              {tab === "leagues" && <LeagueScreen leaderboard={data.leaderboard} campus={campusName} firsts={firsts} onContribute={contributeCampus} busy={pending === "campus"} />}
              {tab === "rewards" && <RewardsScreen rewards={data.rewards} sparks={user.sparks} onRedeem={redeem} pending={pending} />}
              {tab === "coach" && <CoachScreen chat={chat} firstName={firstName} onAsk={askCoach} busy={pending === "coach"} />}
            </div>
            <BottomNav tab={tab} setTab={setTab} />
          </>
        )}

        {panel === "quiz" && <Modal onClose={() => setPanel(null)} title="Daily Money Quiz"><QuizBody idx={quizIdx} sel={quizSel} explain={quizExplain} onAnswer={answerQuiz} onNext={nextQuiz} score={quizScore} /></Modal>}
        {panel === "word" && <Modal onClose={() => setPanel(null)} title="Money Word of the Day"><WordBody guesses={wordGuesses} input={wordInput} setInput={setWordInput} onSubmit={submitWord} status={wordStatus} feedback={feedback} done={wordDone} /></Modal>}

        {moneyTip && (
          <div className="absolute inset-0 z-50 flex items-center justify-center px-8" style={{ background: "rgba(0,0,0,.45)" }} onClick={() => setMoneyTip(null)}>
            <div className="rounded-3xl p-6 w-full max-w-xs text-center an-pop border" style={{ background: "#0c0c0d", borderColor: "rgba(255,212,0,0.35)", boxShadow: "0 18px 50px rgba(255,212,0,0.15)" }} onClick={(e) => e.stopPropagation()}>
              <div className="flex justify-center mb-3"><div className="w-14 h-14 rounded-2xl flex items-center justify-center" style={{ background: "#FFD400", color: "#0a0a0a" }}><Lightbulb size={26} /></div></div>
              <div className="text-[11px] font-bold tracking-widest uppercase mb-1.5" style={{ color: "#FFD400" }}>Money Tip</div>
              <div className="text-[15px] font-semibold text-white leading-relaxed">{moneyTip}</div>
              <button onClick={() => { setMoneyTip(null); completeMission("read_tip"); }} className="mt-5 w-full font-extrabold py-3 rounded-2xl active:scale-95 transition" style={{ background: "#FFD400", color: "#0a0a0a" }}>Got it · +10 XP · +2 ✦</button>
            </div>
          </div>
        )}

        {popup && (
          <div className="absolute inset-0 z-50 flex items-center justify-center px-8" style={{ background: "rgba(0,0,0,.35)" }} onClick={() => setPopup(null)}>
            <div className="bg-white rounded-3xl p-6 w-full max-w-xs text-center an-pop" onClick={(e) => e.stopPropagation()}>
              <div className="flex justify-center mb-2"><div className="an-cele"><Mascot size={88} mood="celebrate" bob={false} /></div></div>
              {popup.badge && <div className="inline-flex items-center gap-1.5 bg-yellow-100 text-yellow-800 font-bold text-sm px-3 py-1 rounded-full mb-2"><Award size={15} /> {popup.badge}</div>}
              <div className="text-lg font-extrabold text-gray-900">{popup.title}</div>
              {popup.sub && <div className="text-sm text-gray-500 mt-0.5">{popup.sub}</div>}
              {popup.mascotText && <div className="text-sm rounded-2xl px-3 py-2 mt-3" style={{ background: "#FFF7D6", color: "#0a0a0a" }}>"{popup.mascotText}"</div>}
              <button onClick={() => setPopup(null)} className="mt-4 w-full font-bold py-3 rounded-2xl active:scale-95 transition" style={{ background: "#FFD400", color: "#0a0a0a" }}>Nice!</button>
            </div>
          </div>
        )}

        {toast && (
          <div className="absolute left-1/2 z-40 an-slide" style={{ bottom: view === "app" ? 84 : 28, transform: "translateX(-50%)" }}>
            <div className="px-4 py-2.5 rounded-2xl text-white text-sm font-semibold shadow-lg text-center" style={{ background: toast.tone === "warn" ? "#f59e0b" : "#0a0a0a", maxWidth: 320 }}>{toast.msg}</div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------------- LANDING ---------------- */




function Landing({ onStart }: { onStart: () => void }) {
  const YELLOW = "#FFD400";
  const cards = [
    { icon: <Sparkles size={20} />, t: "Play", d: "Missions, Money Streaks & XP." },
    { icon: <Users size={20} />, t: "Invite", d: "Squad Quests with friends." },
    { icon: <Trophy size={20} />, t: "Belong", d: "Campus Leagues & pride." },
  ];
  const stats = [
    { icon: <Zap size={16} />, value: "XP", label: "Earn & level up" },
    { icon: <Flame size={16} />, value: "Streaks", label: "Money Streak saving" },
    { icon: <Trophy size={16} />, value: "Leagues", label: "Campus competition" },
    { icon: <Sparkles size={16} />, value: "Sparks", label: "Redeem rewards" },
  ];
  return (
    <div
      className="flex-1 overflow-y-auto px-5 pt-10 pb-8 text-white"
      style={{ background: "radial-gradient(125% 80% at 50% -5%, rgba(255,212,0,0.20) 0%, rgba(255,212,0,0) 46%), #0c0c0d" }}
    >
      {/* HERO */}
      <div className="an-pop flex flex-col items-center text-center">
        <span className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-[11px] font-semibold tracking-wide" style={{ background: "rgba(255,212,0,0.12)", color: YELLOW, border: "1px solid rgba(255,212,0,0.3)" }}>
          <span className="w-1.5 h-1.5 rounded-full" style={{ background: YELLOW }} /> RAIFFEISEN YOUTH · DEMO
        </span>
        <div className="relative flex justify-center mt-2">
          <div className="absolute top-3 w-44 h-44 rounded-full blur-3xl" style={{ background: "rgba(255,212,0,0.38)" }} />
          <Mascot size={158} />
        </div>
        <h1 className="text-4xl font-extrabold tracking-tight leading-tight mt-1">Gamify building <span style={{ color: YELLOW }}>wealth.</span></h1>
        <p className="mt-3 text-[15px] leading-relaxed text-white/65 max-w-xs">Raiffeisen Youth turns saving, missions, squads, and campus pride into a money game for students.</p>
        <button onClick={onStart} className="mt-6 w-full font-extrabold py-4 rounded-2xl flex items-center justify-center gap-2 active:scale-95 transition" style={{ backgroundColor: YELLOW, color: "#0a0a0a", boxShadow: "0 12px 34px rgba(255,212,0,0.34)" }}>
          Start Demo <ChevronRight size={18} />
        </button>
      </div>

      {/* PILLAR CARDS — dark glass with yellow accents */}
      <div className="mt-7 space-y-2.5">
        {cards.map((c, i) => (
          <div key={c.t} className="an-pop rounded-2xl p-3.5 flex items-center gap-3 border transition hover:-translate-y-0.5" style={{ background: "#161618", borderColor: "rgba(255,212,0,0.22)", animationDelay: `${i * 80}ms` }}>
            <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0" style={{ background: YELLOW, color: "#0a0a0a" }}>{c.icon}</div>
            <div><div className="font-bold text-white leading-tight">{c.t}</div><div className="text-[13px] text-white/55">{c.d}</div></div>
          </div>
        ))}
      </div>

      {/* STATS / IMPACT STRIP — white card for contrast */}
      <div className="mt-4 rounded-2xl bg-white p-4 shadow-xl">
        <div className="text-[11px] font-bold tracking-widest text-gray-400 uppercase mb-3">What you'll earn</div>
        <div className="grid grid-cols-2 gap-3">
          {stats.map((s) => (
            <div key={s.label} className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0" style={{ background: "#FFF4CC", color: "#0a0a0a" }}>{s.icon}</div>
              <div className="min-w-0"><div className="text-sm font-extrabold text-gray-900 leading-none">{s.value}</div><div className="text-[11px] text-gray-500 truncate">{s.label}</div></div>
            </div>
          ))}
        </div>
      </div>

      <p className="text-center text-white/40 text-xs mt-5">Prototype · mock data · no real banking</p>
    </div>
  );
}
/* ---------------- ONBOARDING ---------------- */
function Onboarding({ step, firstName, busy, onSubmitProfile, onVerify, onEnter }: any) {
  const stepNum = step >= 3 ? 2 : step;           // 1=form, 2=verify, >=3 done
  const pct = step >= 3 ? 100 : step === 2 ? 50 : 0;
  return (
    <div className="flex-1 flex flex-col bg-[#0c0c0d] text-white">
     <div className="px-5 pt-10 pb-3">
        <MascotBubble size={50} text="Let's build your money profile first. This helps us personalize your missions." />
       <h2 className="text-xl font-extrabold text-white mt-4">Your onboarding quest</h2>
<div className="mt-3 h-3 rounded-full bg-white/10 overflow-hidden border border-yellow-300/20">
  <div className="h-full rounded-full bg-[#FFD400] transition-all" style={{ width: `${pct}%` }} />
</div>
        <div className="text-xs text-white/50 mt-1.5 font-medium">Step {Math.min(stepNum, 2)} of 2</div>
      </div>
      <div className="flex-1 overflow-y-auto px-5 py-4">
        {step < 2 && <ProfileForm busy={busy === "profile"} onSubmit={onSubmitProfile} />}
        {step === 2 && <KycPanel busy={busy === "verify"} onVerify={onVerify} />}
        {step >= 3 && (<div className="an-slide"><MascotBubble size={52} mood="celebrate" text="Vault unlocked — welcome to Raiffeisen Youth! 🎉" /><button onClick={onEnter} className="mt-4 w-full bg-[#FFD400] text-black font-extrabold py-4 rounded-2xl shadow-lg active:scale-95 transition">Enter your app</button></div>)}
      </div>
    </div>
  );
}
function Field({ label, error, children }: any) { return (<div><label className="block text-xs font-semibold text-gray-600 mb-1">{label}</label>{children}{error && <div className="text-rose-500 text-xs mt-1">{error}</div>}</div>); }
const inputCls = (err?: string) =>
  `w-full border-2 rounded-xl px-3 py-2.5 text-sm outline-none transition text-gray-900 placeholder:text-gray-400 focus:border-[#FFD400] ${
    err ? "border-rose-300 bg-rose-50" : "border-gray-200 bg-white"
  }`;
  
function ProfileForm({ onSubmit, busy }: any) {
  const [f, setF] = useState({ fullName: "", dob: "", university: "", city: "", address: "", email: "", phone: "", mockId: "" });
  const [errors, setErrors] = useState<any>({});
  const set = (k: string) => (e: any) => setF((p) => ({ ...p, [k]: e.target.value }));
  // Age gate (18–25). Computed live so the warning shows as soon as a date is picked.
  const ELIGIBLE_MSG = "Unfortunately, you are not eligible for Raiffeisen Youth. This experience is designed for users aged 18–25.";
  function ageFromDob(d: string) {
    const b = new Date(d);
    if (isNaN(b.getTime())) return NaN;
    const now = new Date();
    let a = now.getFullYear() - b.getFullYear();
    const m = now.getMonth() - b.getMonth();
    if (m < 0 || (m === 0 && now.getDate() < b.getDate())) a--;
    return a;
  }
  const age = f.dob ? ageFromDob(f.dob) : NaN;
  const ageInvalid = !Number.isNaN(age) && (age < 18 || age > 25);
  function validate() {
    const e: any = {};
    if (!f.fullName.trim()) e.fullName = "Please enter your full name";
    if (!f.dob) e.dob = "Date of birth is required";
    else if (ageInvalid) e.dob = ELIGIBLE_MSG;
    if (!f.university) e.university = "Please select your university";
    if (!f.city.trim()) e.city = "City is required";
    if (!f.address.trim()) e.address = "Address is required";
    if (!f.email.trim()) e.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) e.email = "Enter a valid email address";
    if (!f.phone.trim()) e.phone = "Phone number is required";
    if (!f.mockId.trim()) e.mockId = "Student or National ID is required";
    return e;
  }
  function submit() { const e = validate(); setErrors(e); if (Object.keys(e).length === 0) onSubmit(f); }
  return (
    
    <div className="bg-white rounded-3xl border border-yellow-300/40 shadow-xl p-4 an-pop">
      <div className="flex items-center gap-2 mb-3"> <div className="w-8 h-8 rounded-lg bg-[#FFD400] text-black flex items-center justify-center">  <User size={16} /></div><div className="font-bold text-gray-900">Tell us about you</div></div>
      <div className="space-y-3">
        <Field label="Full Name" error={errors.fullName}><input value={f.fullName} onChange={set("fullName")} placeholder="e.g. Hemo Krasniqi" className={inputCls(errors.fullName)} /></Field>
        <div className="grid grid-cols-2 gap-3"><Field label="Date of Birth" error={errors.dob || (ageInvalid ? ELIGIBLE_MSG : undefined)}><input type="date" value={f.dob} onChange={set("dob")} className={inputCls(errors.dob)} /></Field><Field label="City" error={errors.city}><input value={f.city} onChange={set("city")} placeholder="Tirana" className={inputCls(errors.city)} /></Field></div>
        <Field label="University" error={errors.university}><select value={f.university} onChange={set("university")} className={inputCls(errors.university)}><option value="">Select your university…</option>{UNIVERSITIES.map((u) => <option key={u} value={u}>{u}</option>)}</select></Field>
        <Field label="Address" error={errors.address}><input value={f.address} onChange={set("address")} placeholder="Street, building, no." className={inputCls(errors.address)} /></Field>
        <Field label="Email" error={errors.email}><input type="email" value={f.email} onChange={set("email")} placeholder="you@example.com" className={inputCls(errors.email)} /></Field>
        <Field label="Phone Number" error={errors.phone}><input type="tel" value={f.phone} onChange={set("phone")} placeholder="+355 6X XXX XXXX" className={inputCls(errors.phone)} /></Field>
        <Field label="Student ID / National ID" error={errors.mockId}><input value={f.mockId} onChange={set("mockId")} placeholder="Mock ID number" className={inputCls(errors.mockId)} /></Field>
      </div>
      <button onClick={submit} disabled={busy || ageInvalid}  className="mt-4 w-full bg-[#FFD400] text-black font-extrabold py-3 rounded-2xl active:scale-95 transition disabled:opacity-60 flex items-center justify-center gap-2 shadow-lg">{busy ? <><Spin /> Saving…</> : "Continue · +50 XP · +5 ✦"}</button>
      <p className="text-[11px] text-gray-400 text-center mt-2">Demo only — sent to the backend, never stored as real KYC.</p>
    </div>
  );
}
function KycPanel({ onVerify, busy }: any) {
  const [idUploaded, setIdUploaded] = useState(false);
  const [selfie, setSelfie] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [err, setErr] = useState("");
  const ready = idUploaded && selfie && confirmed;
  function verify() { if (!ready) { setErr("Upload your ID, take a selfie, and tick the demo confirmation."); return; } onVerify(); }
  return (
   
   <div className="bg-white rounded-3xl border border-yellow-300/40 shadow-xl p-4 an-pop">
      <div className="flex items-center gap-2 mb-1">     <div className="w-8 h-8 rounded-lg bg-[#FFD400] text-black flex items-center justify-center"><ShieldCheck size={16} /></div><div className="font-bold text-gray-900">Unlock Your Vault</div></div>
      <p className="text-xs text-gray-500 mb-3">Mock KYC — no real documents are uploaded.</p>
      <button onClick={() => setIdUploaded(true)} className={`w-full flex items-center gap-3 rounded-xl p-3 border-2 mb-2 transition ${idUploaded ? "border-green-300 bg-green-50" : "border-dashed border-yellow-300 bg-white active:scale-95"}`}><div className={`w-9 h-9 rounded-lg flex items-center justify-center text-white ${idUploaded ? "bg-green-500" : "bg-gray-900"}`}>{idUploaded ? <Check size={16} /> : <Upload size={16} />}</div><div className="text-left flex-1"><div className="text-sm font-semibold text-gray-900">Upload ID</div><div className="text-[11px] text-gray-400">{idUploaded ? "Uploaded ✓" : "Tap to simulate upload"}</div></div></button>
      <button onClick={() => setSelfie(true)} className={`w-full flex items-center gap-3 rounded-xl p-3 border-2 mb-3 transition ${selfie ? "border-green-300 bg-green-50" : "border-dashed border-yellow-300 bg-white active:scale-95"}`}><div className={`w-9 h-9 rounded-lg flex items-center justify-center text-white ${selfie ? "bg-green-500" : "bg-gray-900"}`}>{selfie ? <Check size={16} /> : <Camera size={16} />}</div><div className="text-left flex-1"><div className="text-sm font-semibold text-gray-900">Selfie Verification</div><div className="text-[11px] text-gray-400">{selfie ? "Verified ✓" : "Tap to simulate selfie check"}</div></div></button>
      <label className="flex items-center gap-2 text-sm text-gray-700 mb-3 cursor-pointer"><input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} className="w-4 h-4 accent-[#FFD400]" /> I confirm this is a demo verification</label>
      {err && <div className="text-rose-500 text-xs mb-2">{err}</div>}
      <button onClick={verify} disabled={busy} className={`w-full font-bold py-3 rounded-2xl transition flex items-center justify-center gap-2 ${ready ? "bg-[#FFD400] text-black active:scale-95 shadow-lg" : "bg-gray-100 text-gray-400"} disabled:opacity-60`}>{busy ? <><Spin /> Verifying…</> : "Verify Me · +150 XP · +10 ✦"}</button>
    </div>
  );
}

/* ---------------- STAT BAR ---------------- */
function StatBar({ user, level, lvlPct }: any) {
  const chip = (icon: any, val: any, label: string, color: string) => (<div className="flex flex-col items-center flex-1"><div className="flex items-center gap-1 font-bold text-sm" style={{ color }}>{icon}{val}</div><div className="text-[10px] text-gray-400 font-medium">{label}</div></div>);
  return (
    <div className="bg-white border-b border-gray-100 px-4 pt-4 pb-2 sticky top-0 z-30">
      <div className="flex items-center justify-between mb-2"><div><div className="text-[11px] text-gray-400 font-medium">Available balance</div><div className="text-xl font-extrabold text-gray-900">€{Number(user.balance).toFixed(2)}</div></div><div className="text-right"><div className="text-[11px] text-gray-400 font-medium">Saved</div><div className="text-base font-bold text-green-600">€{Number(user.savings).toFixed(2)}</div></div></div>
      <div className="flex gap-1 mt-1">{chip(<Zap size={13} />, user.xp, "XP", "#0a0a0a")}{chip(<Star size={13} />, `Lv ${level}`, "Level", "#0a0a0a")}{chip(<Sparkles size={13} />, user.sparks, "Sparks", "#B45309")}{chip(<Flame size={13} />, user.streak_days, "Streak", "#f97316")}</div>
      <div className="mt-2 h-1.5 rounded-full bg-gray-100 overflow-hidden"><div className="h-full transition-all" style={{ width: `${lvlPct}%`, background: "#FFD400" }} /></div>
    </div>
  );
}

/* ---------------- HOME ---------------- */
function HomeScreen({ data, firstName, campus, level, go, onMission, pending }: any) {
  const tiles = [
    { k: "streak", icon: <Flame size={20} />, t: "Money Streak", s: `${data.user.streak_days} days` },
    { k: "squad", icon: <Users size={20} />, t: "Your Squad", s: data.squad?.name || "Campus Savers" },
    { k: "leagues", icon: <Trophy size={20} />, t: "Campus League", s: campus },
  ];
  // ---- Youth Customer Tier (UI only; derived from level, no backend) ----
  const TIERS = [
    { name: "New Starter", note: "every saved euro starts building your customer standing." },
    { name: "Active Saver", note: "your saving habit is taking shape." },
    { name: "Rising Value Customer", note: "your consistent saving behavior shows strong engagement." },
    { name: "Preferred Youth Customer", note: "you're among our most engaged young savers." },
    { name: "Future Premium Customer", note: "you're on track for premium youth banking benefits." },
  ];
  const tierIdx = Math.max(0, Math.min(5, level) - 1);   // L1->0 … L5+->4
  const tier = TIERS[tierIdx];
  const isMaxTier = level >= 5;
  const nextTier = isMaxTier ? null : TIERS[tierIdx + 1];
  // progress toward the next tier = XP progress through the current level
  const FLOORS = [0, 100, 250, 450, 700, 1000, 1400, 1900, 2500];
  const floor = FLOORS[level - 1] ?? 0;
  const ceil = FLOORS[level] ?? floor + 600;
  const tierPct = isMaxTier ? 100 : Math.max(0, Math.min(100, ((data.user.xp - floor) / (ceil - floor)) * 100));
  return (
    <div className="space-y-4">
      <MascotBubble text={`Welcome back, ${firstName || "friend"}! Level ${level} and climbing — every action feeds ${campus}.`} />

      {/* ---- Youth Banking Tier card ---- */}
      <div className="rounded-2xl p-4 border" style={{ background: "#161618", borderColor: "rgba(255,212,0,0.25)" }}>
        <div className="flex items-center justify-between mb-3">
          <div className="text-[11px] font-bold tracking-widest uppercase" style={{ color: "#FFD400" }}>Your Youth Banking Tier</div>
          <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-full" style={{ background: "#FFD400", color: "#0a0a0a" }}>Level {level}</span>
        </div>
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: "#FFD400", color: "#0a0a0a" }}><Award size={18} /></div>
          <div className="min-w-0">
            <div className="font-extrabold text-white leading-tight">{tier.name}</div>
            <div className="text-[12px] text-white/60 leading-snug">{`You are now a ${tier.name} — ${tier.note}`}</div>
          </div>
        </div>
        <div className="mt-3">
          <div className="flex items-center justify-between text-[11px] mb-1">
            <span className="text-white/55">{isMaxTier ? "Top tier reached" : `Next: ${nextTier!.name}`}</span>
            <span className="text-white/55">{Math.round(tierPct)}%</span>
          </div>
          <div className="h-2 rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.1)" }}>
            <div className="h-full transition-all" style={{ width: `${tierPct}%`, background: "#FFD400" }} />
          </div>
        </div>
        <div className="text-[12px] text-white/55 mt-2.5">{isMaxTier ? "You've reached our top youth tier — premium benefits ahead." : "Keep your Money Streak alive to unlock better youth banking benefits."}</div>
        <div className="text-[10px] text-white/35 mt-2 leading-snug">Banks value customers who build consistent saving habits, not just app activity.</div>
      </div>
      <div className="grid grid-cols-3 gap-2">{tiles.map((t) => (<button key={t.k} onClick={() => go(t.k)} className="rounded-2xl p-3 text-left active:scale-95 transition border" style={{ background: "#161618", borderColor: "rgba(255,212,0,0.22)" }}><div className="rounded-lg w-8 h-8 flex items-center justify-center mb-2" style={{ background: "#FFD400", color: "#0a0a0a" }}>{t.icon}</div><div className="font-bold text-sm leading-tight text-white">{t.t}</div><div className="text-[11px] text-white/60 truncate">{t.s}</div></button>))}</div>
      <div><div className="flex items-center justify-between mb-2"><h3 className="font-bold text-white">Today's missions</h3><span className="text-xs text-white/50">{data.missions.filter((m: any) => m.done).length}/{data.missions.length}</span></div><MissionList missions={data.missions} onComplete={onMission} pending={pending} /></div>
      <button onClick={() => go("play")} className="w-full font-semibold py-3 rounded-2xl text-sm active:scale-95 transition border" style={{ background: "#161618", color: "#FFD400", borderColor: "rgba(255,212,0,0.25)" }}>Open Play hub → quiz, word game & branch quest</button>
    </div>
  );
}

/* ---------------- PLAY HUB ---------------- */
function PlayScreen({ data, quizDone, wordDone, branchDone, pending, onMission, openQuiz, openWord, onBranch }: any) {
  return (
    <div className="space-y-4">
      <ScreenTitle icon={<Sparkles size={18} />} title="Play" sub="Earn XP & Sparks through real money habits." />
      <MissionList missions={data.missions} onComplete={onMission} pending={pending} />
      <div className="grid grid-cols-1 gap-2">
        <HubCard icon={<HelpCircle size={20} />} title="Daily Money Quiz" sub={quizDone ? "Completed today ✓" : "3 questions · +XP & Sparks"} done={quizDone} onClick={openQuiz} />
        <HubCard icon={<Type size={20} />} title="Money Word of the Day" sub={wordDone ? "Solved today ✓" : "Guess the 4-letter word"} done={wordDone} onClick={openWord} />
        <HubCard icon={<MapPin size={20} />} title="Branch Check-In Quest" sub={branchDone ? "Checked in today ✓" : "Tap when near a branch (simulated)"} done={branchDone} onClick={onBranch} />
      </div>
      <div className="rounded-2xl p-4 text-sm border text-white/70" style={{ background: "#161618", borderColor: "rgba(255,212,0,0.18)" }}><b className="text-white">Why these matter:</b> quiz builds money literacy, the word game builds a daily habit, and branch check-ins drive foot traffic — all rewarded with XP that feeds your campus.</div>
    </div>
  );
}
function HubCard({ icon, title, sub, done, onClick, color }: any) {
  return (<button onClick={onClick} disabled={done} className={`w-full flex items-center gap-3 rounded-2xl p-3 text-left transition ${done ? "bg-green-50 border border-green-200" : "bg-white border border-gray-100 shadow-sm active:scale-95"}`}><div className={`w-10 h-10 rounded-xl flex items-center justify-center ${done ? "bg-green-500 text-white" : ""}`} style={done ? {} : { background: "#FFD400", color: "#0a0a0a" }}>{done ? <Check size={18} /> : icon}</div><div className="flex-1"><div className="font-semibold text-sm text-gray-900">{title}</div><div className="text-[11px] text-gray-400">{sub}</div></div>{!done && <ChevronRight size={18} className="text-gray-300" />}</button>);
}
function MissionList({ missions, onComplete, pending }: any) {
  return (
    <div className="space-y-2">{missions.map((m: any) => { const busy = pending === `mission:${m.key}`; return (
      <div key={m.id} className={`flex items-center gap-3 rounded-2xl p-3 border ${m.done ? "bg-green-50 border-green-200" : "bg-white border-gray-100 shadow-sm"}`}>
        <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${m.done ? "bg-green-500 text-white" : ""}`} style={m.done ? {} : { background: "#FFD400", color: "#0a0a0a" }}>{m.done ? <Check size={16} /> : <Zap size={16} />}</div>
        <div className="flex-1"><div className={`font-semibold text-sm ${m.done ? "text-green-700 line-through" : "text-gray-900"}`}>{m.title}</div><div className="text-[11px] text-gray-400">+{m.xp} XP{m.sparks ? ` · +${m.sparks} ✦` : ""}</div></div>
        <button disabled={m.done || busy} onClick={() => onComplete(m.key)} className={`text-sm font-semibold px-3 py-1.5 rounded-xl transition flex items-center gap-1 ${m.done ? "text-green-600" : "bg-[#FFD400] text-black active:scale-95"} disabled:opacity-70`}>{m.done ? "Done" : busy ? <Spin /> : "Go"}</button>
      </div>); })}
    </div>
  );
}

/* ---------------- QUIZ ---------------- */
function QuizBody({ idx, sel, explain, onAnswer, onNext, score }: any) {
  const q = QUIZ[idx]; const answered = sel !== null;
  return (
    <div>
      <div className="text-xs text-gray-600 font-medium mb-1">Question {idx + 1} of {QUIZ.length} · Score {score}</div>
      <div className="font-bold text-gray-900 text-base mb-3">{q.q}</div>
      <div className="space-y-2">{q.a.map((opt, i) => { const correct = i === q.correct; const cls = !answered ? "border-gray-200 bg-white active:scale-95" : correct ? "border-green-300 bg-green-50" : i === sel ? "border-rose-300 bg-rose-50" : "border-gray-100 bg-white opacity-60"; return (<button key={i} disabled={answered} onClick={() => onAnswer(i)} className={`w-full text-left text-sm font-medium text-gray-900 px-4 py-3 rounded-2xl border-2 transition ${cls}`}>{opt}{answered && correct && " ✓"}</button>); })}</div>
      {answered && (<div className="mt-3 an-slide"><div className={`text-sm rounded-2xl px-4 py-3 ${sel === q.correct ? "bg-green-50 text-green-800" : "bg-amber-50 text-amber-800"}`}>{sel === q.correct ? "Correct! +15 XP · +3 ✦  " : "Not quite — "}{explain}</div><button onClick={onNext} className="mt-3 w-full bg-[#FFD400] text-black font-bold py-3 rounded-2xl active:scale-95 transition">{idx + 1 < QUIZ.length ? "Next question" : "Finish quiz"}</button></div>)}
    </div>
  );
}

/* ---------------- WORD GAME (local) ---------------- */
function WordBody({ guesses, input, setInput, onSubmit, status, feedback, done }: any) {
  const color: any = { correct: "#22c55e", present: "#f59e0b", absent: "#cbd5e1" };
  return (
    <div>
      <div className="text-sm text-gray-600 mb-3">Guess the 4-letter money word. Green = right spot, amber = wrong spot.</div>
      <div className="space-y-1.5 mb-3">{guesses.map((g: string, r: number) => { const fb = feedback(g); return (<div key={r} className="flex gap-1.5 justify-center">{g.split("").map((c: string, i: number) => (<div key={i} className="w-12 h-12 rounded-xl flex items-center justify-center font-extrabold text-lg" style={{ background: color[fb[i]], color: "#0a0a0a" }}>{c}</div>))}</div>); })}</div>
      {status === "playing" && !done && (<div className="flex gap-2"><input value={input} onChange={(e) => setInput(e.target.value.replace(/[^a-zA-Z]/g, "").slice(0, 4))} onKeyDown={(e) => e.key === "Enter" && onSubmit()} placeholder="TYPE" maxLength={4} className="flex-1 border-2 border-gray-200 rounded-2xl px-4 py-3 text-center font-bold tracking-widest uppercase text-gray-900 outline-none focus:border-[#FFD400]" /><button onClick={onSubmit} className="bg-[#FFD400] text-black font-bold px-5 rounded-2xl active:scale-95 transition">Guess</button></div>)}
      {status === "won" && <div className="text-center text-green-700 font-bold">Solved! 🎉</div>}
      {status === "lost" && <div className="text-center text-rose-600 font-semibold">Out of guesses — the word was <b>{WORD}</b>.</div>}
    </div>
  );
}

/* ---------------- STREAK ---------------- */
function StreakScreen({ user, onSave, busy }: any) {
  return (
    <div className="space-y-4">
      <ScreenTitle icon={<Flame size={18} />} title="Money Streak" sub="The habit engine. Save a little, every day." />
      <div className="rounded-3xl p-6 text-center border" style={{ background: "#161618", borderColor: "rgba(255,212,0,0.25)" }}><div className="text-6xl mb-1 inline-block an-bob">🔥</div><div className="text-4xl font-extrabold" style={{ color: "#FFD400" }}>{user.streak_days}</div><div className="text-white/70 font-medium">day streak</div></div>
      <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm"><div className="font-semibold text-gray-900">Today's action</div><div className="text-sm text-gray-500 mt-0.5">Save €0.50 to keep your streak alive.</div><button onClick={onSave} disabled={busy} className="mt-3 w-full bg-[#FFD400] text-black font-bold py-3.5 rounded-2xl active:scale-95 transition disabled:opacity-70 flex items-center justify-center gap-2">{busy ? <><Spin /> Saving…</> : "Save €0.50"}</button><div className="text-[11px] text-gray-400 text-center mt-2">+25 XP · +5 Sparks · €0.50 → savings</div></div>
      <div className="bg-orange-50 rounded-2xl p-4 text-sm text-orange-800 flex items-start gap-2"><TrendingUp size={18} className="mt-0.5 shrink-0" /><span>You've moved <b>€{Number(user.savings).toFixed(2)}</b> into savings through your streak. Real behavior, gamified.</span></div>
    </div>
  );
}

/* ---------------- SQUAD ---------------- */
function SquadScreen({ squad, members, onInvite, onComplete, pending }: any) {
  const goal = squad?.goal ?? 100; const progress = squad?.progress ?? 0;
  const pct = (progress / goal) * 100;
  const emptySlots = Math.max(0, 4 - (members?.length ?? 0));
  const inviting = pending === "invite"; const completing = pending === "squad";
  return (
    <div className="space-y-4">
      <ScreenTitle icon={<Users size={18} />} title={squad?.name || "Campus Savers"} sub="Save together. The empty seat is your growth loop." />
      <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm"><div className="flex justify-between text-sm font-semibold text-gray-900 mb-1"><span>Weekly goal: save €100 together</span><span className="text-[#0a0a0a]">€{progress} / €{goal}</span></div><div className="h-3 rounded-full bg-gray-100 overflow-hidden"><div className="h-full transition-all" style={{ width: `${pct}%`, background: "#FFD400" }} /></div></div>
      <div className="grid grid-cols-4 gap-2">
        {members?.map((m: any, i: number) => (<div key={m.id || i} className="flex flex-col items-center"><div className={`w-14 h-14 rounded-2xl text-white flex items-center justify-center font-bold text-lg ${m.is_user ? "ring-2 ring-yellow-300" : ""}`} style={m.is_user ? { background: "linear-gradient(135deg,#FACC15,#F97316)" } : { background: "#2a2a2e" }}>{(m.name || "?")[0]}</div><div className="text-[11px] text-white/70 mt-1 font-medium">{m.is_user ? `${m.name} (you)` : m.name}</div></div>))}
        {Array.from({ length: emptySlots }).map((_, i) => (<button key={`e${i}`} onClick={onInvite} disabled={inviting} className="flex flex-col items-center group disabled:opacity-60"><div className="w-14 h-14 rounded-2xl border-2 border-dashed flex items-center justify-center group-active:scale-95 transition" style={{ borderColor: "rgba(255,212,0,0.45)", color: "#FFD400" }}>{inviting ? <Spin /> : <Plus size={22} />}</div><div className="text-[11px] mt-1 font-medium" style={{ color: "#FFD400" }}>Invite</div></button>))}
      </div>
      <button onClick={onInvite} disabled={inviting || emptySlots === 0} className="w-full bg-[#FFD400] text-black font-bold py-3 rounded-2xl active:scale-95 transition disabled:opacity-60 flex items-center justify-center gap-2">{inviting ? <><Spin /> Inviting…</> : emptySlots === 0 ? "Squad full" : "Invite Friend"}</button>
      <button onClick={onComplete} disabled={squad?.quest_done || completing} className={`w-full font-bold py-3 rounded-2xl transition flex items-center justify-center gap-2 ${squad?.quest_done ? "bg-green-100 text-green-700" : "bg-[#FFD400] text-black active:scale-95"} disabled:opacity-70`}>{squad?.quest_done ? "Squad Quest Completed ✓" : completing ? <><Spin /> Completing…</> : "Complete Squad Quest"}</button>
    </div>
  );
}

/* ---------------- LEAGUE + FIRSTS ---------------- */
function LeagueScreen({ leaderboard, campus, firsts, onContribute, busy }: any) {
  const medals = ["🥇", "🥈", "🥉", "4", "5", "6"];
  return (
    <div className="space-y-4">
      <ScreenTitle icon={<Trophy size={18} />} title="Campus League" sub={`Your XP feeds ${campus}. Campuses compete weekly.`} />
      <div className="space-y-2">{leaderboard?.map((u: any, i: number) => { const isUser = u.name === campus; return (<div key={u.id} className={`flex items-center gap-3 rounded-2xl p-3 border transition-all ${isUser ? "border-[#FFD400] bg-[#FFFBEB] shadow-sm" : "border-gray-100 bg-white"}`}><div className="w-7 text-center text-lg">{medals[i]}</div><div className="flex-1"><div className={`font-semibold text-sm ${isUser ? "text-[#0a0a0a]" : "text-gray-900"}`}>{u.name} {isUser && <span className="text-[10px] bg-[#FFD400] text-black px-1.5 py-0.5 rounded-full ml-1">YOU</span>}</div><div className="text-[11px] text-gray-400">{u.xp.toLocaleString()} XP</div></div></div>); })}</div>
      <button onClick={onContribute} disabled={busy} className="w-full bg-[#FFD400] text-black font-bold py-3.5 rounded-2xl active:scale-95 transition disabled:opacity-70 flex items-center justify-center gap-2">{busy ? <><Spin /> Contributing…</> : `Contribute XP to ${campus}`}</button>
      <div><div className="flex items-center gap-1.5 font-bold text-white mb-2"><Award size={16} className="text-yellow-500" /> Today's Firsts</div><div className="space-y-2">{firsts.map((f: any) => (<div key={f.key} className={`flex items-center gap-3 rounded-2xl p-3 border ${f.holder === "You" ? "border-yellow-300 bg-yellow-50" : "border-gray-100 bg-white"}`}><div className={`w-8 h-8 rounded-lg flex items-center justify-center ${f.holder === "You" ? "bg-yellow-400 text-black" : "bg-[#FFF4CC] text-[#0a0a0a]"}`}><Award size={15} /></div><div className="flex-1 text-sm font-semibold text-gray-900">{f.label}</div><div className={`text-xs font-bold ${f.holder === "You" ? "text-yellow-700" : "text-[#0a0a0a]"}`}>{f.holder === "You" ? "You 🏆" : "Be first →"}</div></div>))}</div></div>
    </div>
  );
}

/* ---------------- REWARDS ---------------- */
function RewardsScreen({ rewards, sparks, onRedeem, pending }: any) {
  // Pin the premium reward to the top (UI-only; cost still comes from the API/Supabase).
  const PINNED = "internship";
  const sorted = [...(rewards || [])].sort((a, b) => (b.key === PINNED ? 1 : 0) - (a.key === PINNED ? 1 : 0));
  return (
    <div className="space-y-4">
      <ScreenTitle icon={<Gift size={18} />} title="Rewards Store" sub="Spend Sparks on perks that matter to students." />
      <div className="rounded-2xl p-4 flex items-center justify-between" style={{ background: "#FFD400", color: "#0a0a0a" }}><span className="font-medium">Your Sparks</span><span className="text-2xl font-extrabold flex items-center gap-1"><Sparkles size={18} />{sparks}</span></div>
      <div className="space-y-2">{sorted.map((r: any) => { const afford = sparks >= r.cost; const busy = pending === `reward:${r.key}`; const premium = r.key === PINNED; return (<div key={r.id} className="flex items-center gap-3 rounded-2xl p-3 shadow-sm" style={premium ? { background: "#0c0c0d", border: "1.5px solid #FFD400", boxShadow: "0 8px 24px rgba(255,212,0,0.18)" } : { background: "#ffffff", border: "1px solid #f3f4f6" }}><div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: premium ? "#FFD400" : "#FFF4CC", color: "#0a0a0a" }}>{premium ? <Star size={18} /> : <Gift size={18} />}</div><div className="flex-1 min-w-0">{premium && <div className="inline-flex items-center text-[9px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded mb-0.5" style={{ background: "#FFD400", color: "#0a0a0a" }}>Premium Reward</div>}<div className={`font-semibold text-sm ${premium ? "text-white" : "text-gray-900"}`}>{r.name}</div><div className={`text-[11px] flex items-center gap-1.5 ${premium ? "text-white/50" : "text-gray-400"}`}><span className="px-1.5 py-0.5 rounded" style={premium ? { background: "rgba(255,255,255,0.1)" } : { background: "#f3f4f6" }}>{r.tag}</span><span className="font-medium flex items-center gap-0.5" style={{ color: premium ? "#FFD400" : "#B45309" }}><Sparkles size={10} />{r.cost}</span></div></div><button onClick={() => onRedeem(r)} disabled={r.redeemed || busy} className={`text-sm font-semibold px-3 py-1.5 rounded-xl transition flex items-center gap-1 ${r.redeemed ? "bg-green-100 text-green-700" : afford ? "bg-[#FFD400] text-black active:scale-95" : "bg-gray-100 text-gray-400"} disabled:opacity-70`}>{r.redeemed ? "Redeemed ✓" : busy ? <Spin /> : "Redeem"}</button></div>); })}</div>
    </div>
  );
}

/* ---------------- COACH ---------------- */
function CoachScreen({ chat, firstName, onAsk, busy }: any) {
  return (
    <div className="space-y-4 flex flex-col" style={{ minHeight: "70vh" }}>
      <ScreenTitle icon={<MessageCircle size={18} />} title="AI Coach" sub="Your money companion (scripted in this demo)." />
      <div className="flex-1 space-y-3">
        <div className="flex gap-2 items-end"><Mascot size={40} /><div className="bg-[#161618] text-white/85 border border-[rgba(255,212,0,0.15)] rounded-2xl rounded-bl-sm px-4 py-2.5 text-sm max-w-[80%]">Nice work, {firstName || "friend"}. Tap <b>Ask Coach</b> for a tip based on what you're doing.</div></div>
        {chat.map((c: any, i: number) => (<div key={i} className="flex gap-2 items-end an-slide"><Mascot size={40} /><div className="bg-[#161618] text-white/85 border border-[rgba(255,212,0,0.15)] rounded-2xl rounded-bl-sm px-4 py-2.5 text-sm max-w-[80%]">{c.text}</div></div>))}
      </div>
      <button onClick={onAsk} disabled={busy} className="w-full bg-[#FFD400] text-black font-bold py-3.5 rounded-2xl active:scale-95 transition sticky bottom-0 disabled:opacity-70 flex items-center justify-center gap-2">{busy ? <><Spin /> Thinking…</> : "Ask Coach"}</button>
    </div>
  );
}

/* ---------------- SHARED ---------------- */
function ScreenTitle({ icon, title, sub }: any) { return (<div className="flex items-start gap-2 pt-1"><div className="w-9 h-9 rounded-xl flex items-center justify-center mt-0.5" style={{ background: "#FFD400", color: "#0a0a0a" }}>{icon}</div><div><h2 className="text-lg font-extrabold text-white leading-tight">{title}</h2><p className="text-xs text-white/55">{sub}</p></div></div>); }
function Modal({ title, onClose, children }: any) { return (<div className="absolute inset-0 z-40 flex flex-col bg-white an-slide"><div className="flex items-center gap-3 px-4 py-3 border-b border-gray-100"><button onClick={onClose} className="text-gray-400 active:scale-90 transition"><ArrowLeft size={20} /></button><div className="font-bold text-gray-900">{title}</div><div className="flex-1" /><button onClick={onClose} className="text-gray-300 active:scale-90 transition"><X size={20} /></button></div><div className="flex-1 overflow-y-auto p-5">{children}</div></div>); }
function BottomNav({ tab, setTab }: any) {
  const items = [
    { k: "home", icon: <Home size={18} />, l: "Home" }, { k: "play", icon: <Sparkles size={18} />, l: "Play" },
    { k: "streak", icon: <Flame size={18} />, l: "Streak" }, { k: "squad", icon: <Users size={18} />, l: "Squad" },
    { k: "leagues", icon: <Trophy size={18} />, l: "Leagues" }, { k: "rewards", icon: <Gift size={18} />, l: "Rewards" },
    { k: "coach", icon: <MessageCircle size={18} />, l: "Coach" },
  ];
  return (<div className="absolute bottom-0 left-0 right-0 border-t px-1 py-1.5 flex justify-between" style={{ background: "#0c0c0d", borderColor: "rgba(255,255,255,0.08)" }}>{items.map((it) => { const on = tab === it.k; return (<button key={it.k} onClick={() => setTab(it.k)} className="flex flex-col items-center flex-1 py-1 transition" style={{ color: on ? "#FFD400" : "#7a7a7e" }}><div className={on ? "scale-110 transition" : "transition"}>{it.icon}</div><div className="text-[9px] font-medium mt-0.5">{it.l}</div></button>); })}</div>);
}
