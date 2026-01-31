/************************************************
 HostelPulse - Premium Smart Hostel Tracker
 Frontend Only (LocalStorage Based)
*************************************************/

// --------- Default Demo Users ----------
const defaultUsers = [
  { username: "pari", password: "1234", role: "student", hostel: "Girls Hostel", block: "A", room: "201" },
  { username: "admin", password: "admin", role: "management", hostel: "Main Campus", block: "all", room: "NA" }
];

// --------- Storage Keys ----------
const KEYS = {
  users: "hp_users",
  issues: "hp_issues",
  announcements: "hp_announcements",
  lostFound: "hp_lostFound",
  mode: "hp_mode",
  session: "hp_session"
};

// --------- App State ----------
let users = JSON.parse(localStorage.getItem(KEYS.users)) || defaultUsers;
let issues = JSON.parse(localStorage.getItem(KEYS.issues)) || [];
let announcements = JSON.parse(localStorage.getItem(KEYS.announcements)) || [];
let lostFound = JSON.parse(localStorage.getItem(KEYS.lostFound)) || [];

let currentUser = null;

// Charts
let categoryChart = null;
let statusChart = null;

// --------- Elements ----------
const loginScreen = document.getElementById("loginScreen");
const appScreen = document.getElementById("appScreen");

const userChip = document.getElementById("userChip");
const logoutBtn = document.getElementById("logoutBtn");
const loginBtn = document.getElementById("loginBtn");
const modeToggleBtn = document.getElementById("modeToggleBtn");

const navBtns = document.querySelectorAll(".navBtn");
const tabs = document.querySelectorAll(".tab");

const toastWrap = document.getElementById("toastWrap");

const exportBtn = document.getElementById("exportBtn");

// Dashboard stat elements
const stTotal = document.getElementById("stTotal");
const stPending = document.getElementById("stPending");
const stResolved = document.getElementById("stResolved");
const stEmergency = document.getElementById("stEmergency");
const blockStats = document.getElementById("blockStats");

// Issues elements
const issuesGrid = document.getElementById("issuesGrid");
const myIssuesGrid = document.getElementById("myIssuesGrid");

const qSearch = document.getElementById("qSearch");
const fCategory = document.getElementById("fCategory");
const fPriority = document.getElementById("fPriority");
const fStatus = document.getElementById("fStatus");
const sortBy = document.getElementById("sortBy");

// Report elements
const reportBtn = document.getElementById("reportBtn");
const rCategory = document.getElementById("rCategory");
const rPriority = document.getElementById("rPriority");
const rDesc = document.getElementById("rDesc");
const rVisibility = document.getElementById("rVisibility");
const rTime = document.getElementById("rTime");
const rMedia = document.getElementById("rMedia");

// Announcements
const annForm = document.getElementById("annForm");
const postAnnBtn = document.getElementById("postAnnBtn");
const annGrid = document.getElementById("annGrid");
const aTitle = document.getElementById("aTitle");
const aMsg = document.getElementById("aMsg");
const aHostel = document.getElementById("aHostel");
const aBlock = document.getElementById("aBlock");
const aRole = document.getElementById("aRole");

// Lost Found
const addLfBtn = document.getElementById("addLfBtn");
const lfGrid = document.getElementById("lfGrid");
const lfType = document.getElementById("lfType");
const lfItem = document.getElementById("lfItem");
const lfDesc = document.getElementById("lfDesc");
const lfLoc = document.getElementById("lfLoc");
const lfDate = document.getElementById("lfDate");
const lfImg = document.getElementById("lfImg");

// Modal
const modal = document.getElementById("modal");
const modalBody = document.getElementById("modalBody");

// --------- Utils ----------
function saveAll(){
  localStorage.setItem(KEYS.users, JSON.stringify(users));
  localStorage.setItem(KEYS.issues, JSON.stringify(issues));
  localStorage.setItem(KEYS.announcements, JSON.stringify(announcements));
  localStorage.setItem(KEYS.lostFound, JSON.stringify(lostFound));
}

