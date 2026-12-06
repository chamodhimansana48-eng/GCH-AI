const SUBJECTS_BY_GRADE = {
  "6 ශ්‍රේණිය": ["සිංහල", "English", "ගණිතය", "විද්‍යාව", "ඉතිහාසය", "භූගෝල විද්‍යාව", "පුරවැසි අධ්‍යාපනය", "සෞඛ්‍ය", "ICT"],
  "7 ශ්‍රේණිය": ["සිංහල", "English", "ගණිතය", "විද්‍යාව", "ඉතිහාසය", "භූගෝල විද්‍යාව", "පුරවැසි අධ්‍යාපනය", "සෞඛ්‍ය", "ICT"],
  "8 ශ්‍රේණිය": ["සිංහල", "English", "ගණිතය", "විද්‍යාව", "ඉතිහාසය", "භූගෝල විද්‍යාව", "පුරවැසි අධ්‍යාපනය", "සෞඛ්‍ය", "ICT"],
  "9 ශ්‍රේණිය": ["සිංහල", "English", "ගණිතය", "විද්‍යාව", "ඉතිහාසය", "භූගෝල විද්‍යාව", "පුරවැසි අධ්‍යාපනය", "සෞඛ්‍ය", "ICT"],
  "10 ශ්‍රේණිය": ["සිංහල", "English", "ගණිතය", "විද්‍යාව", "ඉතිහාසය", "ICT", "ව්‍යාපාර අධ්‍යයනය", "භූගෝල විද්‍යාව", "සෞඛ්‍ය"],
  "11 ශ්‍රේණිය": ["සිංහල", "English", "ගණිතය", "විද්‍යාව", "ඉතිහාසය", "ICT", "ව්‍යාපාර අධ්‍යයනය", "භූගෝල විද්‍යාව", "සෞඛ්‍ය"],
  "12 ශ්‍රේණිය": ["සිංහල", "English", "Combined Maths", "Physics", "Chemistry", "Biology", "ICT", "Economics", "Accounting", "Political Science"]
};

// Local bad-word quick filter + AI-side moderation
const BLOCKED_KEYWORDS = [
  "sex", "porn", "nude", "xxx", "fuck", "bitch", "asshole",
  "හුත්", "පක", "කැරි", "වේස", "අසභ්‍ය"
];

let authMode = "login";
let currentUser = null;
let currentSessionId = null;
let selectedGrade = "";
let selectedSubject = "";
let currentMode = "normal";
let chatHistory = [];

// Elements
const authScreen = document.getElementById("authScreen");
const blockedScreen = document.getElementById("blockedScreen");
const mainApp = document.getElementById("mainApp");
const loginTabBtn = document.getElementById("loginTabBtn");
const registerTabBtn = document.getElementById("registerTabBtn");
const authForm = document.getElementById("authForm");
const authEmail = document.getElementById("authEmail");
const authPassword = document.getElementById("authPassword");
const authError = document.getElementById("authError");
const authSubmitBtn = document.getElementById("authSubmitBtn");
const blockedEmailLabel = document.getElementById("blockedEmailLabel");
const switchAccountBtn = document.getElementById("switchAccountBtn");
const userEmailBadge = document.getElementById("userEmailBadge");
const logoutBtn = document.getElementById("logoutBtn");
const historyList = document.getElementById("historyList");
const newChatBtn = document.getElementById("newChatBtn");

const gradeStep = document.getElementById("gradeStep");
const subjectStep = document.getElementById("subjectStep");
const chatStep = document.getElementById("chatStep");
const gradeGrid = document.getElementById("gradeGrid");
const subjectGrid = document.getElementById("subjectGrid");
const selectedGradeLabel = document.getElementById("selectedGradeLabel");
const sinhalaExtras = document.getElementById("sinhalaExtras");
const activeContextBadge = document.getElementById("activeContextBadge");
const chatBox = document.getElementById("chatBox");
const chatForm = document.getElementById("chatForm");
const userInput = document.getElementById("userInput");
const resetBtn = document.getElementById("resetBtn");

function getUsers() {
  return JSON.parse(localStorage.getItem("gch_ai_users") || "{}");
}

function saveUsers(users) {
  localStorage.setItem("gch_ai_users", JSON.stringify(users));
}

function getUserSessions(email) {
  return JSON.parse(localStorage.getItem(`gch_ai_sessions_${email}`) || "[]");
}

function saveUserSessions(email, sessions) {
  localStorage.setItem(`gch_ai_sessions_${email}`, JSON.stringify(sessions));
}

function showError(msg) {
  authError.textContent = msg;
  authError.classList.remove("hidden");
}

loginTabBtn.onclick = () => {
  authMode = "login";
  loginTabBtn.classList.add("active");
  registerTabBtn.classList.remove("active");
  authSubmitBtn.textContent = "Login වන්න";
  authError.classList.add("hidden");
};

registerTabBtn.onclick = () => {
  authMode = "register";
  registerTabBtn.classList.add("active");
  loginTabBtn.classList.remove("active");
  authSubmitBtn.textContent = "Register වන්න";
  authError.classList.add("hidden");
};

