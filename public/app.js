const state = {
  token: localStorage.getItem("studentPortalToken"),
  user: null,
  students: [],
  allStudents: [],
};

const elements = {
  authView: document.querySelector("#authView"),
  topbar: document.querySelector("#topbar"),
  profileView: document.querySelector("#profileView"),
  adminView: document.querySelector("#adminView"),
  loginForm: document.querySelector("#loginForm"),
  forgotPasswordForm: document.querySelector("#forgotPasswordForm"),
  resetPasswordForm: document.querySelector("#resetPasswordForm"),
  registerForm: document.querySelector("#registerForm"),
  authTabs: document.querySelector(".auth-tabs"),
  authEyebrow: document.querySelector("#authEyebrow"),
  authTitle: document.querySelector("#authTitle"),
  authSubtitle: document.querySelector("#authSubtitle"),
  adminNav: document.querySelector("#adminNav"),
  rolePill: document.querySelector("#rolePill"),
  profileRole: document.querySelector("#profileRole"),
  profileName: document.querySelector("#profileName"),
  profileEmail: document.querySelector("#profileEmail"),
  profileCourse: document.querySelector("#profileCourse"),
  profileCreated: document.querySelector("#profileCreated"),
  profileId: document.querySelector("#profileId"),
  profileAvatar: document.querySelector("#profileAvatar"),
  profileAvatarFallback: document.querySelector("#profileAvatarFallback"),
  imageForm: document.querySelector("#imageForm"),
  imageDropZone: document.querySelector("#imageDropZone"),
  selectedFile: document.querySelector("#selectedFile"),
  selectedFileName: document.querySelector("#selectedFileName"),
  studentTableBody: document.querySelector("#studentTableBody"),
  adminEmpty: document.querySelector("#adminEmpty"),
  studentCount: document.querySelector("#studentCount"),
  totalStudents: document.querySelector("#totalStudents"),
  totalCourses: document.querySelector("#totalCourses"),
  totalAdmins: document.querySelector("#totalAdmins"),
  toastRegion: document.querySelector("#toastRegion"),
  loadingOverlay: document.querySelector("#loadingOverlay"),
};

const API_BASE_URL = window.STUDENT_PORTAL_API_URL || "";
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png"];
const MAX_IMAGE_SIZE = 2 * 1024 * 1024;
let recoveryEmail = "";

function setLoading(isLoading) {
  elements.loadingOverlay.hidden = !isLoading;
}

function showToast(message, type = "success") {
  const toast = document.createElement("div");
  toast.className = `toast ${type === "error" ? "error" : ""}`;
  toast.textContent = message;
  elements.toastRegion.append(toast);
  setTimeout(() => toast.remove(), 4000);
}

function getErrorMessage(payload, status) {
  if (payload?.message) return payload.message;
  if (Array.isArray(payload?.errors) && payload.errors.length) {
    return payload.errors.map((error) => error.msg || error.message).join(", ");
  }
  if (status === 401) return "Your session is invalid or has expired.";
  if (status === 403) return "You do not have permission to perform this action.";
  if (status === 429) return "Too many requests. Please try again later.";
  return "The request could not be completed.";
}

async function apiRequest(path, options = {}) {
  const headers = new Headers(options.headers || {});
  if (state.token) headers.set("Authorization", `Bearer ${state.token}`);
  if (!(options.body instanceof FormData) && options.body) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  const contentType = response.headers.get("content-type") || "";
  const payload = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const error = new Error(getErrorMessage(payload, response.status));
    error.status = response.status;
    throw error;
  }

  return payload;
}

function extractToken(payload) {
  return (
    payload?.token ||
    payload?.accessToken ||
    payload?.data?.token ||
    payload?.data?.accessToken ||
    ""
  );
}

function extractEntity(payload) {
  return (
    payload?.student ||
    payload?.user ||
    payload?.data?.student ||
    payload?.data?.user ||
    payload?.data ||
    payload ||
    {}
  );
}

function extractStudents(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.students)) return payload.students;
  if (Array.isArray(payload?.data?.students)) return payload.data.students;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
}

function decodeRole(token) {
  try {
    const payload = token.split(".")[1];
    const decoded = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/")));
    return decoded.role || "student";
  } catch {
    return "student";
  }
}

function normalizeRole(role) {
  return String(role || "student").toLowerCase();
}

function setAuth(token, user = null) {
  state.token = token;
  state.user = user;
  localStorage.setItem("studentPortalToken", token);
}

function clearAuth() {
  state.token = null;
  state.user = null;
  localStorage.removeItem("studentPortalToken");
}

function validateImage(file) {
  if (!file) return "Please choose a profile picture.";
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return "Only JPG, JPEG and PNG images are supported.";
  }
  if (file.size > MAX_IMAGE_SIZE) {
    return "The selected image is larger than 2 MB.";
  }
  return "";
}

