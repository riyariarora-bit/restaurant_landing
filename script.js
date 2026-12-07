const timeMain = document.querySelector("#timeMain");
const secondsText = document.querySelector("#seconds");
const periodText = document.querySelector("#period");
const dateText = document.querySelector("#dateText");
const timezoneName = document.querySelector("#timezoneName");
const utcOffset = document.querySelector("#utcOffset");
const ringProgress = document.querySelector("#ringProgress");
const formatToggle = document.querySelector("#formatToggle");
const formatLabel = document.querySelector("#formatLabel");
const clockScreen = document.querySelector("#clockScreen");
const secondaryScreen = document.querySelector("#secondaryScreen");
const sectionLabel = document.querySelector("#sectionLabel");
let use24Hour = false;
let currentView = "clock";
const alarms = [];
const alarmFires = new Set();
let timerDeadline = null;
let timerRemaining = 0;
let timerInterval = null;
let timerFinished = false;
const worldClocks = [
  { city: "London", zone: "Europe/London" },
  { city: "New York", zone: "America/New_York" },
  { city: "Tokyo", zone: "Asia/Tokyo" }
];
const availableZones = [
  { city: "Los Angeles", zone: "America/Los_Angeles" },
  { city: "Dubai", zone: "Asia/Dubai" },
  { city: "Singapore", zone: "Asia/Singapore" },
  { city: "Sydney", zone: "Australia/Sydney" }
];
const viewTitles = {
  clock: ["YOUR LOCAL TIME", null],
  alarm: ["WAKE UP ON TIME", "Alarms"],
  timer: ["COUNT DOWN TO ANYTHING", "Timer"],
  world: ["TIME AROUND THE WORLD", "World Clock"],
  settings: ["MAKE IT YOURS", "Settings"]
};

const tickGroup = document.querySelector("#tickMarks");
for (let i = 0; i < 60; i += 1) {
  const angle = i * 6 * Math.PI / 180;
  const innerRadius = i % 5 === 0 ? 257 : 264;
  const outerRadius = 276;
  const x1 = 310 + Math.sin(angle) * innerRadius;
  const y1 = 310 - Math.cos(angle) * innerRadius;
  const x2 = 310 + Math.sin(angle) * outerRadius;
  const y2 = 310 - Math.cos(angle) * outerRadius;
  const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
  line.setAttribute("x1", x1);
  line.setAttribute("y1", y1);
  line.setAttribute("x2", x2);
  line.setAttribute("y2", y2);
  if (i % 5 === 0) line.setAttribute("class", "major");
  tickGroup.appendChild(line);
}

