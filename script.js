const $ = id => document.getElementById(id);

const key = "studyflowV3";

const today = () => new Date().toLocaleDateString("en-CA");

let data = JSON.parse(localStorage.getItem(key)) || {};

data.tasks ||= [];
data.schedules ||= [];
data.exams ||= [];
data.subjects ||= [];
data.challenge ||= [];
data.habits ||= [
    { name: "English", dates: [] },
    { name: "DSA", dates: [] },
    { name: "Exercise", dates: [] }
];
data.revisions ||= [];
data.sessions ||= [];
data.notes ||= [];
data.xp ||= 0;

function save() {
    localStorage.setItem(key, JSON.stringify(data));
}

function awardXP(points) {
    data.xp += points;
    save();
    dashboard();
}

function list(id, items) {
    $(id).replaceChildren(...items);
}

function row(text, buttons = [], done = false) {

    const div = document.createElement("div");
    div.className = "item" + (done ? " done" : "");

    const span = document.createElement("span");
    span.textContent = text;
    div.appendChild(span);

    buttons.forEach(buttonData => {

        const button = document.createElement("button");

        button.textContent = buttonData.label;
        button.onclick = buttonData.action;

        if (buttonData.danger) {
            button.className = "danger";
        }

        div.appendChild(button);
    });

    return div;
}

function removeButton(array, index, render) {
    return {
        label: "Delete",
        danger: true,
        action: () => {
            array.splice(index, 1);
            save();
            render();
        }
    };
}


/* PROFILE */

function showProfile() {

    const profile = data.profile || {};

    $("studentName").value = profile.name || "";
    $("course").value = profile.course || "";
    $("semester").value = profile.semester || "";
    $("target").value = profile.target || 8;

    $("onboarding").classList.remove("hidden");
}

if (!data.profile) showProfile();

$("profileForm").onsubmit = e => {

    e.preventDefault();

    data.profile = {
        name: $("studentName").value,
        course: $("course").value,
        semester: Number($("semester").value),
        target: Number($("target").value)
    };

    save();

    $("onboarding").classList.add("hidden");

    dashboard();
};

$("editProfile").onclick = showProfile;


/* CLOCK */

function updateClock() {

    $("liveClock").textContent =
        new Date().toLocaleTimeString("en-IN");
}

setInterval(updateClock, 1000);
updateClock();

$("date").textContent = new Date().toDateString();


/* THEME */

if (localStorage.getItem("theme") === "dark") {
    document.body.classList.add("dark");
}

$("themeBtn").onclick = () => {

    document.body.classList.toggle("dark");

    localStorage.setItem(
        "theme",
        document.body.classList.contains("dark")
            ? "dark"
            : "light"
    );
};


/* SEARCH */

$("search").oninput = () => {

    const query = $("search").value.toLowerCase();

    document.querySelectorAll("main section").forEach(section => {

        section.style.display =
            section.id.includes(query) ||
            section.textContent.toLowerCase().includes(query)
                ? ""
                : "none";
    });
};


/* DASHBOARD */

function dashboard() {

    const profile = data.profile || {
        name: "Student",
        course: "",
        semester: "",
        target: 8
    };

    const hour = new Date().getHours();

    const greeting = hour < 12
        ? "Good Morning"
        : hour < 17
            ? "Good Afternoon"
            : "Good Evening";

    $("greeting").textContent =
        `${greeting}, ${profile.name}! 👋`;

    $("profileInfo").textContent =
        `${profile.course} | Semester ${profile.semester}`;

    const minutes = data.sessions
        .filter(s => s.date === today())
        .reduce((sum, s) => sum + s.minutes, 0);

    $("todayHours").textContent =
        (minutes / 60).toFixed(1) + "h";

    const percent = Math.min(
        100,
        Math.round(minutes / (profile.target * 60) * 100)
    );

    $("targetPercent").textContent = percent + "%";

    $("targetRing").style.setProperty(
        "--value",
        percent + "%"
    );

    $("doneTasks").textContent =
        data.tasks.filter(t => t.done).length;

    const level = Math.floor(data.xp / 100) + 1;

    $("level").textContent = `Level ${level}`;

    $("xpText").textContent =
        `${data.xp % 100} / 100 XP`;

    $("xpBar").style.width =
        data.xp % 100 + "%";

    const dates = new Set(data.sessions.map(s => s.date));

    let streak = 0;
    let date = new Date();

    if (!dates.has(today())) {
        date.setDate(date.getDate() - 1);
    }

    while (dates.has(date.toLocaleDateString("en-CA"))) {
        streak++;
        date.setDate(date.getDate() - 1);
    }

    $("streak").textContent = streak + " 🔥";

    const future = data.exams
        .filter(exam => exam.date >= today())
        .sort((a, b) => a.date.localeCompare(b.date));

    $("nextExam").textContent =
        future.length ? future[0].name : "No exam";

    renderHeatmap();
    renderBadges(streak);
}