authForm.onsubmit = (e) => {
  e.preventDefault();
  const email = authEmail.value.trim().toLowerCase();
  const password = authPassword.value;

  if (!email.endsWith("@gmail.com")) {
    showError("කරුණාකර @gmail.com ලිපිනයක් ඇතුළත් කරන්න.");
    return;
  }

  const users = getUsers();

  if (authMode === "register") {
    if (users[email]) {
      showError("මෙම Gmail ගිණුම දැනටමත් ලියාපදිංචි වී ඇත. Login වන්න.");
      return;
    }
    users[email] = { password, blocked: false };
    saveUsers(users);
    enterApp(email);
  } else {
    const user = users[email];
    if (!user) {
      showError("මෙම Gmail ගිණුම ලියාපදිංචි වී නැත. Register වන්න.");
      return;
    }
    if (user.blocked) {
      showBlockedScreen(email);
      return;
    }
    if (user.password !== password) {
      showError("Password වැරදියි. නැවත පරීක්ෂා කරන්න.");
      return;
    }
    enterApp(email);
  }
};

function showBlockedScreen(email) {
  localStorage.removeItem("gch_ai_active_user");
  authScreen.classList.add("hidden");
  mainApp.classList.add("hidden");
  blockedEmailLabel.textContent = `අවහිර කළ ගිණුම: ${email}`;
  blockedScreen.classList.remove("hidden");
}

function blockCurrentUser() {
  if (!currentUser) return;
  const users = getUsers();
  if (users[currentUser]) {
    users[currentUser].blocked = true;
    saveUsers(users);
  }
  showBlockedScreen(currentUser);
}

switchAccountBtn.onclick = () => {
  blockedScreen.classList.add("hidden");
  authEmail.value = "";
  authPassword.value = "";
  authError.classList.add("hidden");
  authScreen.classList.remove("hidden");
};

logoutBtn.onclick = () => {
  currentUser = null;
  localStorage.removeItem("gch_ai_active_user");
  mainApp.classList.add("hidden");
  authPassword.value = "";
  authScreen.classList.remove("hidden");
};

function enterApp(email) {
  const users = getUsers();
  if (users[email]?.blocked) {
    showBlockedScreen(email);
    return;
  }
  currentUser = email;
  localStorage.setItem("gch_ai_active_user", email);
  userEmailBadge.textContent = email;
  authScreen.classList.add("hidden");
  blockedScreen.classList.add("hidden");
  mainApp.classList.remove("hidden");
  initGrades();
  renderHistorySidebar();
}

function renderHistorySidebar() {
  if (!currentUser) return;
  const sessions = getUserSessions(currentUser);
  historyList.innerHTML = "";

  if (sessions.length === 0) {
    historyList.innerHTML = `<p class="subtitle">තවම පෙර සංවාද නොමැත.</p>`;
    return;
  }

  sessions.forEach((sess) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `history-item ${sess.id === currentSessionId ? "active" : ""}`;
    btn.innerHTML = `
      <span class="history-title">${sess.title}</span>
      <span class="history-meta">${sess.grade} • ${sess.subject}</span>
    `;
    btn.onclick = () => loadSession(sess.id);
    historyList.appendChild(btn);
  });
}

function saveCurrentSession() {
  if (!currentUser || !currentSessionId || !selectedGrade || !selectedSubject) return;
  const sessions = getUserSessions(currentUser);
  const firstUserMsg = chatHistory.find((m) => m.role === "user")?.text || `${selectedSubject} සංවාදය`;
  const title = firstUserMsg.slice(0, 34);

  const existingIdx = sessions.findIndex((s) => s.id === currentSessionId);
  const sessionObj = {
    id: currentSessionId,
    title,
    grade: selectedGrade,
    subject: selectedSubject,
    messages: chatHistory,
    updatedAt: Date.now()
  };

  if (existingIdx >= 0) {
    sessions[existingIdx] = sessionObj;
  } else {
    sessions.unshift(sessionObj);
  }

  saveUserSessions(currentUser, sessions);
  renderHistorySidebar();
}

function loadSession(sessionId) {
  const sessions = getUserSessions(currentUser);
  const sess = sessions.find((s) => s.id === sessionId);
  if (!sess) return;

  currentSessionId = sess.id;
  selectedGrade = sess.grade;
  selectedSubject = sess.subject;
  chatHistory = [...sess.messages];

  selectedGradeLabel.textContent = selectedGrade;
  subjectStep.classList.remove("hidden");
  if (selectedSubject === "සිංහල") {
    sinhalaExtras.classList.remove("hidden");
  } else {
    sinhalaExtras.classList.add("hidden");
  }

  activeContextBadge.textContent = `${selectedGrade} • ${selectedSubject}`;
  chatStep.classList.remove("hidden");
  chatBox.innerHTML = "";
  chatHistory.forEach((m) => appendMessage(m.role, m.text));
  renderHistorySidebar();
}

newChatBtn.onclick = () => {
  resetWorkspace();
};

