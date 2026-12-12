
const $ = id => document.getElementById(id);

let user = JSON.parse(localStorage.getItem("taskora_user") || "null");
let projects = JSON.parse(localStorage.getItem("taskora_projects") || "[]");
let tasks = JSON.parse(localStorage.getItem("taskora_tasks") || "[]");
let messages = JSON.parse(localStorage.getItem("taskora_messages") || "[]");

function save() {
  localStorage.setItem("taskora_user", JSON.stringify(user));
  localStorage.setItem("taskora_projects", JSON.stringify(projects));
  localStorage.setItem("taskora_tasks", JSON.stringify(tasks));
  localStorage.setItem("taskora_messages", JSON.stringify(messages));
}

function id() {
  return Date.now().toString() + Math.random().toString(36).slice(2, 7);
}

function safe(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;",
    '"': "&quot;", "'": "&#39;"
  })[c]);
}

function projectName(projectId) {
  return projects.find(p => p.id === projectId)?.name || "Unknown project";
}

function initials(name) {
  return (name || "U").charAt(0).toUpperCase();
}

// LOGIN

$("loginForm").addEventListener("submit", e => {
  e.preventDefault();

  user = {
    name: $("loginName").value.trim(),
    email: $("loginEmail").value.trim()
  };

  if (!user.name || !user.email) return;

  save();
  startApp();
});

$("logoutButton").addEventListener("click", () => {
  user = null;
  save();
  $("app").classList.add("hidden");
  $("loginPage").classList.remove("hidden");
});

// INITIALIZE

function startApp() {
  if (!user) {
    $("loginPage").classList.remove("hidden");
    $("app").classList.add("hidden");
    return;
  }

  $("loginPage").classList.add("hidden");
  $("app").classList.remove("hidden");

  $("topName").textContent = user.name;
  $("topAvatar").textContent = initials(user.name);

  $("currentDate").textContent =
    "◷ " + new Date().toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });

  showPage("overview");
}

// NAVIGATION

function showPage(page) {
  document.querySelectorAll(".page").forEach(p => {
    p.classList.add("hidden");
  });

  const selected = $(page + "Page");
  if (selected) selected.classList.remove("hidden");

  document.querySelectorAll(".nav[data-page]").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.page === page);
  });

  const renderers = {
    overview: renderDashboard,
    board: renderBoard,
    projects: renderProjects,
    workload: renderWorkload,
    discussion: renderDiscussion,
    achievements: renderAchievements,
    analytics: renderAnalytics
  };

  if (renderers[page]) renderers[page]();
}

document.querySelectorAll(".nav[data-page]").forEach(btn => {
  btn.addEventListener("click", () => showPage(btn.dataset.page));
});

document.querySelectorAll("[data-goto]").forEach(btn => {
  btn.addEventListener("click", () => showPage(btn.dataset.goto));
});

// PROFILE

$("profileButton").addEventListener("click", () => {
  $("profileName").value = user.name;
  $("profileEmail").value = user.email;
  showPage("profile");
});

$("saveProfile").addEventListener("click", () => {
  const name = $("profileName").value.trim();

  if (name.length < 2) {
    alert("Enter a valid name.");
    return;
  }

  user.name = name;
  save();
  $("topName").textContent = name;
  $("topAvatar").textContent = initials(name);
  alert("Profile updated!");
});

// MODALS

function openModal(name) {
  $(name).classList.remove("hidden");
}

function closeModal(name) {
  $(name).classList.add("hidden");
}

document.querySelectorAll("[data-close]").forEach(btn => {
  btn.addEventListener("click", () => closeModal(btn.dataset.close));
});

document.querySelectorAll(".modal").forEach(modal => {
  modal.addEventListener("click", e => {
    if (e.target === modal) modal.classList.add("hidden");
  });
});

// PROJECTS

$("newProjectBtn").addEventListener("click", () => {
  $("projectForm").reset();
  openModal("projectModal");
});

$("projectsAddBtn").addEventListener("click", () => {
  $("projectForm").reset();
  openModal("projectModal");
});

$("projectForm").addEventListener("submit", e => {
  e.preventDefault();

  const project = {
    id: id(),
    name: $("projectName").value.trim(),
    description: $("projectDescription").value.trim(),
    created: new Date().toLocaleDateString()
  };

  projects.push(project);
  save();

  closeModal("projectModal");
  renderProjects();
  renderDashboard();
  updateProjectSelect();

  alert("Project created successfully!");
});