function toast(msg){
  const t = document.createElement("div");
  t.className = "toast";
  t.innerText = msg;
  toastWrap.appendChild(t);
  setTimeout(() => t.remove(), 2600);
}

function formatTime(ts){
  return new Date(ts).toLocaleString();
}

function showTab(id){
  tabs.forEach(t => t.classList.remove("activeTab"));
  document.getElementById(id).classList.add("activeTab");

  navBtns.forEach(b => b.classList.remove("active"));
  document.querySelector(`[data-tab="${id}"]`).classList.add("active");

  // refresh content
  renderAll();
}

function getIcon(category){
  const m = {
    plumbing:"🚰",
    electrical:"💡",
    cleanliness:"🧹",
    internet:"📶",
    furniture:"🪑",
    security:"🛡️",
    mess:"🍽️"
  };
  return m[category] || "🛠";
}

function priorityBadge(p){
  if(p==="emergency") return "🔥 EMERGENCY";
  if(p==="high") return "⚠ HIGH";
  if(p==="medium") return "⭐ MEDIUM";
  return "✅ LOW";
}

function getPublicIssues(){
  return issues.filter(i => i.visibility === "public");
}

function canStudentSee(issue){
  if(currentUser.role === "management") return true;
  // student sees public + their own private
  return issue.visibility === "public" || issue.reporter === currentUser.username;
}

function downloadJSON(filename, dataObj){
  const data = JSON.stringify(dataObj, null, 2);
  const blob = new Blob([data], { type: "application/json" });
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();

  URL.revokeObjectURL(url);
}

// --------- Session ----------
function setSession(user){
  localStorage.setItem(KEYS.session, JSON.stringify(user));
}

function getSession(){
  return JSON.parse(localStorage.getItem(KEYS.session));
}

function clearSession(){
  localStorage.removeItem(KEYS.session);
}

// --------- Mode ----------
function loadMode(){
  const mode = localStorage.getItem(KEYS.mode) || "light";
  if(mode === "dark"){
    document.body.classList.add("dark");
    modeToggleBtn.innerText = "☀ Light Mode";
  }else{
    document.body.classList.remove("dark");
    modeToggleBtn.innerText = "🌙 Dark Mode";
  }
}

modeToggleBtn.addEventListener("click", () => {
  const isDark = document.body.classList.toggle("dark");
  localStorage.setItem(KEYS.mode, isDark ? "dark" : "light");
  loadMode();
  toast(isDark ? "🌙 Dark Mode ON" : "☀ Light Mode ON");
});

// --------- Login ----------
loginBtn.addEventListener("click", () => {
  const username = document.getElementById("loginUsername").value.trim();
  const password = document.getElementById("loginPassword").value.trim();
  const role = document.getElementById("loginRole").value;

  const hostel = document.getElementById("loginHostel").value;
  const block = document.getElementById("loginBlock").value;
  const room = document.getElementById("loginRoom").value.trim() || "NA";

  // Try match existing
  let user = users.find(u => u.username === username && u.password === password && u.role === role);

  // If user not found, create (premium feature)
  if(!user){
    if(username.length < 2 || password.length < 2){
      toast("⚠ Enter valid username and password");
      return;
    }
    user = { username, password, role, hostel, block, room };
    users.push(user);
    saveAll();
    toast("✅ New account created & logged in!");
  }else{
    toast("✅ Login successful!");
  }

  currentUser = user;
  setSession(user);

  loginScreen.classList.remove("active");
  appScreen.classList.add("active");

  userChip.innerText = `${currentUser.username.toUpperCase()} (${currentUser.role.toUpperCase()})`;

  // Role-based announcement form
  if(currentUser.role === "management"){
    annForm.classList.remove("hidden");
  }else{
    annForm.classList.add("hidden");
  }

  showTab("dashboardTab");
});