function showAuth(mode) {
  const isLogin = mode === "login";
  elements.authTabs.hidden = false;
  elements.loginForm.hidden = !isLogin;
  elements.registerForm.hidden = isLogin;
  elements.forgotPasswordForm.hidden = true;
  elements.resetPasswordForm.hidden = true;
  elements.authEyebrow.textContent = isLogin ? "Welcome back" : "Join the portal";
  elements.authTitle.textContent = isLogin
    ? "Log in to your account"
    : "Create your student account";
  elements.authSubtitle.textContent = isLogin
    ? "Enter your details to continue to your student profile."
    : "Complete your details to join the Student Portal.";

  document.querySelectorAll("[data-auth]").forEach((tab) => {
    tab.classList.toggle("active", tab.dataset.auth === mode);
  });
}

function showRecoveryForm(mode) {
  elements.authTabs.hidden = true;
  elements.loginForm.hidden = true;
  elements.registerForm.hidden = true;
  elements.forgotPasswordForm.hidden = mode !== "forgot";
  elements.resetPasswordForm.hidden = mode !== "reset";
  elements.authEyebrow.textContent = "Account recovery";
  elements.authTitle.textContent =
    mode === "forgot" ? "Forgot your password?" : "Choose a new password";
  elements.authSubtitle.textContent =
    mode === "forgot"
      ? "We’ll send a one-time reset token if the email belongs to an account."
      : "Use the reset token sent to your email address.";
}

function showView(view) {
  const isProfile = view === "profile";
  elements.profileView.hidden = !isProfile;
  elements.adminView.hidden = isProfile;
  document.querySelectorAll("[data-view]").forEach((button) => {
    button.classList.toggle("active", button.dataset.view === view);
  });
  if (!isProfile) loadAdminStudents();
}

function showAuthenticatedUi() {
  elements.authView.hidden = true;
  elements.topbar.hidden = false;
  const role = normalizeRole(state.user?.role || decodeRole(state.token));
  elements.rolePill.textContent = role;
  elements.profileRole.textContent = role;
  elements.adminNav.hidden = role !== "admin";
  showView("profile");
}

function showUnauthenticatedUi() {
  clearAuth();
  elements.authView.hidden = false;
  elements.topbar.hidden = true;
  elements.profileView.hidden = true;
  elements.adminView.hidden = true;
  showAuth("login");
}

function renderProfile(student) {
  state.user = student;
  const name = student.name || "Student";
  const role = normalizeRole(student.role || decodeRole(state.token));
  const imageUrl = student.profileImage || student.profileImageUrl || student.image || "";
  elements.profileName.textContent = name;
  elements.profileEmail.textContent = student.email || "";
  elements.profileCourse.textContent = student.course || "—";
  elements.profileCreated.textContent = student.createdAt
    ? new Date(student.createdAt).toLocaleDateString()
    : "—";
  elements.profileId.textContent = student._id || student.id || "—";
  elements.profileRole.textContent = role;
  elements.rolePill.textContent = role;
  elements.adminNav.hidden = role !== "admin";

  elements.profileAvatarFallback.textContent = name.charAt(0).toUpperCase();
  if (imageUrl) {
    elements.profileAvatar.src = imageUrl;
    elements.profileAvatar.hidden = false;
    elements.profileAvatarFallback.hidden = true;
  } else {
    elements.profileAvatar.hidden = true;
    elements.profileAvatarFallback.hidden = false;
  }
}

async function loadProfile() {
  if (!state.token) {
    showUnauthenticatedUi();
    return;
  }

  setLoading(true);
  try {
    const payload = await apiRequest("/api/student/profile");
    const student = extractEntity(payload);
    renderProfile(student);
    showAuthenticatedUi();
  } catch (error) {
    if (error.status === 401) {
      showUnauthenticatedUi();
    } else {
      showToast(error.message, "error");
      showAuthenticatedUi();
    }
  } finally {
    setLoading(false);
  }
}

async function handleLogin(event) {
  event.preventDefault();
  const form = event.currentTarget;
  if (!form.reportValidity()) return;

  setLoading(true);
  try {
    const formData = new FormData(form);
    const payload = await apiRequest("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(Object.fromEntries(formData)),
    });
    const token = extractToken(payload);
    if (!token) throw new Error("The server did not return an access token.");

    const user = extractEntity(payload);
    setAuth(token, user);
    showToast("Welcome back.");
    await loadProfile();
  } catch (error) {
    showToast(error.message, "error");
  } finally {
    setLoading(false);
  }
}