function projectCard(p) {
  const related = tasks.filter(t => t.projectId === p.id);
  const done = related.filter(t => t.status === "Completed").length;
  const percent = related.length ? Math.round(done / related.length * 100) : 0;

  return `
    <div class="project-card">
      <div class="project-icon">◇</div>
      <h3>${safe(p.name)}</h3>
      <p>${safe(p.description || "Your workspace project.")}</p>
      <div class="project-meta">
        <span>${related.length} tasks</span>
        <span>${percent}% complete</span>
      </div>
      <div class="progress-track">
        <div class="progress-fill" style="width:${percent}%"></div>
      </div>
      <div class="project-meta">
        <span>Created ${safe(p.created)}</span>
        <button class="task-actions" onclick="deleteProject('${p.id}')">Delete</button>
      </div>
    </div>
  `;
}

function renderProjects() {
  $("allProjects").innerHTML = projects.length
    ? projects.map(projectCard).join("")
    : '<div class="empty">No projects yet. Create your first project!</div>';

  updateProjectSelect();
}

function deleteProject(projectId) {
  if (!confirm("Delete this project and its tasks?")) return;

  projects = projects.filter(p => p.id !== projectId);
  tasks = tasks.filter(t => t.projectId !== projectId);

  save();
  renderProjects();
  renderDashboard();
  renderBoard();
  updateProjectSelect();
}

function updateProjectSelect() {
  const options = projects.map(p =>
    `<option value="${p.id}">${safe(p.name)}</option>`
  ).join("");

  $("taskProject").innerHTML = options;
  $("projectFilter").innerHTML =
    '<option value="all">All projects</option>' + options;
}

// TASKS

$("heroAddTask").addEventListener("click", openTask);
$("addTaskBtn").addEventListener("click", openTask);

function openTask(taskId = null) {
  if (!projects.length) {
    alert("First create a project, then add tasks.");
    openModal("projectModal");
    return;
  }

  $("taskForm").reset();
  updateProjectSelect();

  const task = tasks.find(t => t.id === taskId);

  $("taskId").value = task?.id || "";
  $("taskModalTitle").textContent = task ? "Edit Task" : "Create a task";
  $("taskTitle").value = task?.title || "";
  $("taskDescription").value = task?.description || "";
  $("taskProject").value = task?.projectId || projects[0].id;
  $("taskAssignee").value = task?.assignee || user.name;
  $("taskDue").value = task?.due || "";
  $("taskStatus").value = task?.status || "To Do";

  openModal("taskModal");
}

$("taskForm").addEventListener("submit", e => {
  e.preventDefault();

  const taskId = $("taskId").value;

  const data = {
    title: $("taskTitle").value.trim(),
    description: $("taskDescription").value.trim(),
    projectId: $("taskProject").value,
    assignee: $("taskAssignee").value.trim() || user.name,
    due: $("taskDue").value,
    status: $("taskStatus").value
  };

  if (!data.title || !data.projectId) return;

  if (taskId) {
    const task = tasks.find(t => t.id === taskId);
    if (task) Object.assign(task, data);
  } else {
    tasks.push({
      id: id(),
      ...data,
      created: new Date().toLocaleDateString()
    });
  }

  save();
  closeModal("taskModal");
  refreshAll();
});

// TASK CARD

function taskCard(t) {
  const statusClass = t.status === "Completed"
    ? "completed"
    : t.status === "In Progress"
      ? "progress"
      : "todo";

  return `
    <div class="task-card">
      <h4>${safe(t.title)}</h4>
      <p>${safe(t.description || "No description added.")}</p>
      <span class="status ${statusClass}">${safe(t.status)}</span>
      <small>◇ ${safe(projectName(t.projectId))}</small>
      <small>♙ ${safe(t.assignee)}</small>
      <small>◷ ${safe(t.due || "No deadline")}</small>
      <div class="task-actions">
        <button onclick="changeStatus('${t.id}')">Next →</button>
        <button onclick="openTask('${t.id}')">Edit</button>
        <button class="delete" onclick="deleteTask('${t.id}')">Delete</button>
      </div>
    </div>
  `;
}

function renderBoard() {
  const search = $("searchTask").value.toLowerCase();
  const filter = $("projectFilter").value;

  const list = tasks.filter(t =>
    t.title.toLowerCase().includes(search) &&
    (filter === "all" || t.projectId === filter)
  );

  const todo = list.filter(t => t.status === "To Do");
  const doing = list.filter(t => t.status === "In Progress");
  const done = list.filter(t => t.status === "Completed");

  $("todoCount").textContent = todo.length;
  $("doingCount").textContent = doing.length;
  $("doneCount").textContent = done.length;

  $("todoList").innerHTML = todo.length
    ? todo.map(taskCard).join("")
    : '<div class="empty">No tasks</div>';

  $("doingList").innerHTML = doing.length
    ? doing.map(taskCard).join("")
    : '<div class="empty">No tasks</div>';

  $("doneList").innerHTML = done.length
    ? done.map(taskCard).join("")
    : '<div class="empty">No tasks</div>';
}

