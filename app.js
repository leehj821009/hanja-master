import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

// Firebase 웹 앱 설정: 사용자가 제공한 hanja-master 프로젝트
const firebaseConfig = {
  apiKey: "AIzaSyB90SgjSg82adjJK-lwWgnKSvYj0cXLBkQ",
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

const sample = [
  {h:"一",r:"일",m:"하나",w:"일요일"},
  {h:"二",r:"이",m:"둘",w:"이월"},
  {h:"三",r:"삼",m:"셋",w:"삼각형"},
  {h:"四",r:"사",m:"넷",w:"사계절"},
  {h:"五",r:"오",m:"다섯",w:"오각형"}
];
let user=null, quizIndex=0, score=0, questions=[];
const $=id=>document.getElementById(id);
function renderCards(){
  $("cards").innerHTML=sample.map(x=>`<div class="hanja"><b>${x.h}</b><strong>${x.r}</strong><br><span>${x.m} · ${x.w}</span></div>`).join("");
}
renderCards();
$("loginBtn").onclick=async()=>{try{await signInWithPopup(auth,provider)}catch(e){alert("로그인 실패: "+e.message)}};
$("logoutBtn").onclick=()=>signOut(auth);
onAuthStateChanged(auth,async u=>{
  user=u;
  $("loginBtn").hidden=!!u;$("logoutBtn").hidden=!u;
  $("account").textContent=u?`${u.displayName||"가족 사용자"} 로그인 · ${u.email}`:"로그인하면 학습 기록이 기기에 관계없이 저장됩니다.";
  $("syncStatus").textContent=u?"클라우드 연결됨. 기록을 동기화할 수 있습니다.":"로그인 후 클라우드 저장 상태가 표시됩니다.";
  if(u) await loadProgress();
});
async function loadProgress(){
  try{const ref=doc(db,"users",user.uid,"progress","summary");const snap=await getDoc(ref);
    if(snap.exists()){const d=snap.data();$("learnedCount").textContent=d.learnedCount||0;$("reviewCount").textContent=(d.wrong||[]).length;$("streak").textContent=d.streak||0;}
  }catch(e){$("syncStatus").textContent="기록 불러오기 실패: "+e.message;}
}
$("saveProgress").onclick=async()=>{
  if(!user){alert("먼저 Google 로그인해 주세요.");return}
  try{await setDoc(doc(db,"users",user.uid,"progress","summary"),{learnedCount:5,wrong:[],streak:1,lastUpdated:serverTimestamp()},{merge:true});$("learnedCount").textContent="5";$("syncStatus").textContent="학습 기록을 Firebase에 저장했습니다."}
  catch(e){$("syncStatus").textContent="저장 실패: "+e.message}
};
$("startQuiz").onclick=()=>{
  questions=[...sample,...sample].slice(0,10).map((x,i)=>({...x,opts:[x.r,"일","이","삼"].sort(()=>Math.random()-.5)}));
  quizIndex=0;score=0;showQuestion();
};
function showQuestion(){
  if(quizIndex>=questions.length){$("quizArea").innerHTML=`퀴즈 완료! <b>${score} / 10점</b>`;return}
  const q=questions[quizIndex];
  $("quizArea").innerHTML=`<b>${quizIndex+1}번. ${q.h}</b><p>이 한자의 음은 무엇일까요?</p><div class="answers">${q.opts.map(a=>`<button>${a}</button>`).join("")}</div>`;
  [...$("quizArea").querySelectorAll("button")].forEach(b=>b.onclick=()=>{if(b.textContent===q.r)score++;quizIndex++;showQuestion()});
}
if("serviceWorker" in navigator) window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));