logoutBtn.addEventListener("click", () => {
  currentUser = null;
  clearSession();
  appScreen.classList.remove("active");
  loginScreen.classList.add("active");
  userChip.innerText = "Not Logged In";
  toast("👋 Logged out!");
});

// --------- Sidebar nav ----------
navBtns.forEach(btn => {
  btn.addEventListener("click", () => showTab(btn.dataset.tab));
});

// --------- Issue Reporting ----------
reportBtn.addEventListener("click", () => {
  if(!currentUser || currentUser.role !== "student"){
    toast("⚠ Only students can report issues!");
    return;
  }

  const category = rCategory.value;
  const priority = rPriority.value;
  const description = rDesc.value.trim();
  const visibility = rVisibility.value;
  const preferredTime = rTime.value;
  const media = rMedia.files[0];

  if(!description){
    toast("⚠ Please add description!");
    return;
  }

  // Duplicate detection (smart-ish)
  const normalized = description.toLowerCase().replace(/\s+/g, " ").trim();
  const duplicate = issues.find(i =>
    i.category === category &&
    i.description.toLowerCase().replace(/\s+/g, " ").trim() === normalized &&
    i.hostel === currentUser.hostel &&
    i.block === currentUser.block
  );

  if(duplicate){
    duplicate.reporters = duplicate.reporters || [duplicate.reporter];
    if(!duplicate.reporters.includes(currentUser.username)){
      duplicate.reporters.push(currentUser.username);
    }
    duplicate.comments.push({
      id: Date.now(),
      user: currentUser.username,
      text: "✅ Same issue! Please resolve soon.",
      time: Date.now()
    });
    saveAll();
    toast("🔁 Duplicate found! Linked under existing issue.");
    showTab("issuesTab");
    return;
  }

  const issue = {
    id: Date.now(),
    reporter: currentUser.username,
    reporters: [currentUser.username],
    hostel: currentUser.hostel,
    block: currentUser.block,
    room: currentUser.room,
    category,
    priority,
    description,
    visibility,
    preferredTime,
    status: "Reported",
    assignedTo: "",
    remarks: "",
    timeline: [{ status: "Reported", time: Date.now() }],
    reactions: { like: 0, urgent: 0, support: 0 },
    comments: [],
    mediaUrl: media ? URL.createObjectURL(media) : null
  };

  issues.unshift(issue);
  saveAll();

  rDesc.value = "";
  rMedia.value = "";

  toast("🎉 Issue reported successfully!");
  showTab("issuesTab");
});

// --------- Issue Filters ----------
[qSearch, fCategory, fPriority, fStatus, sortBy].forEach(el => {
  el.addEventListener("input", () => renderIssues());
});

