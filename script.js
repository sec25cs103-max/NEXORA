
/* =========================================
   NEXORA - COMPLETE WORKSPACE APPLICATION
   Login, Projects, Tasks, AI, Team, Chat,
   Achievements, Analytics and Profile
========================================= */

document.addEventListener("DOMContentLoaded", () => {

  // ---------- STORAGE ----------
  const load = (key, fallback) => {
    try {
      return JSON.parse(localStorage.getItem(key)) ?? fallback;
    } catch {
      return fallback;
    }
  };

  const save = (key, value) =>
    localStorage.setItem(key, JSON.stringify(value));

  let projects = load("nexoraProjects", []);
  let tasks = load("nexoraTasks", []);
  let messages = load("nexoraMessages", []);

  const $ = id => document.getElementById(id);

  const userName = () => localStorage.getItem("nexoraName") || "User";
  const userEmail = () => localStorage.getItem("nexoraEmail") || "";

  const escapeHTML = value => String(value ?? "").replace(
    /[&<>"']/g,
    char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[char]
  );

  const empty = message =>
    `<div class="empty">${escapeHTML(message)}</div>`;

  const today = () => new Date().toISOString().slice(0, 10);

  // ---------- DEFAULT PROJECT ----------
  if (!projects.length) {
    projects.push({
      id: "default-project",
      name: "My Workspace",
      description: "Your personal productivity workspace."
    });
    save("nexoraProjects", projects);
  }

  // ---------- LOGIN ----------
  function showDashboard(name, email) {
    $("loginPage").classList.add("hidden");
    $("app").classList.remove("hidden");

    $("topName").textContent = name;
    $("topAvatar").textContent = name.charAt(0).toUpperCase();

    $("currentDate").textContent =
      new Date().toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
      });

    $("profileName").value = name;
    $("profileEmail").value = email;

    renderAll();
  }

  $("loginForm").addEventListener("submit", event => {
    event.preventDefault();

    const name = $("loginName").value.trim();
    const email = $("loginEmail").value.trim();

    if (!name || !email) {
      alert("Please enter your name and email.");
      return;
    }

    localStorage.setItem("nexoraName", name);
    localStorage.setItem("nexoraEmail", email);

    showDashboard(name, email);
  });

  $("loginName").value = userName() === "User" ? "" : userName();
  $("loginEmail").value = userEmail();

  // ---------- NAVIGATION ----------
  function navigate(page) {
    document.querySelectorAll(".page").forEach(section => {
      section.classList.add("hidden");
    });

    const target = $(page + "Page");

    if (target) target.classList.remove("hidden");

    document.querySelectorAll(".nav").forEach(button => {
      button.classList.toggle(
        "active",
        button.dataset.page === page
      );
    });

    renderAll();
  }

  document.querySelectorAll(".nav[data-page]").forEach(button => {
    button.addEventListener("click", () => {
      navigate(button.dataset.page);
    });
  });

  document.querySelectorAll("[data-goto]").forEach(button => {
    button.addEventListener("click", () => {
      navigate(button.dataset.goto);
    });
  });

  $("profileButton").addEventListener("click", () => {
    navigate("profile");
  });

  // ---------- MODALS ----------
  function openModal(id) {
    $(id).classList.remove("hidden");
  }

  function closeModal(id) {
    $(id).classList.add("hidden");
  }

  ["addTaskBtn", "heroAddTask"].forEach(id => {
    $(id).addEventListener("click", () => openTaskModal());
  });

  ["newProjectBtn", "projectsAddBtn"].forEach(id => {
    $(id).addEventListener("click", () => {
      $("projectForm").reset();
      openModal("projectModal");
    });
  });

  document.querySelectorAll("[data-close]").forEach(button => {
    button.addEventListener("click", () => {
      closeModal(button.dataset.close);
    });
  });

  document.querySelectorAll(".modal").forEach(modal => {
    modal.addEventListener("click", event => {
      if (event.target === modal) {
        modal.classList.add("hidden");
      }
    });
  });

  // ---------- PROJECT MANAGEMENT ----------
  function renderProjects() {
    $("allProjects").innerHTML = projects.map(project => {
      const projectTasks = tasks.filter(
        task => task.projectId === project.id
      );

      const completed = projectTasks.filter(
        task => task.status === "Completed"
      ).length;

      const percent = projectTasks.length
        ? Math.round(completed / projectTasks.length * 100)
        : 0;

      return `
        <div class="project-card">
          <div class="project-icon">◇</div>
          <h3>${escapeHTML(project.name)}</h3>
          <p>${escapeHTML(project.description)}</p>
          <div class="project-meta">
            <span>${projectTasks.length} Tasks</span>
            <span>${percent}% Complete</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill" style="width:${percent}%"></div>
          </div>
          <div class="task-actions">
            <button data-action="project-tasks" data-id="${project.id}">
              View Tasks
            </button>
            <button class="delete" data-action="delete-project"
              data-id="${project.id}">Delete</button>
          </div>
        </div>
      `;
    }).join("") || empty("No projects yet. Create your first project!");
    
    $("recentProjects").innerHTML = projects.slice(-3).map(project => `
      <div class="recent-item">
        <div>
          <strong>${escapeHTML(project.name)}</strong>
          <small>${escapeHTML(project.description)}</small>
        </div>
        <span>◇</span>
      </div>
    `).join("") || empty("No projects available.");

    $("taskProject").innerHTML = projects.map(project => `
      <option value="${project.id}">
        ${escapeHTML(project.name)}
      </option>
    `).join("");

    $("projectFilter").innerHTML =
      '<option value="all">All projects</option>' +
      projects.map(project => `
        <option value="${project.id}">
          ${escapeHTML(project.name)}
        </option>
      `).join("");
  }

  $("projectForm").addEventListener("submit", event => {
    event.preventDefault();

    const name = $("projectName").value.trim();
    const description = $("projectDescription").value.trim();

    if (!name) return;

    projects.push({
      id: "project-" + Date.now(),
      name,
      description
    });

    save("nexoraProjects", projects);
    closeModal("projectModal");
    $("projectForm").reset();
    renderAll();

    alert("Project created successfully!");
  });

  // ---------- TASK MANAGEMENT ----------
  function openTaskModal(task = null) {
    $("taskForm").reset();

    $("taskId").value = task?.id || "";
    $("taskModalTitle").textContent =
      task ? "Edit Task" : "Create a Task";

    $("taskTitle").value = task?.title || "";
    $("taskDescription").value = task?.description || "";
    $("taskAssignee").value = task?.assignee || "";
    $("taskDue").value = task?.due || "";
    $("taskStatus").value = task?.status || "To Do";

    renderProjects();

    $("taskProject").value =
      task?.projectId || projects[0]?.id || "";

    openModal("taskModal");
  }

  $("taskForm").addEventListener("submit", event => {
    event.preventDefault();

    const id = $("taskId").value;

    const taskData = {
      id: id || "task-" + Date.now(),
      title: $("taskTitle").value.trim(),
      description: $("taskDescription").value.trim(),
      projectId: $("taskProject").value,
      assignee: $("taskAssignee").value.trim() || userName(),
      due: $("taskDue").value,
      status: $("taskStatus").value
    };

    if (!taskData.title) return;

    if (id) {
      tasks = tasks.map(task =>
        task.id === id ? taskData : task
      );
    } else {
      tasks.push(taskData);
    }

    save("nexoraTasks", tasks);
    closeModal("taskModal");
    renderAll();

    alert(id ? "Task updated!" : "Task created!");
  });

  function renderTaskCard(task) {
    const project = projects.find(
      project => project.id === task.projectId
    );

    const statusClass = {
      "To Do": "todo",
      "In Progress": "progress",
      "Completed": "completed"
    }[task.status];

    return `
      <div class="task-card">
        <h4>${escapeHTML(task.title)}</h4>
        <p>${escapeHTML(task.description || "No description")}</p>
        <span class="status ${statusClass}">${escapeHTML(task.status)}</span>
        <small>Project: ${escapeHTML(project?.name || "Unknown")}</small>
        <small>Assigned: ${escapeHTML(task.assignee)}</small>
        <small>Deadline: ${escapeHTML(task.due || "Not set")}</small>

        <div class="task-actions">
          <button data-action="edit-task" data-id="${task.id}">Edit</button>
          <button data-action="next-status" data-id="${task.id}">
            Next Status
          </button>
          <button class="delete" data-action="delete-task"
            data-id="${task.id}">Delete</button>
        </div>
      </div>
    `;
  }

  function renderTasks() {
    const search = $("searchTask").value.toLowerCase();
    const filter = $("projectFilter").value;

    const filtered = tasks.filter(task => {
      const matchesSearch =
        task.title.toLowerCase().includes(search) ||
        task.description.toLowerCase().includes(search);

      const matchesProject =
        filter === "all" || task.projectId === filter;

      return matchesSearch && matchesProject;
    });

    const columns = [
      { status: "To Do", element: "todoList", count: "todoCount" },
      { status: "In Progress", element: "doingList", count: "doingCount" },
      { status: "Completed", element: "doneList", count: "doneCount" }
    ];

    columns.forEach(column => {
      const items = filtered.filter(
        task => task.status === column.status
      );

      $(column.element).innerHTML = items.map(renderTaskCard).join("")
        || empty("No tasks here yet.");

      $(column.count).textContent = items.length;
    });

    $("recentTasks").innerHTML = tasks.slice(-5).reverse()
      .map(task => `
        <div class="recent-item">
          <div>
            <strong>${escapeHTML(task.title)}</strong>
            <small>${escapeHTML(task.assignee)}</small>
          </div>
          <span class="status ${
            task.status === "Completed" ? "completed" :
            task.status === "In Progress" ? "progress" : "todo"
          }">${escapeHTML(task.status)}</span>
        </div>
      `).join("") || empty("No tasks created yet.");
  }

  $("searchTask").addEventListener("input", renderTasks);
  $("projectFilter").addEventListener("change", renderTasks);

  // ---------- TASK ACTIONS ----------
  document.addEventListener("click", event => {
    const button = event.target.closest("[data-action]");
    if (!button) return;

    const id = button.dataset.id;
    const action = button.dataset.action;

    if (action === "edit-task") {
      const task = tasks.find(task => task.id === id);
      if (task) openTaskModal(task);
    }

    if (action === "delete-task") {
      if (!confirm("Delete this task?")) return;

      tasks = tasks.filter(task => task.id !== id);
      save("nexoraTasks", tasks);
      renderAll();
    }

    if (action === "next-status") {
      const order = ["To Do", "In Progress", "Completed"];

      tasks = tasks.map(task => {
        if (task.id === id) {
          const index = order.indexOf(task.status);
          task.status = order[(index + 1) % order.length];
        }
        return task;
      });

      save("nexoraTasks", tasks);
      renderAll();
    }

    if (action === "delete-project") {
      const linkedTasks = tasks.some(
        task => task.projectId === id
      );

      if (linkedTasks) {
        alert("Delete or reassign this project's tasks first.");
        return;
      }

      if (!confirm("Delete this project?")) return;

      projects = projects.filter(project => project.id !== id);
      save("nexoraProjects", projects);
      renderAll();
    }

    if (action === "project-tasks") {
      $("projectFilter").value = id;
      navigate("board");
      $("projectFilter").value = id;
      renderTasks();
    }
  });

  // ---------- DASHBOARD STATISTICS ----------
  function renderOverview() {
    const total = tasks.length;
    const completed = tasks.filter(
      task => task.status === "Completed"
    ).length;

    const progress = tasks.filter(
      task => task.status === "In Progress"
    ).length;

    const risks = tasks.filter(task =>
      task.status !== "Completed" &&
      task.due &&
      task.due < today()
    ).length;

    const percent = total
      ? Math.round(completed / total * 100)
      : 0;

    $("totalTasks").textContent = total;
    $("progressTasks").textContent = progress;
    $("completedTasks").textContent = completed;
    $("riskTasks").textContent = risks;

    $("progressPercent").textContent = percent + "%";

    $("progressCircle").style.background =
      `conic-gradient(#9b70ff ${percent}%, #26304a ${percent}%)`;

    const upcoming = tasks.filter(task =>
      task.status !== "Completed" && task.due
    ).sort((a, b) => a.due.localeCompare(b.due)).slice(0, 5);

    $("deadlineList").innerHTML = upcoming.map(task => `
      <div class="deadline-item">
        <div>
          <strong>${escapeHTML(task.title)}</strong>
          <small>${escapeHTML(task.due)}</small>
        </div>
        <span class="deadline-tag">
          ${task.due < today() ? "Overdue" : "Upcoming"}
        </span>
      </div>
    `).join("") || empty("No upcoming deadlines.");
  }

  // ---------- TEAM WORKLOAD ----------
  function renderWorkload() {
    const people = {};

    tasks.forEach(task => {
      const person = task.assignee || "Unassigned";

      if (!people[person]) {
        people[person] = { total: 0, completed: 0 };
      }

      people[person].total++;

      if (task.status === "Completed") {
        people[person].completed++;
      }
    });

    $("workloadList").innerHTML = Object.entries(people).map(
      ([name, data]) => {
        const percent = Math.round(
          data.completed / data.total * 100
        );

        return `
          <div class="workload-row">
            <strong>${escapeHTML(name)}</strong>
            <small>${data.completed} completed / ${data.total} total tasks</small>
            <div class="workload-bar">
              <div style="width:${percent}%"></div>
            </div>
          </div>
        `;
      }
    ).join("") || empty("Create tasks and assign team members to view workload.");
  }

  // ---------- DISCUSSION ROOM ----------
  function renderMessages() {
    $("messages").innerHTML = messages.map(message => `
      <div class="message">
        <strong>${escapeHTML(message.name)}</strong>
        ${escapeHTML(message.text)}
        <small>${escapeHTML(message.time)}</small>
      </div>
    `).join("") || empty("No messages yet. Start a discussion!");

    $("messages").scrollTop = $("messages").scrollHeight;
  }

  $("messageForm").addEventListener("submit", event => {
    event.preventDefault();

    const text = $("messageInput").value.trim();
    if (!text) return;

    messages.push({
      name: userName(),
      text,
      time: new Date().toLocaleString()
    });

    save("nexoraMessages", messages);
    $("messageInput").value = "";
    renderMessages();
  });

  // ---------- AI TASK ASSISTANT ----------
  $("generatePlan").addEventListener("click", () => {
    const idea = $("aiInput").value.trim();

    if (!idea) {
      alert("Please describe your project idea first.");
      return;
    }

    const steps = [
      "Define project goals and requirements",
      "Create a detailed project plan",
      "Design the user interface",
      "Develop the main features",
      "Test and fix errors",
      "Complete and review the project"
    ];

    $("aiResult").innerHTML = `
      <h3>✧ Suggested Project Plan</h3>
      <p>Project idea: ${escapeHTML(idea)}</p>
      <ol>
        ${steps.map(step => `<li>${step}</li>`).join("")}
      </ol>
      <button class="gradient-btn" id="addSuggestedTasks">
        Add suggested tasks
      </button>
    `;

    $("addSuggestedTasks").addEventListener("click", () => {
      const projectId = projects[0].id;

      steps.forEach(step => {
        tasks.push({
          id: "task-" + Date.now() + "-" + Math.random(),
          title: step,
          description: "Suggested task for: " + idea,
          projectId,
          assignee: userName(),
          due: "",
          status: "To Do"
        });
      });

      save("nexoraTasks", tasks);
      renderAll();
      alert("Suggested tasks added successfully!");
    });
  });

  // ---------- ACHIEVEMENTS ----------
  function renderAchievements() {
    const completed = tasks.filter(
      task => task.status === "Completed"
    ).length;

    const achievements = [
      {
        icon: "🚀",
        name: "Getting Started",
        description: "Create your first task.",
        unlocked: tasks.length >= 1
      },
      {
        icon: "🎯",
        name: "Task Master",
        description: "Create 5 tasks.",
        unlocked: tasks.length >= 5
      },
      {
        icon: "🏆",
        name: "First Victory",
        description: "Complete your first task.",
        unlocked: completed >= 1
      },
      {
        icon: "⭐",
        name: "Productivity Pro",
        description: "Complete 10 tasks.",
        unlocked: completed >= 10
      },
      {
        icon: "💬",
        name: "Communicator",
        description: "Send your first message.",
        unlocked: messages.length >= 1
      },
      {
        icon: "💡",
        name: "Project Creator",
        description: "Create 3 projects.",
        unlocked: projects.length >= 3
      }
    ];

    $("achievementGrid").innerHTML = achievements.map(item => `
      <div class="achievement ${item.unlocked ? "" : "locked"}">
        <div class="achievement-icon">${item.icon}</div>
        <h3>${item.name}</h3>
        <p>${item.description}</p>
        <span class="status ${
          item.unlocked ? "completed" : "todo"
        }">${item.unlocked ? "Unlocked" : "Locked"}</span>
      </div>
    `).join("");
  }

  // ---------- ANALYTICS ----------
  function renderAnalytics() {
    const total = tasks.length;
    const completed = tasks.filter(
      task => task.status === "Completed"
    ).length;

    const percent = total
      ? Math.round(completed / total * 100)
      : 0;

    $("analyticsProjects").textContent = projects.length;
    $("analyticsRate").textContent = percent + "%";

    const statuses = [
      { name: "To Do", value: tasks.filter(t => t.status === "To Do").length },
      { name: "In Progress", value: tasks.filter(t => t.status === "In Progress").length },
      { name: "Completed", value: completed }
    ];

    $("analyticsBars").innerHTML = statuses.map(item => {
      const width = total
        ? item.value / total * 100
        : 0;

      return `
        <div class="analytics-bar-row">
          <strong>${item.name}</strong>
          <span>${item.value}</span>
          <div class="progress-track">
            <div class="progress-fill" style="width:${width}%"></div>
          </div>
        </div>
      `;
    }).join("");
  }

  // ---------- PROFILE ----------
  $("saveProfile").addEventListener("click", () => {
    const name = $("profileName").value.trim();
    const email = $("profileEmail").value.trim();

    if (!name || !email) {
      alert("Please fill in all profile details.");
      return;
    }

    localStorage.setItem("nexoraName", name);
    localStorage.setItem("nexoraEmail", email);

    $("topName").textContent = name;
    $("topAvatar").textContent = name.charAt(0).toUpperCase();

    alert("Profile updated successfully!");
  });

  // ---------- LOGOUT ----------
  $("logoutButton").addEventListener("click", () => {
    if (!confirm("Are you sure you want to logout?")) return;

    localStorage.removeItem("nexoraName");
    localStorage.removeItem("nexoraEmail");

    $("app").classList.add("hidden");
    $("loginPage").classList.remove("hidden");
    $("loginForm").reset();

    navigate("overview");
  });

  // ---------- RENDER EVERYTHING ----------
  function renderAll() {
    renderProjects();
    renderTasks();
    renderOverview();
    renderWorkload();
    renderMessages();
    renderAchievements();
    renderAnalytics();
  }

});