$("searchTask").addEventListener("input", renderBoard);
$("projectFilter").addEventListener("change", renderBoard);

function changeStatus(taskId) {
  const task = tasks.find(t => t.id === taskId);
  if (!task) return;

  const states = ["To Do", "In Progress", "Completed"];
  task.status = states[(states.indexOf(task.status) + 1) % 3];

  save();
  refreshAll();
}

function deleteTask(taskId) {
  if (!confirm("Delete this task?")) return;

  tasks = tasks.filter(t => t.id !== taskId);
  save();
  refreshAll();
}

// DASHBOARD

function renderDashboard() {
  const total = tasks.length;
  const doing = tasks.filter(t => t.status === "In Progress").length;
  const completed = tasks.filter(t => t.status === "Completed").length;
  const todo = tasks.filter(t => t.status === "To Do").length;

  const today = new Date().toISOString().split("T")[0];

  const risks = tasks.filter(t =>
    t.status !== "Completed" && t.due && t.due < today
  ).length;

  $("totalTasks").textContent = total;
  $("progressTasks").textContent = doing;
  $("completedTasks").textContent = completed;
  $("riskTasks").textContent = risks;

  const percent = total ? Math.round(completed / total * 100) : 0;

  $("progressPercent").textContent = percent + "%";
  $("progressCircle").style.background =
    `conic-gradient(#a378ff ${percent}%, #222b46 ${percent}%)`;

  $("recentProjects").innerHTML = projects.length
    ? projects.slice(-3).reverse().map(projectCard).join("")
    : '<div class="empty">No projects yet. Create a project to get started.</div>';

  $("recentTasks").innerHTML = tasks.length
    ? tasks.slice(-5).reverse().map(t => `
      <div class="recent-item">
        <div>
          <strong>${safe(t.title)}</strong>
          <small>${safe(projectName(t.projectId))} · ${safe(t.assignee)}</small>
        </div>
        <span class="status ${
          t.status === "Completed" ? "completed" :
          t.status === "In Progress" ? "progress" : "todo"
        }">${safe(t.status)}</span>
      </div>
    `).join("")
    : '<div class="empty">No recent tasks available.</div>';

  const upcoming = tasks.filter(t =>
    t.due && t.status !== "Completed"
  ).sort((a, b) => a.due.localeCompare(b.due)).slice(0, 4);

  $("deadlineList").innerHTML = upcoming.length
    ? upcoming.map(t => `
      <div class="deadline-item">
        <div>
          <strong>${safe(t.title)}</strong>
          <small>${safe(projectName(t.projectId))}</small>
        </div>
        <span class="deadline-tag">${safe(t.due)}</span>
      </div>
    `).join("")
    : '<div class="empty">No upcoming deadlines.</div>';
}

// TEAM WORKLOAD

function renderWorkload() {
  const names = [...new Set([user.name, ...tasks.map(t => t.assignee)])];

  $("workloadList").innerHTML = names.map(name => {
    const assigned = tasks.filter(t => t.assignee === name);
    const done = assigned.filter(t => t.status === "Completed").length;
    const percent = assigned.length
      ? Math.round(done / assigned.length * 100)
      : 0;

    return `
      <div class="workload-row">
        <strong>♙ ${safe(name)}</strong>
        <small>${assigned.length} tasks · ${done} completed</small>
        <div class="workload-bar">
          <div style="width:${percent}%"></div>
        </div>
      </div>
    `;
  }).join("");
}

// DISCUSSION ROOM

function renderDiscussion() {
  $("messages").innerHTML = messages.length
    ? messages.map(m => `
      <div class="message">
        <strong>${safe(m.name)}</strong>
        ${safe(m.text)}
        <small>${safe(m.date)}</small>
      </div>
    `).join("")
    : '<div class="empty">No messages yet. Start a conversation!</div>';

  $("messages").scrollTop = $("messages").scrollHeight;
}

$("messageForm").addEventListener("submit", e => {
  e.preventDefault();

  const text = $("messageInput").value.trim();
  if (!text) return;

  messages.push({
    id: id(),
    name: user.name,
    text,
    date: new Date().toLocaleString()
  });

  save();
  $("messageInput").value = "";
  renderDiscussion();
});

