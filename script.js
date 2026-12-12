
document.addEventListener("DOMContentLoaded", function () {

  const loginForm = document.getElementById("loginForm");
  const loginPage = document.getElementById("loginPage");
  const app = document.getElementById("app");

  if (loginForm) {
    loginForm.addEventListener("submit", function (e) {
      e.preventDefault();

      const name = document.getElementById("loginName").value.trim();
      const email = document.getElementById("loginEmail").value.trim();

      if (!name || !email) {
        alert("Please enter your name and email!");
        return;
      }

      // Save user information
      localStorage.setItem("nexoraName", name);
      localStorage.setItem("nexoraEmail", email);

      // Hide login and show dashboard
      loginPage.classList.add("hidden");
      app.classList.remove("hidden");

      // Update profile
      document.getElementById("topName").textContent = name;
      document.getElementById("topAvatar").textContent =
        name.charAt(0).toUpperCase();

      document.getElementById("currentDate").textContent =
        new Date().toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric"
        });

      // Update profile fields if available
      if (document.getElementById("profileName")) {
        document.getElementById("profileName").value = name;
      }

      if (document.getElementById("profileEmail")) {
        document.getElementById("profileEmail").value = email;
      }
    });
  }

  // Restore previous login
  const savedName = localStorage.getItem("nexoraName");
  const savedEmail = localStorage.getItem("nexoraEmail");

  if (savedName && savedEmail) {
    document.getElementById("loginName").value = savedName;
    document.getElementById("loginEmail").value = savedEmail;
  }

});

// ==================================
// NEXORA NAVIGATION FUNCTIONALITY
// ==================================

document.addEventListener("DOMContentLoaded", function () {

  // Sidebar navigation
  document.querySelectorAll(".nav[data-page]").forEach(button => {

    button.addEventListener("click", function () {

      const page = this.dataset.page;

      document.querySelectorAll(".page").forEach(section => {
        section.classList.add("hidden");
      });

      const target = document.getElementById(page + "Page");

      if (target) {
        target.classList.remove("hidden");
      }

      document.querySelectorAll(".nav").forEach(nav => {
        nav.classList.remove("active");
      });

      this.classList.add("active");

    });

  });

  // Dashboard navigation buttons
  document.querySelectorAll("[data-goto]").forEach(button => {

    button.addEventListener("click", function () {

      const page = this.dataset.goto;

      document.querySelectorAll(".page").forEach(section => {
        section.classList.add("hidden");
      });

      const target = document.getElementById(page + "Page");

      if (target) target.classList.remove("hidden");

      document.querySelectorAll(".nav").forEach(nav => {
        nav.classList.toggle(
          "active",
          nav.dataset.page === page
        );
      });

    });

  });

  // Open Task Modal
  ["addTaskBtn", "heroAddTask"].forEach(id => {
    const button = document.getElementById(id);

    if (button) {
      button.addEventListener("click", () => {
        document.getElementById("taskModal")
          .classList.remove("hidden");
      });
    }
  });

  // Open Project Modal
  ["newProjectBtn", "projectsAddBtn"].forEach(id => {
    const button = document.getElementById(id);

    if (button) {
      button.addEventListener("click", () => {
        document.getElementById("projectModal")
          .classList.remove("hidden");
      });
    }
  });

  // Close Modals
  document.querySelectorAll("[data-close]").forEach(button => {
    button.addEventListener("click", function () {
      document.getElementById(
        this.dataset.close
      ).classList.add("hidden");
    });
  });

  // Profile Navigation
  const profileButton = document.getElementById("profileButton");

  if (profileButton) {
    profileButton.addEventListener("click", () => {

      document.querySelectorAll(".page").forEach(section => {
        section.classList.add("hidden");
      });

      document.getElementById("profilePage")
        .classList.remove("hidden");

      document.querySelectorAll(".nav").forEach(nav => {
        nav.classList.remove("active");
      });

    });
  }

});