async function handleForgotPassword(event) {
  event.preventDefault();
  const form = event.currentTarget;
  if (!form.reportValidity()) return;

  recoveryEmail = form.elements.email.value.trim();
  setLoading(true);
  try {
    await apiRequest("/api/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email: recoveryEmail }),
    });
    showToast("If an account exists for that email, a reset token has been sent.");
    showRecoveryForm("reset");
  } catch (error) {
    showToast(error.message, "error");
  } finally {
    setLoading(false);
  }
}

async function handleResetPassword(event) {
  event.preventDefault();
  const form = event.currentTarget;
  if (!form.reportValidity()) return;

  const formData = new FormData(form);
  const token = String(formData.get("token")).trim();
  const newPassword = formData.get("newPassword");
  if (newPassword !== formData.get("confirmPassword")) {
    showToast("Passwords do not match.", "error");
    return;
  }

  setLoading(true);
  try {
    await apiRequest(`/api/auth/reset-password/${encodeURIComponent(token)}`, {
      method: "POST",
      body: JSON.stringify({ newPassword }),
    });
    form.reset();
    showAuth("login");
    showToast("Password reset successfully. You can now log in.");
  } catch (error) {
    showToast(error.message, "error");
  } finally {
    setLoading(false);
  }
}

async function handleRegister(event) {
  event.preventDefault();
  const form = event.currentTarget;
  if (!form.reportValidity()) return;

  const formData = new FormData(form);
  if (formData.get("password") !== formData.get("confirmPassword")) {
    showToast("Passwords do not match.", "error");
    return;
  }

  const imageError = validateImage(formData.get("profileImage"));
  if (imageError) {
    showToast(imageError, "error");
    return;
  }

  formData.delete("confirmPassword");
  setLoading(true);
  try {
    await apiRequest("/api/auth/register", {
      method: "POST",
      body: formData,
    });
    showToast("Registration successful. Check your email to verify your account.");
    form.reset();
    document.querySelector("#registerPreview").textContent = "+";
    showAuth("login");
  } catch (error) {
    showToast(error.message, "error");
  } finally {
    setLoading(false);
  }
}

async function handleProfileImage(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const formData = new FormData(form);
  const imageError = validateImage(formData.get("profileImage"));
  if (imageError) {
    showToast(imageError, "error");
    return;
  }

  setLoading(true);
  try {
    const payload = await apiRequest("/api/student/profile-image", {
      method: "PATCH",
      body: formData,
    });
    renderProfile(extractEntity(payload));
    form.reset();
    elements.selectedFile.hidden = true;
    showToast("Profile picture updated.");
  } catch (error) {
    showToast(error.message, "error");
  } finally {
    setLoading(false);
  }
}

function renderAdminStudents(students) {
  state.students = students;
  elements.studentTableBody.replaceChildren();
  elements.adminEmpty.hidden = students.length > 0;

  const courses = new Set(students.map((student) => student.course).filter(Boolean));
  const admins = students.filter(
    (student) => normalizeRole(student.role) === "admin",
  ).length;
  elements.totalStudents.textContent = students.length;
  elements.totalCourses.textContent = courses.size;
  elements.totalAdmins.textContent = admins;
  elements.studentCount.textContent =
    `${students.length} ${students.length === 1 ? "student" : "students"} loaded`;

  students.forEach((student) => {
    const row = document.createElement("tr");
    const id = student._id || student.id;
    const name = student.name || "Unnamed student";
    const imageUrl = student.profileImage || student.profileImageUrl || student.image;
    const avatar = imageUrl
      ? `<img src="${escapeHtml(imageUrl)}" alt="">`
      : escapeHtml(name.charAt(0).toUpperCase());

    row.innerHTML = `
      <td>
        <div class="student-cell">
          <span class="table-avatar">${avatar}</span>
          <span><strong>${escapeHtml(name)}</strong><span>${escapeHtml(student.email || "")}</span></span>
        </div>
      </td>
      <td>${escapeHtml(student.course || "—")}</td>
      <td><span class="role-pill">${escapeHtml(normalizeRole(student.role))}</span></td>
      <td>${student.createdAt ? new Date(student.createdAt).toLocaleDateString() : "—"}</td>
      <td><button class="delete-button" type="button" data-delete="${escapeHtml(id || "")}">Delete</button></td>
    `;
    elements.studentTableBody.append(row);
  });
}

async function loadAdminStudents() {
  if (normalizeRole(state.user?.role || decodeRole(state.token)) !== "admin") {
    showToast("Administrator access is required.", "error");
    showView("profile");
    return;
  }

  setLoading(true);
  try {
    const payload = await apiRequest("/api/admin/students");
    state.allStudents = extractStudents(payload);
    renderAdminStudents(state.allStudents);
  } catch (error) {
    showToast(error.message, "error");
  } finally {
    setLoading(false);
  }
}