// AI TASK ASSISTANT - DEMO

$("generatePlan").addEventListener("click", () => {
  const input = $("aiInput").value.trim();

  if (!input) {
    alert("Describe your project first.");
    return;
  }

  const words = input.toLowerCase();

  let suggestions;

  if (words.includes("website") || words.includes("web")) {
    suggestions = [
      "Plan website requirements and features",
      "Create UI wireframes and page layouts",
      "Develop frontend using HTML, CSS and JavaScript",
      "Implement backend and database",
      "Test the website and fix bugs",
      "Deploy the completed application"
    ];
  } else if (words.includes("app")) {
    suggestions = [
      "Define application requirements",
      "Design the application interface",
      "Build core application features",
      "Connect data storage",
      "Test all application functions",
      "Prepare final application release"
    ];
  } else {
    suggestions = [
      "Break the project into smaller milestones",
      "Prepare a clear work schedule",
      "Identify required resources",
      "Start the most important task",
      "Review progress and resolve blockers",
      "Complete and review the project"
    ];
  }

  $("aiResult").innerHTML = `
    <h3>✦ Suggested Task Plan</h3>
    <p>Based on your description: ${safe(input)}</p>
    <ol>
      ${suggestions.map(s => `<li>${safe(s)}</li>`).join("")}
    </ol>
    <button class="gradient-btn" id="addSuggestedTasks">Add suggestions to board</button>
  `;

  $("addSuggestedTasks").addEventListener("click", () => {
    if (!projects.length) {
      alert("Create a project before adding suggested tasks.");
      return;
    }

    suggestions.forEach(title => {
      tasks.push({
        id: id(),
        title,
        description: "Suggested task from TASKORA assistant.",
        projectId: projects[0].id,
        assignee: user.name,
        due: "",
        status: "To Do",
        created: new Date().toLocaleDateString()
      });
    });

    save();
    alert("Suggested tasks added successfully!");
    refreshAll();
  });
});

// ACHIEVEMENTS

function renderAchievements() {
  const completed = tasks.filter(t => t.status === "Completed").length;

  const achievements = [
    {
      icon: "🚀",
      title: "First Project",
      desc: "Create your first project.",
      unlocked: projects.length >= 1
    },
    {
      icon: "🎯",
      title: "Task Starter",
      desc: "Create your first task.",
      unlocked: tasks.length >= 1
    },
    {
      icon: "🏆",
      title: "Task Master",
      desc: "Complete 5 tasks.",
      unlocked: completed >= 5
    },
    {
      icon: "💎",
      title: "Productivity Pro",
      desc: "Complete 10 tasks.",
      unlocked: completed >= 10
    },
    {
      icon: "🔥",
      title: "Project Builder",
      desc: "Create 3 projects.",
      unlocked: projects.length >= 3
    },
    {
      icon: "⭐",
      title: "Big Achiever",
      desc: "Complete 20 tasks.",
      unlocked: completed >= 20
    }
  ];

  $("achievementGrid").innerHTML = achievements.map(a => `
    <div class="achievement ${a.unlocked ? "" : "locked"}">
      <div class="achievement-icon">${a.icon}</div>
      <h3>${safe(a.title)}</h3>
      <p>${safe(a.desc)}</p>
      <p>${a.unlocked ? "✓ Unlocked" : "🔒 Locked"}</p>
    </div>
  `).join("");
}

// ANALYTICS

function renderAnalytics() {
  const total = tasks.length || 1;

  const data = [
    ["To Do", tasks.filter(t => t.status === "To Do").length],
    ["In Progress", tasks.filter(t => t.status === "In Progress").length],
    ["Completed", tasks.filter(t => t.status === "Completed").length]
  ];

  $("analyticsBars").innerHTML = data.map(([name, value]) => `
    <div class="analytics-bar-row">
      <span>${name}</span>
      <strong>${value}</strong>
      <div class="workload-bar">
        <div style="width:${value / total * 100}%"></div>
      </div>
    </div>
  `).join("");

  const completed = tasks.filter(t => t.status === "Completed").length;

  $("analyticsProjects").textContent = projects.length;
  $("analyticsRate").textContent =
    Math.round(completed / total * 100) + "%";
}

// REFRESH

function refreshAll() {
  save();
  renderDashboard();
  renderBoard();
  renderProjects();
  renderWorkload();
  renderAchievements();
  renderAnalytics();
}

// START
startApp();