/* TASKS */

$("taskForm").onsubmit = e => {

    e.preventDefault();

    data.tasks.push({
        name: $("taskInput").value,
        priority: $("priority").value,
        done: false,
        rewarded: false
    });

    $("taskInput").value = "";

    save();
    renderTasks();
};

function renderTasks() {

    list("taskList", data.tasks.map((task, i) => {

        return row(`${task.name} — ${task.priority}`, [

            {
                label: task.done ? "Undo" : "Complete",
                action: () => {

                    task.done = !task.done;

                    if (task.done && !task.rewarded) {
                        task.rewarded = true;
                        awardXP(10);
                    }

                    save();
                    renderTasks();
                }
            },

            removeButton(data.tasks, i, renderTasks)

        ], task.done);
    }));

    dashboard();
}


/* TIMETABLE */

const days = [
    "Monday", "Tuesday", "Wednesday",
    "Thursday", "Friday", "Saturday", "Sunday"
];

$("scheduleForm").onsubmit = e => {

    e.preventDefault();

    data.schedules.push({
        day: $("day").value,
        subject: $("scheduleSubject").value,
        time: $("scheduleTime").value
    });

    $("scheduleSubject").value = "";
    $("scheduleTime").value = "";

    save();
    renderSchedule();
};

function renderSchedule() {

    data.schedules.sort((a, b) =>
        days.indexOf(a.day) - days.indexOf(b.day) ||
        a.time.localeCompare(b.time)
    );

    list("scheduleList", data.schedules.map((s, i) =>

        row(`${s.day} | ${s.time} | ${s.subject}`, [

            {
                label: "Edit",
                action: () => {

                    const subject = prompt("Subject:", s.subject);
                    const time = prompt("Time (HH:MM):", s.time);

                    if (!subject || !/^\d{2}:\d{2}$/.test(time || "")) {
                        return;
                    }

                    s.subject = subject;
                    s.time = time;

                    save();
                    renderSchedule();
                }
            },

            removeButton(data.schedules, i, renderSchedule)

        ])
    ));
}


/* EXAMS */

$("examForm").onsubmit = e => {

    e.preventDefault();

    data.exams.push({
        name: $("examName").value,
        date: $("examDate").value
    });

    $("examName").value = "";
    $("examDate").value = "";

    save();
    renderExams();
};

function renderExams() {

    list("examList", data.exams.map((exam, i) => {

        const days = Math.ceil(
            (new Date(exam.date) - new Date(today())) / 86400000
        );

        const status = days > 0
            ? `${days} days remaining`
            : days === 0
                ? "Today!"
                : "Completed";

        return row(`${exam.name} — ${status}`, [
            removeButton(data.exams, i, renderExams)
        ]);
    }));

    dashboard();
}


/* SYLLABUS */

$("subjectForm").onsubmit = e => {

    e.preventDefault();

    data.subjects.push({
        name: $("subjectName").value,
        topics: []
    });

    $("subjectName").value = "";

    save();
    renderSubjects();
};

function renderSubjects() {

    const elements = data.subjects.map((subject, i) => {

        const container = document.createElement("div");

        const completed = subject.topics.filter(t => t.done).length;

        const percent = subject.topics.length
            ? Math.round(completed / subject.topics.length * 100)
            : 0;

        container.appendChild(
            row(`${subject.name} — ${percent}%`, [

                {
                    label: "+ Topic",
                    action: () => {

                        const name = prompt("Topic name:");

                        if (!name) return;

                        subject.topics.push({
                            name,
                            done: false,
                            rewarded: false
                        });

                        save();
                        renderSubjects();
                    }
                },

                removeButton(data.subjects, i, renderSubjects)
            ])
        );

        const progress = document.createElement("div");
        progress.className = "progress";

        const fill = document.createElement("div");
        fill.style.width = percent + "%";

        progress.appendChild(fill);
        container.appendChild(progress);

        subject.topics.forEach((topic, j) => {

            container.appendChild(
                row(topic.name, [

                    {
                        label: topic.done ? "Undo" : "Complete",
                        action: () => {

                            topic.done = !topic.done;

                            if (topic.done && !topic.rewarded) {
                                topic.rewarded = true;
                                awardXP(20);
                            }

                            save();
                            renderSubjects();
                        }
                    },

                    {
                        label: "Delete",
                        danger: true,
                        action: () => {

                            subject.topics.splice(j, 1);

                            save();
                            renderSubjects();
                        }
                    }

                ], topic.done)
            );
        });

        return container;
    });

    list("subjectList", elements);
    dashboard();
}