function resetWorkspace() {
  currentSessionId = null;
  selectedGrade = "";
  selectedSubject = "";
  chatHistory = [];
  document.querySelectorAll("#gradeGrid .choice-btn").forEach((b) => b.classList.remove("active"));
  subjectStep.classList.add("hidden");
  chatStep.classList.add("hidden");
  renderHistorySidebar();
}

function initGrades() {
  gradeGrid.innerHTML = "";
  Object.keys(SUBJECTS_BY_GRADE).forEach((grade) => {
    const btn = document.createElement("button");
    btn.className = "choice-btn";
    btn.type = "button";
    btn.textContent = grade;
    btn.onclick = () => selectGrade(grade, btn);
    gradeGrid.appendChild(btn);
  });
}

function selectGrade(grade, clickedBtn) {
  selectedGrade = grade;
  selectedSubject = "";
  chatHistory = [];
  chatBox.innerHTML = "";
  selectedGradeLabel.textContent = grade;

  document.querySelectorAll("#gradeGrid .choice-btn").forEach((b) => b.classList.remove("active"));
  if (clickedBtn) clickedBtn.classList.add("active");

  sinhalaExtras.classList.add("hidden");
  chatStep.classList.add("hidden");
  subjectStep.classList.remove("hidden");

  subjectGrid.innerHTML = "";
  SUBJECTS_BY_GRADE[grade].forEach((subj) => {
    const btn = document.createElement("button");
    btn.className = "choice-btn";
    btn.type = "button";
    btn.textContent = subj;
    btn.onclick = () => selectSubject(subj, btn);
    subjectGrid.appendChild(btn);
  });
}

function selectSubject(subj, clickedBtn) {
  selectedSubject = subj;
  currentMode = "normal";
  currentSessionId = "sess_" + Date.now();
  chatHistory = [];
  chatBox.innerHTML = "";

  document.querySelectorAll("#subjectGrid .choice-btn").forEach((b) => b.classList.remove("active"));
  if (clickedBtn) clickedBtn.classList.add("active");

  if (subj === "සිංහල") {
    sinhalaExtras.classList.remove("hidden");
  } else {
    sinhalaExtras.classList.add("hidden");
  }

  activeContextBadge.textContent = `${selectedGrade} • ${selectedSubject}`;
  chatStep.classList.remove("hidden");

  const welcomeMsg = `ආයුබෝවන්! මම GCH AI. ${selectedGrade} — ${selectedSubject} විෂයට අදාළව මට කොහොමද උදව් කරන්න පුළුවන්?`;
  appendMessage("ai", welcomeMsg);
  chatHistory.push({ role: "assistant", text: welcomeMsg });
  saveCurrentSession();
}

function appendMessage(role, text) {
  const div = document.createElement("div");
  div.className = `msg ${role}`;
  div.textContent = text;
  chatBox.appendChild(div);
  chatBox.scrollTop = chatBox.scrollHeight;
}

function containsBlockedContent(text) {
  const lower = text.toLowerCase();
  return BLOCKED_KEYWORDS.some((word) => lower.includes(word));
}

async function sendToAI(promptText, mode = "normal") {
  if (!promptText.trim()) return;

  if (containsBlockedContent(promptText)) {
    blockCurrentUser();
    return;
  }

  appendMessage("user", promptText);
  chatHistory.push({ role: "user", text: promptText });
  saveCurrentSession();

  const loadingDiv = document.createElement("div");
  loadingDiv.className = "msg ai";
  loadingDiv.textContent = "GCH AI සිතමින් සිටී...";
  chatBox.appendChild(loadingDiv);
  chatBox.scrollTop = chatBox.scrollHeight;

  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: promptText,
        grade: selectedGrade,
        subject: selectedSubject,
        mode,
        history: chatHistory.slice(-8)
      })
    });

    const data = await res.json();
    loadingDiv.remove();

    if (data.blocked) {
      blockCurrentUser();
      return;
    }

    if (!res.ok) {
      appendMessage("ai", `දෝෂයක්: ${data.error || "පිළිතුරක් ලබාගත නොහැක."}`);
      return;
    }

    appendMessage("ai", data.reply);
    chatHistory.push({ role: "assistant", text: data.reply });
    saveCurrentSession();
  } catch (err) {
    loadingDiv.remove();
    appendMessage("ai", "සම්බන්ධතා දෝෂයක් ඇති විය. නැවත උත්සාහ කරන්න.");
  }
}

chatForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const text = userInput.value.trim();
  if (!text) return;
  userInput.value = "";
  sendToAI(text, currentMode);
  currentMode = "normal";
});

document.querySelectorAll(".quick-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const mode = btn.dataset.mode;
    const baseText = btn.dataset.text;
    const topic = userInput.value.trim();
    const finalPrompt = topic ? `${baseText} මාතෘකාව: ${topic}` : baseText;
    userInput.value = "";
    sendToAI(finalPrompt, mode);
  });
});

document.querySelectorAll(".chip-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    userInput.value = btn.dataset.prompt;
    userInput.focus();
  });
});

resetBtn.addEventListener("click", resetWorkspace);

// Auto-login if session active
const savedUser = localStorage.getItem("gch_ai_active_user");
if (savedUser) {
  enterApp(savedUser);
}
