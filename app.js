import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult, signOut, onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  getFirestore, doc, getDoc, setDoc, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyB90SgjS82adjJK-lwWgnKSvYj0cXLBkQ",
  authDomain: "hanja-master-c25ea.firebaseapp.com",
  projectId: "hanja-master-c25ea",
  storageBucket: "hanja-master-c25ea.firebasestorage.app",
  messagingSenderId: "630573264167",
  appId: "1:630573264167:web:5b32f844ac1c34cc6f4d02",
  measurementId: "G-DN3182R345"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const provider = new GoogleAuthProvider();
provider.setCustomParameters({ prompt: "select_account" });

// Chrome on Android is more reliable with a full-page redirect than a popup.
const isAndroidChrome = /Android/i.test(navigator.userAgent) && /Chrome\//i.test(navigator.userAgent) && !/EdgA|SamsungBrowser|OPR\//i.test(navigator.userAgent);

// Complete a pending redirect sign-in after returning from Google.
getRedirectResult(auth).catch(error => {
  console.error("Google redirect sign-in failed:", error);
  const account = document.getElementById("account");
  if (account) account.textContent = "Google 로그인 오류: " + error.message;
});

const sample = [
  { h: "一", r: "일", m: "하나", w: "일요일" },
  { h: "二", r: "이", m: "둘", w: "이월" },
  { h: "三", r: "삼", m: "셋", w: "삼각형" },
  { h: "四", r: "사", m: "넷", w: "사계절" },
  { h: "五", r: "오", m: "다섯", w: "오각형" }
];

let user = null;
let progress = { learned: [], wrong: [], yesterday: [], streak: 0, date: todayKey() };
let quizIndex = 0;
let score = 0;
let questions = [];
let quizWrong = [];

const $ = id => document.getElementById(id);
function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
}
function yesterdayKey() {
  const d = new Date();
  d.setDate(d.getDate()-1);
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
}
function unique(items) { return [...new Set(items || [])]; }
function safeText(value) { return String(value ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c])); }

function renderCards() {
  $("cards").innerHTML = sample.map(x => {
    const done = progress.learned.includes(x.h);
    return `<article class="hanja ${done ? "done" : ""}">
      <b>${x.h}</b><strong>${x.r}</strong><span>${x.m} · ${x.w}</span>
      <button class="learn-btn ${done ? "completed" : ""}" data-hanja="${x.h}" ${done ? "disabled" : ""}>
        ${done ? "학습 완료" : "학습 완료 표시"}
      </button>
    </article>`;
  }).join("");
  document.querySelectorAll(".learn-btn:not(:disabled)").forEach(btn => {
    btn.addEventListener("click", () => markLearned(btn.dataset.hanja));
  });
}
function renderStats() {
  $("learnedCount").textContent = `${progress.learned.length}/5`;
  $("reviewCount").textContent = unique([...progress.yesterday, ...progress.wrong]).length;
  $("streak").textContent = progress.streak || 0;
}
function renderReview() {
  const review = unique([...progress.yesterday, ...progress.wrong]);
  if (!review.length) {
    $("reviewList").textContent = "현재 복습할 한자가 없습니다.";
    return;
  }
  $("reviewList").innerHTML = review.map(h => {
    const x = sample.find(v => v.h === h);
    return `<span class="review-chip">${h} ${x ? `${x.r} · ${x.m}` : ""}</span>`;
  }).join("");
}
function renderAll() {
  renderCards();
  renderStats();
  renderReview();
}