/* 50-DAY CHALLENGE */

function renderChallenge() {

    const buttons = [];

    for (let i = 0; i < 50; i++) {

        const button = document.createElement("button");

        button.textContent = i + 1;

        button.classList.toggle(
            "active",
            Boolean(data.challenge[i])
        );

        button.onclick = () => {

            const next = data.challenge.findIndex(value => !value);

            if (data.challenge[i]) {
                data.challenge[i] = false;
            } else if (next === -1 || next === i) {
                data.challenge[i] = true;
                awardXP(20);
            } else {
                alert("Complete previous days first.");
            }

            save();
            renderChallenge();
        };

        buttons.push(button);
    }

    list("challengeGrid", buttons);

    const completed = data.challenge.filter(Boolean).length;

    $("challengeText").textContent =
        `${completed} / 50 days completed`;

    $("challengeBar").style.width =
        completed * 2 + "%";
}


/* HABITS */

$("habitForm").onsubmit = e => {

    e.preventDefault();

    data.habits.push({
        name: $("habitInput").value,
        dates: []
    });

    $("habitInput").value = "";

    save();
    renderHabits();
};

function renderHabits() {

    list("habitList", data.habits.map((habit, i) => {

        const checked = habit.dates.includes(today());

        return row(habit.name, [

            {
                label: checked ? "Completed ✓" : "Complete",
                action: () => {

                    if (checked) {
                        habit.dates = habit.dates.filter(
                            date => date !== today()
                        );
                    } else {
                        habit.dates.push(today());
                        awardXP(5);
                    }

                    save();
                    renderHabits();
                }
            },

            removeButton(data.habits, i, renderHabits)

        ], checked);
    }));
}


/* SPACED REVISION */

const revisionDays = [1, 3, 7, 15, 30];

$("revisionForm").onsubmit = e => {

    e.preventDefault();

    data.revisions.push({
        topic: $("revisionTopic").value,
        start: today(),
        completed: [],
        rewarded: []
    });

    $("revisionTopic").value = "";

    save();
    renderRevisions();
};

function renderRevisions() {

    list("revisionList", data.revisions.map((revision, i) => {

        const next = revisionDays.findIndex(
            (_, index) => !revision.completed[index]
        );

        let status = "All revisions complete";

        if (next !== -1) {

            const date = new Date(revision.start);

            date.setDate(
                date.getDate() + revisionDays[next]
            );

            status = `Next revision: ${date.toLocaleDateString()}`;
        }

        const buttons = revisionDays.map((days, j) => ({

            label: `R${j + 1}${revision.completed[j] ? " ✓" : ""}`,

            action: () => {

                revision.completed[j] = !revision.completed[j];

                if (
                    revision.completed[j] &&
                    !revision.rewarded[j]
                ) {
                    revision.rewarded[j] = true;
                    awardXP(15);
                }

                save();
                renderRevisions();
            }
        }));

        buttons.push(
            removeButton(data.revisions, i, renderRevisions)
        );

        return row(`${revision.topic} — ${status}`, buttons);
    }));
}


/* STUDY SESSIONS */

function addSession(subject, minutes) {

    data.sessions.push({
        subject,
        minutes,
        date: today()
    });

    save();
    dashboard();
    renderCharts();
}

$("sessionForm").onsubmit = e => {

    e.preventDefault();

    addSession(
        $("sessionSubject").value,
        Number($("sessionMinutes").value)
    );

    $("sessionSubject").value = "";
    $("sessionMinutes").value = "";
};


/* FOCUS TIMER */

let duration = 25 * 60;
let remaining = duration;
let endTime = 0;
let timer = null;

function updateTimer() {

    const minutes = Math.floor(remaining / 60);
    const seconds = remaining % 60;

    $("timer").textContent =
        String(minutes).padStart(2, "0") +
        ":" +
        String(seconds).padStart(2, "0");
}

