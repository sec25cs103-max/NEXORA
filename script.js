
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