// --------- Render Issues ----------
function renderIssues(){
  if(!currentUser) return;

  issuesGrid.innerHTML = "";

  let list = issues.filter(canStudentSee);

  const q = qSearch.value.toLowerCase().trim();
  const cat = fCategory.value;
  const pr = fPriority.value;
  const st = fStatus.value;

  list = list.filter(i => {
    const matchesQ =
      !q ||
      i.description.toLowerCase().includes(q) ||
      i.category.toLowerCase().includes(q) ||
      i.hostel.toLowerCase().includes(q) ||
      i.block.toLowerCase().includes(q);

    const matchesCat = cat === "all" || i.category === cat;
    const matchesPr = pr === "all" || i.priority === pr;
    const matchesSt = st === "all" || i.status === st;

    return matchesQ && matchesCat && matchesPr && matchesSt;
  });

  // sorting
  const s = sortBy.value;
  if(s === "old") list.sort((a,b)=>a.id-b.id);
  if(s === "new") list.sort((a,b)=>b.id-a.id);
  if(s === "urgent") list.sort((a,b)=> (b.reactions.urgent + (b.priority==="emergency"?10:0)) - (a.reactions.urgent + (a.priority==="emergency"?10:0)));
  if(s === "likes") list.sort((a,b)=>b.reactions.like - a.reactions.like);

  if(list.length === 0){
    issuesGrid.innerHTML = `<p class="muted">No issues found.</p>`;
    return;
  }

  list.forEach(issue => {
    const div = document.createElement("div");
    div.className = "issueCard";

    div.innerHTML = `
      <div class="cardTitle">
        <h3>${getIcon(issue.category)} ${issue.category.toUpperCase()}</h3>
        <button class="iconBtn" onclick="openIssue(${issue.id})">🔎 View</button>
      </div>

      <div class="badges">
        <span class="badge">${priorityBadge(issue.priority)}</span>
        <span class="badge">📌 ${issue.status}</span>
        <span class="badge">${issue.visibility === "public" ? "🌍 PUBLIC" : "🔒 PRIVATE"}</span>
      </div>

      <p class="smallText"><b>🏢</b> ${issue.hostel} | Block ${issue.block} | Room ${issue.room}</p>
      <p class="smallText"><b>🙋</b> ${issue.reporter} (${issue.reporters?.length || 1} reporters)</p>

      <p class="smallText" style="margin-top:8px;"><b>📝</b> ${issue.description}</p>

      ${issue.mediaUrl ? `<img src="${issue.mediaUrl}" alt="issue media">` : ""}

      <div class="actionRow">
        <button class="iconBtn" onclick="react(${issue.id}, 'like')">👍 Like (${issue.reactions.like})</button>
        <button class="iconBtn" onclick="react(${issue.id}, 'urgent')">⚠ Urgent (${issue.reactions.urgent})</button>
        <button class="iconBtn" onclick="react(${issue.id}, 'support')">🤝 Support (${issue.reactions.support})</button>
      </div>
    `;

    issuesGrid.appendChild(div);
  });
}

// --------- My Issues ----------
function renderMyIssues(){
  if(!currentUser) return;

  myIssuesGrid.innerHTML = "";

  if(currentUser.role !== "student"){
    myIssuesGrid.innerHTML = `<p class="muted">Only students have "My Issues".</p>`;
    return;
  }

  const list = issues.filter(i => i.reporter === currentUser.username);

  if(list.length === 0){
    myIssuesGrid.innerHTML = `<p class="muted">No issues reported yet.</p>`;
    return;
  }

  list.forEach(issue => {
    const div = document.createElement("div");
    div.className = "issueCard";

    div.innerHTML = `
      <div class="cardTitle">
        <h3>${getIcon(issue.category)} ${issue.category.toUpperCase()}</h3>
        <button class="iconBtn" onclick="openIssue(${issue.id})">🔎 View</button>
      </div>
      <div class="badges">
        <span class="badge">${priorityBadge(issue.priority)}</span>
        <span class="badge">📌 ${issue.status}</span>
        <span class="badge">${issue.visibility === "public" ? "🌍 PUBLIC" : "🔒 PRIVATE"}</span>
      </div>
      <p class="smallText"><b>Last Update:</b> ${formatTime(issue.timeline[issue.timeline.length-1].time)}</p>
    `;
    myIssuesGrid.appendChild(div);
  });
}

// --------- React ----------
function react(issueId, type){
  const issue = issues.find(i => i.id === issueId);
  if(!issue) return;

  issue.reactions[type]++;
  saveAll();
  renderIssues();
  toast("✅ Reaction added!");
}