$("timerForm").onsubmit = e => {

    e.preventDefault();

    pauseTimer();

    duration = Number($("duration").value) * 60;
    remaining = duration;

    updateTimer();
};

function startTimer() {

    if (timer || remaining <= 0) return;

    endTime = Date.now() + remaining * 1000;

    timer = setInterval(() => {

        remaining = Math.max(
            0,
            Math.ceil((endTime - Date.now()) / 1000)
        );

        updateTimer();

        if (remaining === 0) {

            pauseTimer();

            addSession(
                $("focusSubject").value || "Focus Session",
                duration / 60
            );

            awardXP(25);

            alert("Focus session complete! 🎉");
        }

    }, 250);
}

function pauseTimer() {

    if (timer) {

        remaining = Math.max(
            0,
            Math.ceil((endTime - Date.now()) / 1000)
        );

        clearInterval(timer);
        timer = null;

        updateTimer();
    }
}

function resetTimer() {

    pauseTimer();

    remaining = duration;

    updateTimer();
}

$("startBtn").onclick = startTimer;
$("pauseBtn").onclick = pauseTimer;
$("resetBtn").onclick = resetTimer;

$("fullscreenBtn").onclick = () => {

    if (document.fullscreenElement) {
        document.exitFullscreen();
    } else {
        $("focus").requestFullscreen();
    }
};


/* HEATMAP */

function renderHeatmap() {

    const cells = [];

    for (let i = 83; i >= 0; i--) {

        const date = new Date();

        date.setDate(date.getDate() - i);

        const key = date.toLocaleDateString("en-CA");

        const minutes = data.sessions
            .filter(session => session.date === key)
            .reduce((sum, session) => sum + session.minutes, 0);

        const cell = document.createElement("div");

        const level = minutes === 0
            ? ""
            : minutes < 60
                ? "l1"
                : minutes < 120
                    ? "l2"
                    : minutes < 240
                        ? "l3"
                        : "l4";

        cell.className = "heat " + level;

        cell.title = `${key}: ${minutes} minutes`;

        cells.push(cell);
    }

    list("heatmap", cells);
}


/* ANALYTICS */

let subjectChart;
let weeklyChart;

function renderCharts() {

    if (typeof Chart === "undefined") return;

    const subjects = {};
    const weekly = {};

    data.sessions.forEach(session => {

        subjects[session.subject] =
            (subjects[session.subject] || 0) +
            session.minutes;

        weekly[session.date] =
            (weekly[session.date] || 0) +
            session.minutes;
    });

    if (subjectChart) subjectChart.destroy();
    if (weeklyChart) weeklyChart.destroy();

    subjectChart = new Chart($("subjectChart"), {

        type: "doughnut",

        data: {
            labels: Object.keys(subjects),
            datasets: [{
                data: Object.values(subjects),
                backgroundColor: [
                    "#7c3aed", "#a78bfa",
                    "#22c55e", "#f59e0b",
                    "#3b82f6", "#ec4899"
                ]
            }]
        }
    });

    weeklyChart = new Chart($("weeklyChart"), {

        type: "bar",

        data: {
            labels: Object.keys(weekly).sort(),
            datasets: [{
                label: "Study Minutes",
                data: Object.keys(weekly)
                    .sort()
                    .map(date => weekly[date]),
                backgroundColor: "#7c3aed"
            }]
        }
    });
}


/* ACHIEVEMENTS */

function renderBadges(streak) {

    const totalMinutes = data.sessions.reduce(
        (sum, session) => sum + session.minutes,
        0
    );

    const allTopics = data.subjects.flatMap(
        subject => subject.topics
    );

    const badges = [

        {
            name: "🌟 First Step",
            unlocked: data.tasks.some(task => task.done)
        },

        {
            name: "🔥 Consistency King",
            unlocked: streak >= 7
        },

        {
            name: "🎯 Deep Focus",
            unlocked: totalMinutes >= 600
        },

        {
            name: "📚 Syllabus Master",
            unlocked: allTopics.length > 0 &&
                allTopics.every(topic => topic.done)
        },

        {
            name: "🏆 Unstoppable",
            unlocked: data.challenge.filter(Boolean).length === 50
        }
    ];

    const elements = badges.map(badge => {

        const div = document.createElement("div");

        div.className =
            "badge" + (badge.unlocked ? "" : " locked");

        div.textContent =
            badge.name +
            (badge.unlocked ? " — Unlocked" : " — Locked");

        return div;
    });

    list("badgeList", elements);
}


