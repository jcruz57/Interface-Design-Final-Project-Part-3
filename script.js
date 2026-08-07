document.addEventListener("DOMContentLoaded", () => {
  const current = document.body.dataset.page;
  document.querySelectorAll(".nav a").forEach(a => a.classList.toggle("active", a.dataset.page === current));

  const savedContrast = localStorage.getItem("mav-high-contrast") === "true";
  const savedMotion = localStorage.getItem("mav-reduce-motion") === "true";
  const savedScale = localStorage.getItem("mav-font-scale") || "1";
  document.body.classList.toggle("high-contrast", savedContrast);
  document.body.classList.toggle("reduce-motion", savedMotion);
  document.documentElement.style.setProperty("--font-scale", savedScale);

  const quickContrast = document.getElementById("contrastQuick");
  if (quickContrast) quickContrast.addEventListener("click", () => {
    document.body.classList.toggle("high-contrast");
    localStorage.setItem("mav-high-contrast", document.body.classList.contains("high-contrast"));
  });

  const increaseText = document.getElementById("increaseText");
  if (increaseText) increaseText.addEventListener("click", () => {
    let currentScale = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--font-scale")) || 1;
    currentScale = currentScale >= 1.25 ? 1 : +(currentScale + .1).toFixed(2);
    document.documentElement.style.setProperty("--font-scale", currentScale);
    localStorage.setItem("mav-font-scale", currentScale);
  });

  const bindSearch = (inputId, selector) => {
    const input = document.getElementById(inputId);
    if (!input) return;
    input.addEventListener("input", () => {
      const q = input.value.trim().toLowerCase();
      document.querySelectorAll(selector).forEach(item => {
        item.style.display = (item.dataset.search || item.innerText).toLowerCase().includes(q) ? "" : "none";
      });
    });
  };
  bindSearch("homeSearch", "#homeMessageList .message");
  bindSearch("messageSearch", "#messageList .message");
  bindSearch("announcementSearch", "#announcementList .feed-item");

  const clearBtn = document.getElementById("clearNotifications");
  if (clearBtn) clearBtn.addEventListener("click", () => {
    document.getElementById("notificationList").innerHTML = '<div class="empty">You’re all caught up. No notifications right now.</div>';
  });

  const wireReminder = btn => btn.addEventListener("click", () => {
    const item = btn.closest(".reminder");
    item.classList.toggle("done");
    btn.textContent = item.classList.contains("done") ? "✓" : "";
  });
  document.querySelectorAll(".reminder-check").forEach(wireReminder);

  const modal = document.getElementById("reminderModal");
  const open = document.getElementById("openReminderModal");
  const close = document.getElementById("closeReminderModal");
  if (open) open.addEventListener("click", () => { modal.classList.add("show"); document.getElementById("reminderTitle").focus(); });
  if (close) close.addEventListener("click", () => { modal.classList.remove("show"); open.focus(); });
  if (modal) modal.addEventListener("click", e => { if (e.target === modal) modal.classList.remove("show"); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && modal?.classList.contains("show")) modal.classList.remove("show"); });

  const save = document.getElementById("saveReminder");
  if (save) save.addEventListener("click", () => {
    const title = document.getElementById("reminderTitle").value.trim();
    const when = document.getElementById("reminderWhen").value;
    const category = document.getElementById("reminderCategory").value;
    if (!title) return;
    const pretty = when ? new Date(when).toLocaleString([], {dateStyle:"medium", timeStyle:"short"}) : "No date";
    const item = document.createElement("div");
    item.className = "reminder";
    item.innerHTML = `<button class="reminder-check" aria-label="Mark reminder complete"></button>
      <div class="reminder-content"><strong>${escapeHtml(title)}</strong><span>${pretty} · ${escapeHtml(category)}</span></div>
      <span class="badge">New</span>`;
    wireReminder(item.querySelector(".reminder-check"));
    document.getElementById("reminderList").prepend(item);
    document.getElementById("reminderTitle").value = "";
    document.getElementById("reminderWhen").value = "";
    modal.classList.remove("show");
  });

  const panel = document.getElementById("settingsPanel");
  const panels = {
    general:`<div class="section-heading"><div><h3>General</h3><p>Choose how the dashboard is organized.</p></div></div>
      <div class="setting-row"><div><strong>Group messages by course</strong><small>Keep communication from different platforms together under the same course.</small></div><button class="toggle on" aria-label="Toggle group messages by course"></button></div>
      <div class="setting-row"><div><strong>Show priority items first</strong><small>Bring deadline changes and important announcements to the top.</small></div><button class="toggle on" aria-label="Toggle priority items first"></button></div>`,
    accounts:`<div class="section-heading"><div><h3>Manage Accounts</h3><p>Control the university services represented in this prototype.</p></div></div>
      <div class="setting-row"><div><strong>Canvas</strong><small>Course announcements, assignments, and discussions.</small></div><button class="btn danger">Disconnect</button></div>
      <div class="setting-row"><div><strong>Outlook</strong><small>Email from faculty, advisors, and departments.</small></div><button class="btn danger">Disconnect</button></div>
      <div class="setting-row"><div><strong>Microsoft Teams</strong><small>Class, office hour, and group project communication.</small></div><button class="btn danger">Disconnect</button></div>`,
    language:`<div class="section-heading"><div><h3>Languages</h3><p>Choose the interface language.</p></div></div>
      <div class="setting-row"><div><strong>Display language</strong><small>The dashboard interface will use this language.</small></div><select class="form-select"><option>English</option><option>Spanish</option></select></div>`,
    notifications:`<div class="section-heading"><div><h3>Notifications</h3><p>Choose which items receive priority alerts.</p></div></div>
      <div class="setting-row"><div><strong>Assignment changes</strong><small>Alert me when due dates or assignment instructions change.</small></div><button class="toggle on" aria-label="Toggle assignment change alerts"></button></div>
      <div class="setting-row"><div><strong>Professor announcements</strong><small>Prioritize course announcements from instructors.</small></div><button class="toggle on" aria-label="Toggle professor announcements"></button></div>
      <div class="setting-row"><div><strong>Meeting reminders</strong><small>Notify me before advising, office hour, and Teams meetings.</small></div><button class="toggle on" aria-label="Toggle meeting reminders"></button></div>`,
    accessibility:`<div class="section-heading"><div><h3>Accessibility</h3><p>Make the interface easier to use with low vision, keyboard navigation, and assistive technology.</p></div></div>
      <div class="setting-row"><div><strong>High contrast mode</strong><small>Increase contrast between text, controls, and backgrounds.</small></div><button id="contrastToggle" class="toggle ${document.body.classList.contains("high-contrast")?"on":""}" aria-label="Toggle high contrast mode"></button></div>
      <div class="setting-row"><div><strong>Larger text</strong><small>Cycle through larger text sizes without changing browser zoom.</small></div><button id="textSizeButton" class="btn">Increase text</button></div>
      <div class="setting-row"><div><strong>Reduce motion</strong><small>Turn off movement and transitions throughout the dashboard.</small></div><button id="motionToggle" class="toggle ${document.body.classList.contains("reduce-motion")?"on":""}" aria-label="Toggle reduced motion"></button></div>
      <div class="setting-row"><div><strong>Keyboard navigation</strong><small>All links, buttons, form fields, and menus are designed to be reachable with the Tab key.</small></div><span class="badge success">Enabled</span></div>`,
    logout:`<div class="section-heading"><div><h3>Log Out</h3><p>End the current dashboard session.</p></div></div>
      <div class="setting-row"><div><strong>Prototype sign out</strong><small>This version does not have a real authentication system yet.</small></div><button class="btn danger">Log out</button></div>`
  };

  const wireToggles = () => document.querySelectorAll("#settingsPanel .toggle").forEach(t => {
    t.addEventListener("click", () => t.classList.toggle("on"));
  });

  document.querySelectorAll("[data-settings]").forEach(btn => btn.addEventListener("click", () => {
    document.querySelectorAll("[data-settings]").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    panel.innerHTML = panels[btn.dataset.settings];
    wireToggles();
    const c = document.getElementById("contrastToggle");
    const m = document.getElementById("motionToggle");
    const ts = document.getElementById("textSizeButton");
    if(c) c.addEventListener("click", () => {
      document.body.classList.toggle("high-contrast");
      c.classList.toggle("on", document.body.classList.contains("high-contrast"));
      localStorage.setItem("mav-high-contrast", document.body.classList.contains("high-contrast"));
    });
    if(m) m.addEventListener("click", () => {
      document.body.classList.toggle("reduce-motion");
      m.classList.toggle("on", document.body.classList.contains("reduce-motion"));
      localStorage.setItem("mav-reduce-motion", document.body.classList.contains("reduce-motion"));
    });
    if(ts) ts.addEventListener("click", () => increaseText?.click());
  }));
  wireToggles();
});
function escapeHtml(v){return v.replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[ch]));}