async function deleteStudent(id) {
  if (!id || !window.confirm("Delete this student account? This cannot be undone.")) {
    return;
  }

  setLoading(true);
  try {
    await apiRequest(`/api/admin/students/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    state.allStudents = state.allStudents.filter(
      (student) => (student._id || student.id) !== id,
    );
    renderAdminStudents(state.allStudents);
    showToast("Student account deleted.");
  } catch (error) {
    showToast(error.message, "error");
  } finally {
    setLoading(false);
  }
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function handleImageSelection(input, previewElement) {
  const file = input.files?.[0];
  if (!file) return;
  const error = validateImage(file);
  if (error) {
    showToast(error, "error");
    input.value = "";
    return;
  }

  const reader = new FileReader();
  reader.onload = () => {
    previewElement.innerHTML = `<img src="${reader.result}" alt="Profile preview">`;
  };
  reader.readAsDataURL(file);
}

document.querySelectorAll("[data-auth]").forEach((tab) => {
  tab.addEventListener("click", () => showAuth(tab.dataset.auth));
});

document.querySelectorAll("[data-password-toggle]").forEach((button) => {
  button.addEventListener("click", () => {
    const input = button.previousElementSibling;
    const isPassword = input.type === "password";
    input.type = isPassword ? "text" : "password";
    button.textContent = isPassword ? "Hide" : "Show";
  });
});

document.querySelectorAll("[data-view]").forEach((button) => {
  button.addEventListener("click", (event) => {
    event.preventDefault();
    showView(button.dataset.view);
  });
});

document.querySelector("#logoutButton").addEventListener("click", () => {
  clearAuth();
  showUnauthenticatedUi();
  showToast("You have been logged out.");
});

elements.loginForm.addEventListener("submit", handleLogin);
elements.forgotPasswordForm.addEventListener("submit", handleForgotPassword);
elements.resetPasswordForm.addEventListener("submit", handleResetPassword);
elements.registerForm.addEventListener("submit", handleRegister);
elements.imageForm.addEventListener("submit", handleProfileImage);

document.querySelector("#forgotPasswordLink").addEventListener("click", () => {
  recoveryEmail = elements.loginForm.elements.email.value.trim();
  elements.forgotPasswordForm.elements.email.value = recoveryEmail;
  showRecoveryForm("forgot");
});

document.querySelectorAll("[data-auth-back]").forEach((button) => {
  button.addEventListener("click", () => showAuth("login"));
});

document.querySelector("#requestAnotherToken").addEventListener("click", () => {
  elements.forgotPasswordForm.elements.email.value = recoveryEmail;
  showRecoveryForm("forgot");
});

elements.registerForm
  .querySelector('input[name="profileImage"]')
  .addEventListener("change", (event) => {
    handleImageSelection(event.currentTarget, document.querySelector("#registerPreview"));
  });

elements.imageForm
  .querySelector('input[name="profileImage"]')
  .addEventListener("change", (event) => {
    const file = event.currentTarget.files?.[0];
    if (!file) return;
    const error = validateImage(file);
    if (error) {
      showToast(error, "error");
      event.currentTarget.value = "";
      return;
    }
    elements.selectedFileName.textContent = file.name;
    elements.selectedFile.hidden = false;
  });

document.querySelector("#clearImage").addEventListener("click", () => {
  elements.imageForm.reset();
  elements.selectedFile.hidden = true;
});

document.querySelector("#refreshAdmin").addEventListener("click", loadAdminStudents);

document.querySelector("#studentSearch").addEventListener("input", (event) => {
  const query = event.currentTarget.value.trim().toLowerCase();
  const filtered = state.allStudents.filter((student) =>
    [student.name, student.email, student.course].some((value) =>
      String(value || "").toLowerCase().includes(query),
    ),
  );
  renderAdminStudents(filtered);
});

elements.studentTableBody.addEventListener("click", (event) => {
  const button = event.target.closest("[data-delete]");
  if (button) deleteStudent(button.dataset.delete);
});

["dragenter", "dragover"].forEach((eventName) => {
  elements.imageDropZone.addEventListener(eventName, (event) => {
    event.preventDefault();
    elements.imageDropZone.classList.add("dragging");
  });
});

["dragleave", "drop"].forEach((eventName) => {
  elements.imageDropZone.addEventListener(eventName, (event) => {
    event.preventDefault();
    elements.imageDropZone.classList.remove("dragging");
  });
});

elements.imageDropZone.addEventListener("drop", (event) => {
  const input = elements.imageForm.querySelector('input[name="profileImage"]');
  const transfer = new DataTransfer();
  Array.from(event.dataTransfer.files).forEach((file) => transfer.items.add(file));
  input.files = transfer.files;
  input.dispatchEvent(new Event("change", { bubbles: true }));
});

loadProfile();