// --------- Modal ----------
function openIssue(id){
  const issue = issues.find(i => i.id === id);
  if(!issue) return;

  modal.classList.remove("hidden");

  const timelineHTML = issue.timeline.map(t => `
    <li>✅ <b>${t.status}</b> — <span class="muted">${formatTime(t.time)}</span></li>
  `).join("");

  const commentsHTML = issue.comments.length === 0
    ? `<p class="muted">No comments yet.</p>`
    : `<ul style="margin-top:10px; padding-left:18px;">
        ${issue.comments.map(c => `<li><b>${c.user}:</b> ${c.text} <span class="muted">(${formatTime(c.time)})</span></li>`).join("")}
      </ul>`;

  modalBody.innerHTML = `
    <h2>${getIcon(issue.category)} ${issue.category.toUpperCase()} Issue</h2>
    <p class="muted" style="margin-top:4px;">ID: ${issue.id}</p>

    <div class="badges" style="margin-top:10px;">
      <span class="badge">${priorityBadge(issue.priority)}</span>
      <span class="badge">📌 ${issue.status}</span>
      <span class="badge">${issue.visibility === "public" ? "🌍 PUBLIC" : "🔒 PRIVATE"}</span>
    </div>

    <p style="margin-top:12px;"><b>🏢 Hostel:</b> ${issue.hostel} | <b>Block:</b> ${issue.block} | <b>Room:</b> ${issue.room}</p>
    <p><b>🙋 Reporter:</b> ${issue.reporter}</p>
    <p><b>🕒 Preferred Time:</b> ${issue.preferredTime}</p>
    <p style="margin-top:10px;"><b>📝 Description:</b> ${issue.description}</p>

    ${issue.mediaUrl ? `<img src="${issue.mediaUrl}" style="width:100%;border-radius:16px;margin-top:12px;">` : ""}

    <div class="card glass" style="margin-top:14px;">
      <h3>📍 Timeline</h3>
      <ul style="margin-top:10px; padding-left:18px;">${timelineHTML}</ul>
    </div>

    <div class="card glass" style="margin-top:14px;">
      <h3>💬 Comments</h3>
      <div style="margin-top:10px;">
        <input type="text" id="modalComment" placeholder="Write comment...">
        <button class="btn primary full" style="margin-top:10px;" onclick="addComment(${issue.id})">Add Comment 💬</button>
      </div>
      ${commentsHTML}
    </div>

    ${currentUser.role === "management" ? `
      <div class="card glass" style="margin-top:14px;">
        <h3>🛡 Management Controls</h3>

        <label>Assign To</label>
        <input type="text" id="assignTo" value="${issue.assignedTo}" placeholder="e.g. Electrician Team">

        <label>Update Status</label>
        <select id="newStatus">
          <option ${issue.status==="Reported"?"selected":""}>Reported</option>
          <option ${issue.status==="Assigned"?"selected":""}>Assigned</option>
          <option ${issue.status==="In Progress"?"selected":""}>In Progress</option>
          <option ${issue.status==="Resolved"?"selected":""}>Resolved</option>
          <option ${issue.status==="Closed"?"selected":""}>Closed</option>
        </select>

        <label>Remarks</label>
        <input type="text" id="remarks" value="${issue.remarks}" placeholder="Remarks...">

        <button class="btn primary full" style="margin-top:10px;" onclick="updateIssue(${issue.id})">Save ✅</button>
      </div>
    ` : ""}
  `;
}

function closeModal(){
  modal.classList.add("hidden");
}

window.closeModal = closeModal;
window.openIssue = openIssue;

// --------- Add Comment ----------
function addComment(issueId){
  const issue = issues.find(i => i.id === issueId);
  if(!issue) return;

  const inp = document.getElementById("modalComment");
  const text = inp.value.trim();

  if(!text){
    toast("⚠ Comment cannot be empty!");
    return;
  }

  issue.comments.push({
    id: Date.now(),
    user: currentUser.username,
    text,
    time: Date.now()
  });

  saveAll();
  toast("✅ Comment added!");
  openIssue(issueId); // refresh modal
  renderIssues();
}

window.addComment = addComment;

// --------- Update Issue (Management) ----------
function updateIssue(issueId){
  const issue = issues.find(i => i.id === issueId);
  if(!issue) return;

  issue.assignedTo = document.getElementById("assignTo").value.trim();
  issue.remarks = document.getElementById("remarks").value.trim();
  const newStatus = document.getElementById("newStatus").value;

  if(issue.status !== newStatus){
    issue.status = newStatus;
    issue.timeline.push({ status: newStatus, time: Date.now() });
  }

  saveAll();
  toast("✅ Issue updated!");
  openIssue(issueId);
  renderAll();
}