async function persistProgress() {
  if (!user) throw new Error("먼저 Google 로그인해 주세요.");
  const payload = {
    learned: progress.learned,
    wrong: progress.wrong,
    yesterday: progress.yesterday,
    streak: progress.streak || 0,
    date: todayKey(),
    grade: $("grade").value,
    updatedAt: serverTimestamp()
  };
  await setDoc(doc(db, "users", user.uid, "progress", "summary"), payload, { merge: true });
  $("syncStatus").textContent = "학습 기록을 클라우드에 저장했습니다.";
}
async function markLearned(hanja) {
  if (!user) { alert("먼저 Google 로그인해 주세요."); return; }
  progress.learned = unique([...progress.learned, hanja]);
  renderAll();
  try { await persistProgress(); }
  catch (e) { $("syncStatus").textContent = "저장 실패: " + e.message; }
}
async function loadProgress() {
  try {
    const ref = doc(db, "users", user.uid, "progress", "summary");
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const d = snap.data();
      const today = todayKey();
      if (d.date && d.date !== today) {
        progress.yesterday = d.date === yesterdayKey() ? (d.learned || []) : [];
        const wasYesterday = d.date === yesterdayKey();
        progress.streak = wasYesterday ? (Number(d.streak || 0) + 1) : 0;
        progress.learned = [];
        progress.wrong = d.wrong || [];
        progress.date = today;
        await persistProgress();
      } else {
        progress = {
          learned: d.learned || [],
          wrong: d.wrong || [],
          yesterday: d.yesterday || [],
          streak: Number(d.streak || 0),
          date: today
        };
      }
      $("grade").value = d.grade || "8급";
    } else {
      progress = { learned: [], wrong: [], yesterday: [], streak: 0, date: todayKey() };
    }
    renderAll();
    $("syncStatus").textContent = "클라우드 기록을 불러왔습니다.";
  } catch (e) {
    $("syncStatus").textContent = "기록 불러오기 실패: " + e.message;
  }
}

$("loginBtn").onclick = async () => {
  try {
    if (isAndroidChrome) {
      await signInWithRedirect(auth, provider);
    } else {
      await signInWithPopup(auth, provider);
    }
  } catch (e) {
    console.error("Google sign-in failed:", e);
    alert("로그인 실패: " + e.message);
  }
};
$("logoutBtn").onclick = () => signOut(auth);
onAuthStateChanged(auth, async u => {
  user = u;
  $("loginBtn").hidden = !!u;
  $("logoutBtn").hidden = !u;
  $("account").textContent = u ? `${u.displayName || "가족 사용자"} 로그인 · ${u.email}` : "로그인하면 학습 기록이 기기에 관계없이 저장됩니다.";
  $("myUid").textContent = u ? u.uid : "로그인 후 표시";
  $("copyUid").disabled = !u;
  $("syncStatus").textContent = u ? "클라우드 연결됨. 기록을 불러오는 중입니다." : "로그인 후 클라우드 저장 상태가 표시됩니다.";
  if (u) {
    await loadProgress();
    await loadFamilySettings();
  } else {
    progress = { learned: [], wrong: [], yesterday: [], streak: 0, date: todayKey() };
    renderAll();
  }
});
$("copyUid").onclick = async () => {
  if (!user) return;
  try {
    await navigator.clipboard.writeText(user.uid);
    $("familyStatus").textContent = "내 UID를 복사했습니다. 가족에게 전달하세요.";
  } catch {
    $("familyStatus").textContent = "UID 복사 권한이 없습니다. 화면의 UID를 길게 눌러 복사하세요.";
  }
};