function updateClock() {
  const now = new Date();
  let hours = now.getHours();
  const minutes = now.getMinutes();
  const seconds = now.getSeconds();

  periodText.textContent = hours >= 12 ? "PM" : "AM";
  if (!use24Hour) hours = hours % 12 || 12;

  timeMain.textContent = `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
  secondsText.textContent = String(seconds).padStart(2, "0");

  dateText.textContent = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric"
  }).format(now).toUpperCase();

  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (currentView === "clock") timezoneName.textContent = zone ? zone.replace(/_/g, " ") : "Local Time";

  const offsetMinutes = -now.getTimezoneOffset();
  const sign = offsetMinutes >= 0 ? "+" : "-";
  const absOffset = Math.abs(offsetMinutes);
  utcOffset.textContent = `UTC ${sign}${String(Math.floor(absOffset / 60)).padStart(2, "0")}:${String(absOffset % 60).padStart(2, "0")}`;

  const circumference = 2 * Math.PI * 286;
  ringProgress.style.strokeDasharray = `${circumference}`;
  ringProgress.style.strokeDashoffset = `${circumference * (1 - seconds / 60)}`;

  periodText.style.display = use24Hour ? "none" : "grid";
  formatLabel.textContent = use24Hour ? "24H" : "12H";
}

function setTimeFormat(is24Hour) {
  use24Hour = is24Hour;
  updateClock();
}

formatToggle.addEventListener("click", () => {
  use24Hour = !use24Hour;
  updateClock();
});

function openView(view) {
  if (!viewTitles[view]) return;
  currentView = view;
  const [label, title] = viewTitles[view];
  sectionLabel.textContent = label;
  timezoneName.textContent = title || Intl.DateTimeFormat().resolvedOptions().timeZone.replace(/_/g, " ");
  clockScreen.hidden = view !== "clock";
  secondaryScreen.hidden = view === "clock";
  formatToggle.hidden = view !== "clock";
  document.querySelectorAll(".nav-item").forEach(button => {
    const active = button.dataset.view === view;
    button.classList.toggle("active", active);
    if (active) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  });
  const settingsButton = document.querySelector(".settings");
  settingsButton.classList.toggle("active", view === "settings");
  settingsButton.setAttribute("aria-pressed", String(view === "settings"));

  if (view === "alarm") renderAlarmView();
  if (view === "timer") renderTimerView();
  if (view === "world") renderWorldView();
  if (view === "settings") renderSettingsView();
}

document.querySelectorAll("[data-view]").forEach(button => {
  button.addEventListener("click", () => openView(button.dataset.view));
});

function renderAlarmView() {
  secondaryScreen.innerHTML = `
    <div class="tool-card">
      <h2>Set an alarm</h2>
      <p>Add an alarm for your local time. Keep this page open for it to ring.</p>
      <form class="tool-form" id="alarmForm">
        <label>Time<input id="alarmTime" type="time" required></label>
        <label>Label<input id="alarmName" type="text" maxlength="32" placeholder="Alarm"></label>
        <button class="action-button primary" type="submit">Add alarm</button>
      </form>
      <div class="item-list" id="alarmList"></div>
      <p class="status-message" id="alarmStatus" role="status"></p>
    </div>`;
  drawAlarms();
  document.querySelector("#alarmForm").addEventListener("submit", event => {
    event.preventDefault();
    const time = document.querySelector("#alarmTime").value;
    if (!time) return;
    alarms.push({
      id: `${Date.now()}-${Math.random()}`,
      time,
      label: document.querySelector("#alarmName").value.trim() || "Alarm",
      enabled: true
    });
    document.querySelector("#alarmForm").reset();
    drawAlarms();
  });
  document.querySelector("#alarmList").addEventListener("click", event => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    const alarm = alarms.find(item => item.id === button.dataset.id);
    if (!alarm) return;
    if (button.dataset.action === "toggle") alarm.enabled = !alarm.enabled;
    if (button.dataset.action === "delete") alarms.splice(alarms.indexOf(alarm), 1);
    drawAlarms();
  });
}

function drawAlarms() {
  const list = document.querySelector("#alarmList");
  if (!list) return;
  list.replaceChildren();
  if (alarms.length === 0) {
    const empty = document.createElement("p");
    empty.textContent = "No alarms set yet.";
    list.appendChild(empty);
    return;
  }
  alarms.forEach(alarm => {
    const row = document.createElement("div");
    row.className = "list-item";
    const info = document.createElement("div");
    const time = document.createElement("strong");
    time.textContent = alarm.time;
    const label = document.createElement("small");
    label.textContent = alarm.label;
    info.append(time, label);
    const actions = document.createElement("div");
    actions.className = "list-actions";
    actions.append(
      makeButton(alarm.enabled ? "On" : "Off", "toggle", alarm.id),
      makeButton("Remove", "delete", alarm.id)
    );
    row.append(info, actions);
    list.appendChild(row);
  });
}

function makeButton(text, action, id) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "small-button";
  button.dataset.action = action;
  button.dataset.id = id;
  button.textContent = text;
  return button;
}

function renderTimerView() {
  secondaryScreen.innerHTML = `
    <div class="tool-card">
      <h2>Focus timer</h2>
      <p>Choose a duration, then start the countdown.</p>
      <form class="tool-form" id="timerForm">
        <label>Minutes<input id="timerMinutes" type="number" min="0" max="5999" value="5" required></label>
        <label>Seconds<input id="timerSeconds" type="number" min="0" max="59" value="0" required></label>
        <button class="action-button" type="submit">Set duration</button>
      </form>
      <div class="timer-display" id="timerDisplay" aria-live="polite">05:00</div>
      <div class="timer-actions">
        <button class="action-button primary" id="timerStart" type="button">Start</button>
        <button class="action-button" id="timerReset" type="button">Reset</button>
      </div>
      <p class="status-message" id="timerStatus" role="status"></p>
    </div>`;
  updateTimerDisplay();
  document.querySelector("#timerStatus").textContent = timerFinished ? "Time is up!" : "";
  document.querySelector("#timerForm").addEventListener("submit", event => {
    event.preventDefault();
    pauseTimer();
    const minutes = Number(document.querySelector("#timerMinutes").value);
    const seconds = Number(document.querySelector("#timerSeconds").value);
    timerRemaining = (minutes * 60 + seconds) * 1000;
    timerFinished = false;
    updateTimerDisplay();
    document.querySelector("#timerStatus").textContent = "";
    document.querySelector("#timerStart").textContent = "Start";
  });
  document.querySelector("#timerStart").addEventListener("click", () => {
    if (timerDeadline) {
      pauseTimer();
      document.querySelector("#timerStart").textContent = "Resume";
      return;
    }
    if (timerRemaining <= 0) return;
    timerFinished = false;
    timerDeadline = Date.now() + timerRemaining;
    document.querySelector("#timerStart").textContent = "Pause";
    document.querySelector("#timerStatus").textContent = "";
    if (!timerInterval) timerInterval = setInterval(tickTimer, 200);
    tickTimer();
  });
  document.querySelector("#timerReset").addEventListener("click", () => {
    pauseTimer();
    const minutes = Number(document.querySelector("#timerMinutes").value) || 0;
    const seconds = Number(document.querySelector("#timerSeconds").value) || 0;
    timerRemaining = (minutes * 60 + seconds) * 1000;
    timerFinished = false;
    updateTimerDisplay();
    document.querySelector("#timerStart").textContent = "Start";
    document.querySelector("#timerStatus").textContent = "";
  });
}

function pauseTimer() {
  if (timerDeadline) timerRemaining = Math.max(0, timerDeadline - Date.now());
  timerDeadline = null;
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

function tickTimer() {
  if (!timerDeadline) return;
  timerRemaining = Math.max(0, timerDeadline - Date.now());
  updateTimerDisplay();
  if (timerRemaining === 0) {
    timerDeadline = null;
    timerFinished = true;
    clearInterval(timerInterval);
    timerInterval = null;
    const startButton = document.querySelector("#timerStart");
    const status = document.querySelector("#timerStatus");
    if (startButton) startButton.textContent = "Start";
    if (status) status.textContent = "Time is up!";
  }
}

function updateTimerDisplay() {
  const display = document.querySelector("#timerDisplay");
  if (!display) return;
  const totalSeconds = Math.ceil(timerRemaining / 1000);
  display.textContent = `${String(Math.floor(totalSeconds / 60)).padStart(2, "0")}:${String(totalSeconds % 60).padStart(2, "0")}`;
}

function renderWorldView() {
  const options = availableZones.map(({ city, zone }) => `<option value="${zone}">${city}</option>`).join("");
  secondaryScreen.innerHTML = `
    <div class="tool-card">
      <h2>World clock</h2>
      <p>See the current time in a few cities around the world.</p>
      <form class="tool-form" id="worldForm">
        <label>Add a city<select id="worldCity">${options}</select></label>
        <button class="action-button primary" type="submit">Add city</button>
      </form>
      <div class="item-list world-list" id="worldList"></div>
    </div>`;
  drawWorldClocks();
  document.querySelector("#worldForm").addEventListener("submit", event => {
    event.preventDefault();
    const zone = document.querySelector("#worldCity").value;
    const city = availableZones.find(item => item.zone === zone);
    if (city && !worldClocks.some(item => item.zone === zone)) worldClocks.push(city);
    drawWorldClocks();
  });
  document.querySelector("#worldList").addEventListener("click", event => {
    const button = event.target.closest("button[data-action='remove-city']");
    if (!button) return;
    const index = worldClocks.findIndex(item => item.zone === button.dataset.zone);
    if (index >= 0) worldClocks.splice(index, 1);
    drawWorldClocks();
  });
}

function drawWorldClocks() {
  const list = document.querySelector("#worldList");
  if (!list) return;
  list.replaceChildren();
  if (worldClocks.length === 0) {
    const empty = document.createElement("p");
    empty.textContent = "Add a city to see its local time.";
    list.appendChild(empty);
  }
  worldClocks.forEach(({ city, zone }) => {
    const row = document.createElement("div");
    row.className = "list-item";
    const info = document.createElement("div");
    const name = document.createElement("strong");
    name.textContent = city;
    const offset = document.createElement("small");
    offset.dataset.offsetZone = zone;
    info.append(name, offset);
    const actions = document.createElement("div");
    actions.className = "list-actions";
    const time = document.createElement("strong");
    time.className = "world-time";
    time.dataset.timeZone = zone;
    actions.append(time, makeButton("Remove", "remove-city", zone));
    row.append(info, actions);
    list.appendChild(row);
  });
  updateWorldTimes();
}

function updateWorldTimes() {
  document.querySelectorAll("[data-time-zone]").forEach(element => {
    element.textContent = new Intl.DateTimeFormat("en-US", {
      timeZone: element.dataset.timeZone,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: !use24Hour
    }).format(new Date());
  });
  document.querySelectorAll("[data-offset-zone]").forEach(element => {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: element.dataset.offsetZone,
      timeZoneName: "shortOffset"
    }).formatToParts(new Date());
    element.textContent = parts.find(part => part.type === "timeZoneName").value;
  });
}

function renderSettingsView() {
  secondaryScreen.innerHTML = `
    <div class="tool-card">
      <h2>Clock preferences</h2>
      <p>Choose how time is displayed across the clock.</p>
      <div class="setting-row">
        <div><strong>Time format</strong><p>Choose a 12-hour or 24-hour clock.</p></div>
        <div class="format-options">
          <button type="button" class="format-choice" data-format="12">12 hour</button>
          <button type="button" class="format-choice" data-format="24">24 hour</button>
        </div>
      </div>
      <div class="setting-row">
        <div><strong>Time zone</strong><p>Uses your device's local time zone.</p></div>
        <strong>${Intl.DateTimeFormat().resolvedOptions().timeZone.replace(/_/g, " ")}</strong>
      </div>
    </div>`;
  updateFormatChoices();
  secondaryScreen.querySelectorAll("[data-format]").forEach(button => {
    button.addEventListener("click", () => {
      setTimeFormat(button.dataset.format === "24");
      updateFormatChoices();
    });
  });
}

function updateFormatChoices() {
  secondaryScreen.querySelectorAll("[data-format]").forEach(button => {
    const selected = (button.dataset.format === "24") === use24Hour;
    button.classList.toggle("selected", selected);
    button.setAttribute("aria-pressed", String(selected));
  });
}

function checkAlarms() {
  const now = new Date();
  const time = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  alarms.forEach(alarm => {
    const key = `${alarm.id}-${now.toDateString()}`;
    if (!alarm.enabled || alarm.time !== time || alarmFires.has(key)) return;
    alarmFires.add(key);
    if (currentView === "alarm") {
      document.querySelector("#alarmStatus").textContent = `${alarm.label} is ringing!`;
    }
  });
}

updateClock();
setInterval(() => {
  updateClock();
  checkAlarms();
  updateWorldTimes();
}, 1000);