/* NOTES */

$("noteForm").onsubmit = e => {

    e.preventDefault();

    data.notes.push({
        title: $("noteTitle").value,
        content: $("noteContent").value
    });

    $("noteTitle").value = "";
    $("noteContent").value = "";

    save();
    renderNotes();
};

$("noteSearch").oninput = renderNotes;

function renderNotes() {

    const query = $("noteSearch").value.toLowerCase();

    const notes = data.notes
        .map((note, i) => ({ ...note, i }))
        .filter(note =>
            (note.title + note.content)
                .toLowerCase()
                .includes(query)
        );

    list("noteList", notes.map(note =>

        row(`${note.title}: ${note.content}`, [

            removeButton(data.notes, note.i, renderNotes)

        ])
    ));
}


/* STUDY ASSISTANT */

$("chatForm").onsubmit = e => {

    e.preventDefault();

    const question = $("chatInput").value.toLowerCase();

    let answer = "Break your target into smaller tasks.";

    if (question.includes("dsa")) {

        answer = "Practice arrays, recursion and linked lists before advanced topics.";

    } else if (question.includes("exam")) {

        answer = "Prioritize important topics and solve previous-year questions.";

    } else if (question.includes("revision")) {

        answer = "Use the 1, 3, 7, 15 and 30-day revision schedule.";

    } else if (question.includes("focus")) {

        answer = "Start with a 25-minute distraction-free session.";
    }

    const user = document.createElement("p");
    user.textContent = "You: " + $("chatInput").value;

    const reply = document.createElement("p");
    reply.textContent = "Assistant: " + answer;

    $("chatBox").append(user, reply);

    $("chatInput").value = "";
};


/* EXPORT BACKUP */

$("exportBtn").onclick = () => {

    const file = new Blob(
        [JSON.stringify(data, null, 2)],
        { type: "application/json" }
    );

    const url = URL.createObjectURL(file);

    const link = document.createElement("a");

    link.href = url;
    link.download = "studyflow-backup.json";
    link.click();

    URL.revokeObjectURL(url);
};


/* IMPORT BACKUP */

$("importFile").onchange = async e => {

    const file = e.target.files[0];

    if (!file) return;

    try {

        const backup = JSON.parse(await file.text());

        if (!Array.isArray(backup.tasks)) {
            throw new Error("Invalid backup");
        }

        if (!confirm("Replace current data with backup?")) {
            return;
        }

        data = backup;

        save();

        location.reload();

    } catch {

        alert("Invalid backup file.");
    }
};


/* RESET */

$("resetBtnData").onclick = () => {

    if (confirm("Delete all StudyFlow data?")) {

        localStorage.removeItem(key);

        location.reload();
    }
};


/* PWA INSTALL */

let deferredPrompt;

window.addEventListener("beforeinstallprompt", e => {

    e.preventDefault();

    deferredPrompt = e;

    $("installBtn").hidden = false;
});

$("installBtn").onclick = async () => {

    if (!deferredPrompt) return;

    deferredPrompt.prompt();

    await deferredPrompt.userChoice;

    deferredPrompt = null;

    $("installBtn").hidden = true;
};


/* SERVICE WORKER */

if ("serviceWorker" in navigator) {

    window.addEventListener("load", () => {

        navigator.serviceWorker
            .register("./service-worker.js")
            .catch(console.error);
    });
}


/* INITIAL RENDER */

renderTasks();
renderSchedule();
renderExams();
renderSubjects();
renderChallenge();
renderHabits();
renderRevisions();
renderNotes();
renderCharts();
updateTimer();
dashboard();
const darkBtn = document.getElementById("dark-mode-btn");


// Saved dark mode load karo
if (localStorage.getItem("darkMode") === "enabled") {
    document.body.classList.add("dark-mode");
}

if (darkBtn) {
    darkBtn.addEventListener("click", () => {
        document.body.classList.toggle("dark-mode");

        if (document.body.classList.contains("dark-mode")) {
            localStorage.setItem("darkMode", "enabled");
        } else {
            localStorage.setItem("darkMode", "disabled");
        }
    });
}
document.addEventListener("keydown", (event) => {
    const tag = event.target.tagName;

    if (tag === "INPUT" || tag === "TEXTAREA" ||
        event.target.isContentEditable) {
        return;
    }

    if (event.key.toLowerCase() === "d") {
        const darkButton = document.getElementById("dark-mode-btn");

        if (darkButton) {
            darkButton.click();
        }
    }
});