window.updateIssue = updateIssue;

// --------- Announcements ----------
postAnnBtn.addEventListener("click", () => {
  if(!currentUser || currentUser.role !== "management"){
    toast("⚠ Only management can post announcements!");
    return;
  }

  const title = aTitle.value.trim();
  const msg = aMsg.value.trim();

  if(!title || !msg){
    toast("⚠ Please enter title & message.");
    return;
  }

  announcements.unshift({
    id: Date.now(),
    title,
    msg,
    hostel: aHostel.value,
    block: aBlock.value,
    role: aRole.value,
    time: Date.now()
  });

  saveAll();
  aTitle.value = "";
  aMsg.value = "";
  toast("📢 Announcement posted!");
  renderAnnouncements();
});

function renderAnnouncements(){
  if(!currentUser) return;

  annGrid.innerHTML = "";

  let list = [...announcements];

  // Targeting
  list = list.filter(a => {
    const hostelOk = a.hostel === "all" || a.hostel === currentUser.hostel;
    const blockOk = a.block === "all" || a.block === currentUser.block;
    const roleOk = a.role === "all" || a.role === currentUser.role;
    return hostelOk && blockOk && roleOk;
  });

  if(list.length === 0){
    annGrid.innerHTML = `<p class="muted">No announcements yet.</p>`;
    return;
  }

  list.forEach(a => {
    const div = document.createElement("div");
    div.className = "issueCard";
    div.innerHTML = `
      <div class="cardTitle">
        <h3>📢 ${a.title}</h3>
        <span class="badge">⏰ ${formatTime(a.time)}</span>
      </div>
      <p class="smallText" style="margin-top:10px;">${a.msg}</p>
      <div class="badges">
        <span class="badge">🏠 ${a.hostel.toUpperCase()}</span>
        <span class="badge">🏷 ${a.block.toUpperCase()}</span>
        <span class="badge">👥 ${a.role.toUpperCase()}</span>
      </div>
    `;
    annGrid.appendChild(div);
  });
}

// --------- Lost & Found ----------
addLfBtn.addEventListener("click", () => {
  if(!currentUser){
    toast("⚠ Please login.");
    return;
  }

  const type = lfType.value;
  const item = lfItem.value.trim();
  const desc = lfDesc.value.trim();
  const loc = lfLoc.value.trim();
  const date = lfDate.value;
  const img = lfImg.files[0];

  if(!item || !desc || !loc || !date){
    toast("⚠ Fill all lost & found fields.");
    return;
  }

  lostFound.unshift({
    id: Date.now(),
    type,
    item,
    desc,
    loc,
    date,
    imgUrl: img ? URL.createObjectURL(img) : null,
    status: type === "lost" ? "Lost" : "Found",
    reporter: currentUser.username,
    claimRequested: false,
    claimed: false,
    claimedBy: ""
  });

  saveAll();

  lfItem.value = "";
  lfDesc.value = "";
  lfLoc.value = "";
  lfDate.value = "";
  lfImg.value = "";

  toast("🎒 Item added!");
  renderLostFound();
});