async function loadFamilySettings() {
  try {
    const snap = await getDoc(doc(db, "users", user.uid, "settings", "family"));
    if (snap.exists() && snap.data().parentUid) {
      $("parentUid").value = snap.data().parentUid;
      $("familyStatus").textContent = "이 계정에 부모 UID가 등록되어 있습니다.";
    } else {
      $("familyStatus").textContent = "부모 UID를 등록하면 부모 계정에서 이 계정의 학습 기록을 볼 수 있습니다.";
    }
  } catch (e) {
    $("familyStatus").textContent = "가족 설정 확인 실패: " + e.message;
  }
}
$("saveParent").onclick = async () => {
  if (!user) { alert("먼저 Google 로그인해 주세요."); return; }
  const parentUid = $("parentUid").value.trim();
  if (!parentUid || parentUid === user.uid) {
    alert("본인 UID가 아닌 부모 계정 UID를 입력해 주세요.");
    return;
  }
  try {
    await setDoc(doc(db, "users", user.uid, "settings", "family"), {
      parentUid, linkedAt: serverTimestamp()
    }, { merge: true });
    $("familyStatus").textContent = "부모 계정 연결을 저장했습니다. 이제 부모 계정에서 자녀 UID를 조회할 수 있습니다.";
  } catch (e) {
    $("familyStatus").textContent = "연결 저장 실패: " + e.message;
  }
};
$("viewChild").onclick = async () => {
  if (!user) { alert("먼저 Google 로그인해 주세요."); return; }
  const childUid = $("childUid").value.trim();
  if (!childUid || childUid === user.uid) {
    alert("본인 UID가 아닌 자녀 계정 UID를 입력해 주세요.");
    return;
  }
  $("childProgress").hidden = false;
  $("childProgress").textContent = "자녀 기록을 확인하는 중입니다...";
  try {
    const snap = await getDoc(doc(db, "users", childUid, "progress", "summary"));
    if (!snap.exists()) {
      $("childProgress").textContent = "자녀 기록이 아직 없습니다. 자녀 계정에서 한자를 학습하고 기록을 저장했는지 확인하세요.";
      return;
    }
    const d = snap.data();
    $("childProgress").innerHTML = `
      <h3>자녀 학습 현황</h3>
      <p>학습 급수: <b>${safeText(d.grade || "미설정")}</b></p>
      <p>오늘 학습: <b>${(d.learned || []).length}/5자</b></p>
      <p>복습 대상: <b>${unique([...(d.yesterday || []), ...(d.wrong || [])]).length}자</b></p>
      <p>연속 학습일: <b>${Number(d.streak || 0)}일</b></p>
      <p class="muted">최근 저장일: ${safeText(d.date || "기록 없음")}</p>`;
  } catch (e) {
    $("childProgress").textContent = "조회 실패: " + e.message + " / 자녀 계정에서 부모 UID를 먼저 등록했는지 확인하세요.";
  }
};

$("grade").onchange = async () => {
  if (!user) return;
  try { await persistProgress(); }
  catch (e) { $("syncStatus").textContent = "급수 저장 실패: " + e.message; }
};
$("saveProgress").onclick = async () => {
  if (!user) { alert("먼저 Google 로그인해 주세요."); return; }
  try { await persistProgress(); }
  catch (e) { $("syncStatus").textContent = "저장 실패: " + e.message; }
};

$("startQuiz").onclick = () => {
  const pool = [...sample];
  questions = Array.from({ length: 10 }, (_, i) => {
    const correct = pool[i % pool.length];
    const distractors = pool.filter(x => x.h !== correct.h).map(x => x.r);
    const opts = [correct.r, ...distractors.sort(() => Math.random() - 0.5).slice(0, 3)]
      .sort(() => Math.random() - 0.5);
    return { ...correct, opts };
  });
  quizIndex = 0;
  score = 0;
  quizWrong = [];
  showQuestion();
};
function showQuestion() {
  if (quizIndex >= questions.length) {
    $("quizArea").innerHTML = `퀴즈 완료! <b>${score} / 10점</b><p class="muted">틀린 한자는 복습 목록에 저장됩니다.</p>`;
    if (user) {
      progress.wrong = unique([...progress.wrong, ...quizWrong]);
      persistProgress().then(renderAll).catch(e => $("syncStatus").textContent = "퀴즈 기록 저장 실패: " + e.message);
      renderAll();
    } else {
      $("quizArea").innerHTML += `<p class="muted">로그인하면 오답 기록을 기기 간 동기화할 수 있습니다.</p>`;
    }
    return;
  }
  const q = questions[quizIndex];
  $("quizArea").innerHTML = `<b>${quizIndex + 1}번. ${q.h}</b><p>이 한자의 음은 무엇일까요?</p>
    <div class="answers">${q.opts.map(a => `<button type="button" data-answer="${safeText(a)}">${safeText(a)}</button>`).join("")}</div>
    <p class="muted">${quizIndex + 1} / 10</p>`;
  [...$("quizArea").querySelectorAll("button")].forEach(btn => btn.onclick = () => {
    if (btn.dataset.answer === q.r) score++;
    else quizWrong.push(q.h);
    quizIndex++;
    showQuestion();
  });
}
renderAll();
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
}