function renderLostFound(){
  if(!currentUser) return;

  lfGrid.innerHTML = "";

  if(lostFound.length === 0){
    lfGrid.innerHTML = `<p class="muted">No items yet.</p>`;
    return;
  }

  lostFound.forEach(x => {
    const div = document.createElement("div");
    div.className = "issueCard";

    const claimBtnStudent = (!x.claimed && currentUser.role==="student")
      ? `<button class="iconBtn" onclick="requestClaim(${x.id})">✅ Request Claim</button>`
      : "";

    const approveBtnMgmt = (x.claimRequested && !x.claimed && currentUser.role==="management")
      ? `<button class="iconBtn" onclick="approveClaim(${x.id})">🛡 Approve Claim</button>`
      : "";

    div.innerHTML = `
      <div class="cardTitle">
        <h3>${x.type==="lost"?"🔎 LOST":"🎉 FOUND"} - ${x.item}</h3>
        <span class="badge">${x.claimed ? "✅ CLAIMED" : (x.claimRequested ? "⏳ CLAIM REQUESTED" : "📌 OPEN")}</span>
      </div>

      <p class="smallText"><b>📍 Location:</b> ${x.loc}</p>
      <p class="smallText"><b>📅 Date:</b> ${x.date}</p>
      <p class="smallText"><b>🙋 Reporter:</b> ${x.reporter}</p>
      <p class="smallText" style="margin-top:8px;"><b>📝</b> ${x.desc}</p>

      ${x.imgUrl ? `<img src="${x.imgUrl}" alt="lost found">` : ""}

      <div class="actionRow">
        ${claimBtnStudent}
        ${approveBtnMgmt}
      </div>

      ${x.claimed ? `<p class="smallText" style="margin-top:10px;"><b>Claimed By:</b> ${x.claimedBy}</p>` : ""}
    `;
    lfGrid.appendChild(div);
  });
}

function requestClaim(id){
  const item = lostFound.find(x => x.id === id);
  if(!item) return;

  item.claimRequested = true;
  item.claimedBy = currentUser.username;
  saveAll();
  toast("✅ Claim request sent to management.");
  renderLostFound();
}
window.requestClaim = requestClaim;

function approveClaim(id){
  const item = lostFound.find(x => x.id === id);
  if(!item) return;

  item.claimed = true;
  item.status = "Claimed";
  saveAll();
  toast("🛡 Claim approved!");
  renderLostFound();
}
window.approveClaim = approveClaim;

// --------- Dashboard ----------
function renderDashboard(){
  if(!currentUser) return;

  const pub = getPublicIssues();

  stTotal.innerText = pub.length;
  stPending.innerText = pub.filter(i => !["Resolved","Closed"].includes(i.status)).length;
  stResolved.innerText = pub.filter(i => ["Resolved","Closed"].includes(i.status)).length;
  stEmergency.innerText = pub.filter(i => i.priority === "emergency").length;

  // Blocks
  const blockCount = {};
  pub.forEach(i => {
    const key = `${i.hostel} - ${i.block}`;
    blockCount[key] = (blockCount[key] || 0) + 1;
  });

  blockStats.innerHTML = "";
  Object.keys(blockCount)
    .sort((a,b)=>blockCount[b]-blockCount[a])
    .slice(0, 8)
    .forEach(k => {
      const p = document.createElement("div");
      p.className = "pill";
      p.innerText = `${k}: ${blockCount[k]}`;
      blockStats.appendChild(p);
    });

  renderCharts(pub);
}

function renderCharts(pub){
  const catMap = {};
  const statusMap = {};

  pub.forEach(i => {
    catMap[i.category] = (catMap[i.category] || 0) + 1;
    statusMap[i.status] = (statusMap[i.status] || 0) + 1;
  });

  const catLabels = Object.keys(catMap);
  const catData = Object.values(catMap);

  const statusLabels = ["Reported","Assigned","In Progress","Resolved","Closed"];
  const statusData = statusLabels.map(s => statusMap[s] || 0);

  const ctx1 = document.getElementById("categoryChart");
  const ctx2 = document.getElementById("statusChart");

  if(categoryChart) categoryChart.destroy();
  if(statusChart) statusChart.destroy();

  categoryChart = new Chart(ctx1, {
    type: "doughnut",
    data: {
      labels: catLabels.map(c => `${getIcon(c)} ${c}`),
      datasets: [{ data: catData }]
    },
    options: { responsive: true }
  });

  statusChart = new Chart(ctx2, {
    type: "bar",
    data: {
      labels: statusLabels,
      datasets: [{ data: statusData }]
    },
    options: {
      responsive: true,
      scales: { y: { beginAtZero: true } }
    }
  });
}

// --------- Export ----------
exportBtn.addEventListener("click", () => {
  downloadJSON("HostelPulse_Issues.json", issues);
  toast("📥 Exported issues JSON!");
});

// --------- Settings functions ----------
function clearAllData(){
  localStorage.removeItem(KEYS.issues);
  localStorage.removeItem(KEYS.announcements);
  localStorage.removeItem(KEYS.lostFound);

  issues = [];
  announcements = [];
  lostFound = [];

  saveAll();
  toast("🧹 Data cleared!");
  renderAll();
}

function resetToDefault(){
  localStorage.clear();
  users = defaultUsers;
  issues = [];
  announcements = [];
  lostFound = [];
  currentUser = null;
  toast("♻ Reset completed. Refreshing...");
  setTimeout(()=>location.reload(), 700);
}

window.clearAllData = clearAllData;
window.resetToDefault = resetToDefault;

// --------- Demo Data ----------
function seedDemoData(){
  if(issues.length > 0){
    toast("⚠ Demo data already exists.");
    return;
  }

  const demo = [
    {
      category:"plumbing", priority:"high", desc:"Water leakage near washroom tap.",
      hostel:"Girls Hostel", block:"A", room:"205"
    },
    {
      category:"internet", priority:"emergency", desc:"WiFi not working on 2nd floor since morning.",
      hostel:"Girls Hostel", block:"A", room:"201"
    },
    {
      category:"cleanliness", priority:"medium", desc:"Dustbins not cleared from corridor.",
      hostel:"Boys Hostel", block:"B", room:"110"
    },
    {
      category:"electrical", priority:"high", desc:"Tube light flickering in study room.",
      hostel:"Girls Hostel", block:"C", room:"305"
    }
  ];

  demo.forEach(d => {
    issues.push({
      id: Date.now() + Math.floor(Math.random()*9999),
      reporter: "pari",
      reporters:["pari"],
      hostel:d.hostel,
      block:d.block,
      room:d.room,
      category:d.category,
      priority:d.priority,
      description:d.desc,
      visibility:"public",
      preferredTime:"Anytime",
      status:"Reported",
      assignedTo:"",
      remarks:"",
      timeline:[{status:"Reported", time: Date.now()}],
      reactions:{like:0, urgent:0, support:0},
      comments:[],
      mediaUrl:null
    });
  });

  announcements.unshift({
    id: Date.now(),
    title: "Water Tank Cleaning",
    msg: "Water will be unavailable from 2 PM - 4 PM today due to tank cleaning.",
    hostel:"Girls Hostel",
    block:"all",
    role:"all",
    time: Date.now()
  });

  saveAll();
  toast("✅ Demo data added!");
  renderAll();
}

window.seedDemoData = seedDemoData;

// --------- Render All ----------
function renderAll(){
  renderDashboard();
  renderIssues();
  renderMyIssues();
  renderAnnouncements();
  renderLostFound();
}

// --------- Boot ----------
function boot(){
  loadMode();

  const session = getSession();
  if(session){
    currentUser = session;
    loginScreen.classList.remove("active");
    appScreen.classList.add("active");

    userChip.innerText = `${currentUser.username.toUpperCase()} (${currentUser.role.toUpperCase()})`;

    if(currentUser.role === "management"){
      annForm.classList.remove("hidden");
    }else{
      annForm.classList.add("hidden");
    }

    showTab("dashboardTab");
    toast("✅ Session restored!");
  }else{
    logoutBtn.style.display = "none";
  }

  // When logged in, show logout button
  const checkLogoutUI = setInterval(()=>{
    if(currentUser){
      logoutBtn.style.display = "inline-block";
      clearInterval(checkLogoutUI);
    }
  }, 300);
}

boot();
