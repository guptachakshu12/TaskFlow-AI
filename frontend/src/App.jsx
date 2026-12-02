
import { useEffect, useState } from "react";
import "./App.css";

const API_URL = "https://taskflow-backend-6myt.onrender.com";

const emptyEmployeeForm = {
  name: "",
  email: "",
  password: "",
  manager_id: "",
};

const emptyManagerForm = {
  name: "",
  email: "",
  password: "",
};

const emptyTaskForm = {
  title: "",
  description: "",
  priority: "medium",
  due_date: "",
  assigned_to: "",
};

function App() {
  const [token, setToken] = useState(
    localStorage.getItem("access_token") || ""
  );

  const [user, setUser] = useState(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [tasks, setTasks] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [managers, setManagers] = useState([]);

  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [activePage, setActivePage] = useState("overview");

  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [chatLoading, setChatLoading] = useState(false);

  const [employeeForm, setEmployeeForm] = useState(emptyEmployeeForm);
  const [managerForm, setManagerForm] = useState(emptyManagerForm);
  const [taskForm, setTaskForm] = useState(emptyTaskForm);

  const isAdmin = user?.role === "admin";
  const isManager = user?.role === "manager";
  const isEmployee = user?.role === "employee";

  const firstName = user?.name?.split(" ")[0] || "User";

  useEffect(() => {
    if (token) {
      loadUser(token);
    }
  }, []);

  function authHeaders(authToken = token) {
    return {
      Authorization: `Bearer ${authToken}`,
    };
  }

  // -------------------------
  // LOAD CURRENT USER
  // -------------------------

  async function loadUser(authToken) {
    try {
      const response = await fetch(`${API_URL}/me`, {
        headers: authHeaders(authToken),
      });

      if (!response.ok) {
        throw new Error("Session expired. Please login again.");
      }

      const userData = await response.json();
      setUser(userData);

      if (userData.role === "admin") {
        await Promise.all([
          fetchManagers(authToken),
          fetchAdminEmployees(authToken),
        ]);

        setTasks([]);
      } else if (userData.role === "manager") {
        await Promise.all([
          fetchEmployees(authToken),
          fetchManagerTasks(authToken),
        ]);
      } else if (userData.role === "employee") {
        await fetchEmployeeTasks(authToken);
      } else {
        throw new Error("Invalid user role.");
      }
    } catch (err) {
      localStorage.removeItem("access_token");
      setToken("");
      setUser(null);
      setError(err.message);
    }
  }

  // -------------------------
  // LOGIN
  // -------------------------

  async function handleLogin(e) {
    e.preventDefault();

    setLoading(true);
    setError("");

    try {
      const formData = new URLSearchParams();

      formData.append("username", email);
      formData.append("password", password);

      const response = await fetch(`${API_URL}/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: formData,
      });

      if (!response.ok) {
        throw new Error("Invalid email or password.");
      }

      const data = await response.json();

      const authToken =
        typeof data === "string" ? data : data.access_token;

      if (!authToken) {
        throw new Error("No access token returned.");
      }

      localStorage.setItem("access_token", authToken);
      setToken(authToken);

      await loadUser(authToken);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  // -------------------------
  // FETCH MANAGERS - ADMIN
  // -------------------------

  async function fetchManagers(authToken = token) {
    try {
      const response = await fetch(`${API_URL}/admin/managers`, {
        headers: authHeaders(authToken),
      });

      if (!response.ok) {
        throw new Error("Unable to load managers.");
      }

      const data = await response.json();
      setManagers(data);
    } catch (err) {
      setError(err.message);
    }
  }

  // -------------------------
  // FETCH ALL EMPLOYEES - ADMIN
  // -------------------------

  async function fetchAdminEmployees(authToken = token) {
    try {
      const response = await fetch(`${API_URL}/admin/employees`, {
        headers: authHeaders(authToken),
      });

      if (!response.ok) {
        throw new Error("Unable to load employees.");
      }

      const data = await response.json();
      setEmployees(data);
    } catch (err) {
      setError(err.message);
    }
  }

  // -------------------------
  // FETCH EMPLOYEES - MANAGER
  // -------------------------

  async function fetchEmployees(authToken = token) {
    try {
      const response = await fetch(`${API_URL}/manager/employees`, {
        headers: authHeaders(authToken),
      });

      if (!response.ok) {
        throw new Error("Unable to load employees.");
      }

      const data = await response.json();
      setEmployees(data);
    } catch (err) {
      setError(err.message);
    }
  }

  // -------------------------
  // FETCH MANAGER TASKS
  // -------------------------

  async function fetchManagerTasks(authToken = token) {
    try {
      const response = await fetch(`${API_URL}/tasks/manager`, {
        headers: authHeaders(authToken),
      });

      if (!response.ok) {
        throw new Error("Unable to load manager tasks.");
      }

      const data = await response.json();
      setTasks(data);
    } catch (err) {
      setError(err.message);
    }
  }

  // -------------------------
  // FETCH EMPLOYEE TASKS
  // -------------------------

  async function fetchEmployeeTasks(authToken = token) {
    try {
      const response = await fetch(`${API_URL}/tasks/employee`, {
        headers: authHeaders(authToken),
      });

      if (!response.ok) {
        throw new Error("Unable to load employee tasks.");
      }

      const data = await response.json();
      setTasks(data);
    } catch (err) {
      setError(err.message);
    }
  }

  // -------------------------
  // REFRESH DATA
  // -------------------------

  async function refreshData() {
    setRefreshing(true);
    setError("");

    try {
      if (isAdmin) {
        await Promise.all([
          fetchManagers(),
          fetchAdminEmployees(),
        ]);
      } else if (isManager) {
        await Promise.all([
          fetchEmployees(),
          fetchManagerTasks(),
        ]);
      } else if (isEmployee) {
        await fetchEmployeeTasks();
      }
    } finally {
      setRefreshing(false);
    }
  }

  // -------------------------
  // CREATE MANAGER - ADMIN
  // -------------------------

  async function createManager(e) {
    e.preventDefault();

    setError("");
    setSuccess("");

    try {
      const response = await fetch(`${API_URL}/admin/create-manager`, {
        method: "POST",
        headers: {
          ...authHeaders(),
          "Content-Type": "application/json",
        },
        body: JSON.stringify(managerForm),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Could not create manager.");
      }

      setSuccess("Manager created successfully!");
      setManagerForm(emptyManagerForm);

      await fetchManagers();
      setActivePage("managers");
    } catch (err) {
      setError(err.message);
    }
  }

  // -------------------------
  // CREATE EMPLOYEE - ADMIN ONLY
  // -------------------------

  async function createEmployee(e) {
    e.preventDefault();

    setError("");
    setSuccess("");

    try {
      const payload = {
        name: employeeForm.name,
        email: employeeForm.email,
        password: employeeForm.password,
        manager_id: Number(employeeForm.manager_id),
      };

      const response = await fetch(`${API_URL}/admin/create-employee`, {
        method: "POST",
        headers: {
          ...authHeaders(),
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Could not create employee.");
      }

      setSuccess("Employee created successfully!");
      setEmployeeForm(emptyEmployeeForm);

      await fetchAdminEmployees();
      await fetchManagers();

      setActivePage("employees");
    } catch (err) {
      setError(err.message);
    }
  }

  // -------------------------
  // CREATE TASK - MANAGER
  // -------------------------

  async function createTask(e) {
    e.preventDefault();

    setError("");
    setSuccess("");

    try {
      const payload = {
        title: taskForm.title,
        description: taskForm.description || null,
        priority: taskForm.priority,
        due_date: taskForm.due_date
          ? new Date(taskForm.due_date).toISOString()
          : null,
        assigned_to: Number(taskForm.assigned_to),
      };

      const response = await fetch(`${API_URL}/tasks/create`, {
        method: "POST",
        headers: {
          ...authHeaders(),
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Could not create task.");
      }

      setSuccess("Task assigned successfully!");
      setTaskForm(emptyTaskForm);

      await fetchManagerTasks();
      setActivePage("tasks");
    } catch (err) {
      setError(err.message);
    }
  }

  // -------------------------
  // UPDATE TASK STATUS
  // -------------------------

  async function updateTaskStatus(taskId, newStatus) {
    setError("");

    try {
      const response = await fetch(
        `${API_URL}/tasks/${taskId}/status`,
        {
          method: "PUT",
          headers: {
            ...authHeaders(),
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            status: newStatus,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Could not update task status.");
      }

      setTasks((previous) =>
        previous.map((task) =>
          task.id === taskId ? data : task
        )
      );
    } catch (err) {
      setError(err.message);
    }
  }

  // -------------------------
  // AI ASSISTANT
  // -------------------------

  async function sendMessage(e) {
    e.preventDefault();

    if (!question.trim() || chatLoading) return;

    const userQuestion = question.trim();

    setMessages((previous) => [
      ...previous,
      {
        type: "user",
        text: userQuestion,
      },
    ]);

    setQuestion("");
    setChatLoading(true);

    try {
      const response = await fetch(`${API_URL}/chat/`, {
        method: "POST",
        headers: {
          ...authHeaders(),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          question: userQuestion,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "AI assistant request failed."
        );
      }

      setMessages((previous) => [
        ...previous,
        {
          type: "ai",
          text: data.answer || "No answer received.",
        },
      ]);
    } catch (err) {
      setMessages((previous) => [
        ...previous,
        {
          type: "ai",
          text: err.message,
        },
      ]);
    } finally {
      setChatLoading(false);
    }
  }

  // -------------------------
  // LOGOUT
  // -------------------------

  function handleLogout() {
    localStorage.removeItem("access_token");

    setToken("");
    setUser(null);

    setTasks([]);
    setEmployees([]);
    setManagers([]);
    setMessages([]);

    setEmail("");
    setPassword("");

    setEmployeeForm(emptyEmployeeForm);
    setManagerForm(emptyManagerForm);
    setTaskForm(emptyTaskForm);

    setError("");
    setSuccess("");

    setActivePage("overview");
  }

  // -------------------------
  // DASHBOARD STATISTICS
  // -------------------------

  const pendingTasks = tasks.filter(
    (task) => task.status === "pending"
  ).length;

  const progressTasks = tasks.filter(
    (task) => task.status === "in_progress"
  ).length;

  const completedTasks = tasks.filter(
    (task) => task.status === "completed"
  ).length;

  const stats = [
    {
      title: isManager ? "Total Employees" : "Total Tasks",
      value: isManager ? employees.length : tasks.length,
      icon: "♙",
      color: "purple",
      description: isManager
        ? "Your team members"
        : "All assigned tasks",
    },
    {
      title: "Pending",
      value: pendingTasks,
      icon: "◷",
      color: "orange",
      description: "Waiting to start",
    },
    {
      title: "In Progress",
      value: progressTasks,
      icon: "↗",
      color: "blue",
      description: "Currently working",
    },
    {
      title: "Completed",
      value: completedTasks,
      icon: "✓",
      color: "green",
      description: "Successfully finished",
    },
  ];

  const pageTitles = {
    overview: "Dashboard Overview",
    managers: "Manager Management",
    createManager: "Create Manager",
    employees: "Employee Management",
    createEmployee: "Create Employee",
    tasks: isManager ? "Team Tasks" : "My Tasks",
    createTask: "Assign New Task",
    assistant: "AI Assistant",
  };

  // -------------------------
  // LOGIN SCREEN
  // -------------------------

  if (!token || !user) {
    return (
      <div className="login-page">
        <div className="login-decoration decoration-one" />
        <div className="login-decoration decoration-two" />

        <div className="login-card">
          <div className="brand-logo login-logo">T</div>

          <h1>
            TaskFlow <span>AI</span>
          </h1>

          <p className="login-tagline">
            Smart work. Better productivity.
          </p>

          <div className="login-heading">
            <h2>Welcome back!</h2>
            <p>Sign in to continue to your workspace.</p>
          </div>

          <form onSubmit={handleLogin}>
            <label>Email address</label>
            <input
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <label>Password</label>
            <input
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            <button
              className="login-button"
              type="submit"
              disabled={loading}
            >
              {loading ? "Signing in..." : "Sign In →"}
            </button>
          </form>

          {error && (
            <p className="error login-error">{error}</p>
          )}

          <p className="login-footer">
            AI-powered productivity workspace
          </p>
        </div>
      </div>
    );
  }

  // -------------------------
  // ROLE-BASED NAVIGATION
  // -------------------------

  const navItems = isAdmin
    ? [
        ["overview", "▦", "Dashboard"],
        ["managers", "♙", "Managers"],
        ["createManager", "+", "Create Manager"],
        ["employees", "♙", "Employees"],
        ["createEmployee", "+", "Create Employee"],
        ["assistant", "✧", "AI Assistant"],
      ]
    : isManager
    ? [
        ["overview", "▦", "Dashboard"],
        ["employees", "♙", "Employees"],
        ["tasks", "☷", "Team Tasks"],
        ["createTask", "+", "Assign Task"],
        ["assistant", "✧", "AI Assistant"],
      ]
    : [
        ["overview", "▦", "Dashboard"],
        ["tasks", "☷", "My Tasks"],
        ["assistant", "✧", "AI Assistant"],
      ];

  // -------------------------
  // MAIN DASHBOARD
  // -------------------------

  return (
    <div className="dashboard">

      {/* SIDEBAR */}

      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="brand-logo">T</div>

          <div>
            <h2>
              TaskFlow <span>AI</span>
            </h2>

            <p>
              {isAdmin
                ? "ADMIN WORKSPACE"
                : isManager
                ? "MANAGER WORKSPACE"
                : "EMPLOYEE WORKSPACE"}
            </p>
          </div>
        </div>

        <div className="nav-label">WORKSPACE</div>

        <nav className="sidebar-nav">
          {navItems.map(([id, icon, label]) => (
            <button
              key={id}
              className={`nav-link ${
                activePage === id ? "active" : ""
              }`}
              onClick={() => {
                setActivePage(id);
                setError("");
                setSuccess("");
              }}
            >
              <span className="nav-icon">{icon}</span>

              {label}

              {id === "tasks" && (
                <span className="nav-count">
                  {tasks.length}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-help">
          <div className="help-icon">✦</div>

          <h3>Need assistance?</h3>

          <p>
            Get smart answers about your workspace with AI.
          </p>

          <button
            onClick={() => setActivePage("assistant")}
          >
            Ask AI Assistant →
          </button>
        </div>

        <div className="sidebar-bottom">
          <div className="profile">
            <div className="avatar">
              {user.name?.charAt(0)?.toUpperCase() || "U"}
            </div>

            <div className="profile-info">
              <strong>{user.name}</strong>
              <small>{user.role}</small>
            </div>
          </div>

          <button
            className="logout-btn"
            onClick={handleLogout}
          >
            ↪ Logout
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}

      <main className="main-content">

        {/* TOPBAR */}

        <header className="topbar">
          <div>
            <div className="breadcrumb">
              Workspace / {pageTitles[activePage]}
            </div>

            <h1>{pageTitles[activePage]}</h1>

            <p>
              {isAdmin
                ? "Manage your organization and user accounts."
                : isManager
                ? "Manage your team and track productivity."
                : "Stay organized and make today productive."}
            </p>
          </div>

          <div className="topbar-profile">
            <div className="online-indicator" />

            <div className="top-avatar">
              {user.name?.charAt(0)?.toUpperCase() || "U"}
            </div>

            <div className="top-profile-info">
              <strong>{user.name}</strong>
              <small>{user.role}</small>
            </div>
          </div>
        </header>

        {error && (
          <div className="error dashboard-error">
            {error}
          </div>
        )}

        {success && (
          <div className="success-message">
            ✓ {success}
          </div>
        )}

        {/* =========================
            DASHBOARD OVERVIEW
        ========================= */}

        {activePage === "overview" && (
          <>
            <section className="welcome-banner">
              <div className="welcome-content">
                <span className="welcome-label">
                  {isAdmin
                    ? "ADMIN WORKSPACE"
                    : isManager
                    ? "MANAGER WORKSPACE"
                    : "YOUR WORKSPACE"}
                </span>

                <h2>
                  Hello, {firstName}! <span>✦</span>
                </h2>

                <p>
                  {isAdmin
                    ? "Welcome to TaskFlow AI. Manage managers, employees and your organization."
                    : isManager
                    ? "Your team workspace is ready. Let's make great progress today."
                    : "Stay focused, manage your tasks, and make today productive."}
                </p>

                <button
                  className="welcome-button"
                  onClick={() =>
                    setActivePage(
                      isAdmin
                        ? "createManager"
                        : "tasks"
                    )
                  }
                >
                  {isAdmin
                    ? "Create Manager"
                    : isManager
                    ? "View Team Tasks"
                    : "View My Tasks"} →
                </button>
              </div>

              <div className="welcome-art">✦</div>
            </section>

            {/* ADMIN OVERVIEW */}

            {isAdmin ? (
              <section className="manager-quick-actions">
                <div className="section-heading">
                  <div>
                    <span className="eyebrow">
                      ADMINISTRATION
                    </span>

                    <h2>Manage Your Organization</h2>

                    <p>
                      Create managers and employees and manage your organization.
                    </p>
                  </div>

                  <button
                    className="refresh-btn"
                    onClick={refreshData}
                    disabled={refreshing}
                  >
                    ⟳ {refreshing ? "Refreshing..." : "Refresh"}
                  </button>
                </div>

                <div className="quick-action-grid">
                  <button
                    onClick={() => setActivePage("createManager")}
                  >
                    <span>♙</span>
                    <strong>Create Manager</strong>
                    <small>Add a manager to the organization</small>
                  </button>

                  <button
                    onClick={() => setActivePage("createEmployee")}
                  >
                    <span>＋</span>
                    <strong>Create Employee</strong>
                    <small>Assign an employee to a manager</small>
                  </button>

                  <button
                    onClick={() => setActivePage("managers")}
                  >
                    <span>☷</span>
                    <strong>View Managers</strong>
                    <small>See all organization managers</small>
                  </button>

                  <button
                    onClick={() => setActivePage("employees")}
                  >
                    <span>♙</span>
                    <strong>View Employees</strong>
                    <small>See all registered employees</small>
                  </button>

                  <button
                    onClick={() => setActivePage("assistant")}
                  >
                    <span>✧</span>
                    <strong>AI Assistant</strong>
                    <small>Ask questions using AI</small>
                  </button>
                </div>
              </section>
            ) : (
              <>
                {/* MANAGER AND EMPLOYEE STATISTICS */}

                <section className="stats-section">
                  <div className="section-title">
                    <h2>
                      {isManager
                        ? "Team Overview"
                        : "Task Overview"}
                    </h2>

                    <p>Track productivity at a glance</p>
                  </div>

                  <div className="stats-grid">
                    {stats.map((stat) => (
                      <div
                        className="stat-card"
                        key={stat.title}
                      >
                        <div className="stat-top">
                          <div
                            className={`stat-icon ${stat.color}`}
                          >
                            {stat.icon}
                          </div>

                          <span className="stat-indicator">
                            ●
                          </span>
                        </div>

                        <h3>{stat.value}</h3>

                        <strong>{stat.title}</strong>

                        <p>{stat.description}</p>
                      </div>
                    ))}
                  </div>
                </section>

                {/* MANAGER QUICK ACTIONS */}

                {isManager && (
                  <section className="manager-quick-actions">
                    <div className="section-heading">
                      <div>
                        <span className="eyebrow">
                          QUICK ACTIONS
                        </span>

                        <h2>Manage Your Team</h2>

                        <p>
                          Everything you need to keep your team moving.
                        </p>
                      </div>
                    </div>

                    <div className="quick-action-grid">

                      <button
                        onClick={() => setActivePage("createTask")}
                      >
                        <span>＋</span>
                        <strong>Assign a Task</strong>
                        <small>Give work to an employee</small>
                      </button>

                      <button
                        onClick={() => setActivePage("employees")}
                      >
                        <span>☷</span>
                        <strong>View Employees</strong>
                        <small>See your team members</small>
                      </button>

                      <button
                        onClick={() => setActivePage("assistant")}
                      >
                        <span>✧</span>
                        <strong>Ask AI Assistant</strong>
                        <small>Get insights about your work</small>
                      </button>

                    </div>
                  </section>
                )}

                {/* RECENT TASKS */}

                <section className="tasks-section">
                  <div className="section-heading">
                    <div>
                      <span className="eyebrow">
                        {isManager
                          ? "TEAM ACTIVITY"
                          : "YOUR WORK"}
                      </span>

                      <h2>
                        {isManager
                          ? "Recent Team Tasks"
                          : "My Tasks"}
                      </h2>

                      <p>
                        {isManager
                          ? "Monitor tasks assigned to your employees."
                          : "Tasks assigned to you by your manager."}
                      </p>
                    </div>

                    <button
                      className="refresh-btn"
                      onClick={refreshData}
                      disabled={refreshing}
                    >
                      ⟳ {refreshing ? "Refreshing..." : "Refresh"}
                    </button>
                  </div>

                  <TaskList
                    tasks={tasks.slice(0, 5)}
                    isManager={isManager}
                    onStatusChange={updateTaskStatus}
                  />
                </section>
              </>
            )}
          </>
        )}

        {/* =========================
            CREATE MANAGER - ADMIN
        ========================= */}

        {activePage === "createManager" && isAdmin && (
          <section className="form-panel">
            <div className="form-panel-heading">
              <div className="form-icon">♙</div>

              <div>
                <h2>Create Manager Account</h2>
                <p>
                  Add a new manager to your organization.
                </p>
              </div>
            </div>

            <form
              onSubmit={createManager}
              className="manager-form"
            >
              <label>Full name</label>

              <input
                placeholder="Enter manager name"
                value={managerForm.name}
                onChange={(e) =>
                  setManagerForm({
                    ...managerForm,
                    name: e.target.value,
                  })
                }
                required
              />

              <label>Email address</label>

              <input
                type="email"
                placeholder="manager@example.com"
                value={managerForm.email}
                onChange={(e) =>
                  setManagerForm({
                    ...managerForm,
                    email: e.target.value,
                  })
                }
                required
              />

              <label>Password</label>

              <input
                type="password"
                minLength={8}
                placeholder="Minimum 8 characters"
                value={managerForm.password}
                onChange={(e) =>
                  setManagerForm({
                    ...managerForm,
                    password: e.target.value,
                  })
                }
                required
              />

              <button
                type="submit"
                className="primary-action"
              >
                Create Manager →
              </button>
            </form>
          </section>
        )}

        {/* =========================
            MANAGER LIST - ADMIN
        ========================= */}

        {activePage === "managers" && isAdmin && (
          <section className="manager-section">
            <div className="section-heading">
              <div>
                <span className="eyebrow">
                  ORGANIZATION
                </span>

                <h2>All Managers</h2>

                <p>
                  View managers and the employees assigned to them.
                </p>
              </div>

              <button
                className="primary-action"
                onClick={() => setActivePage("createManager")}
              >
                + Create Manager
              </button>
            </div>

            <div className="employee-grid">
              {managers.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-icon">♙</div>
                  <h3>No managers yet</h3>
                  <p>
                    Create your first manager account.
                  </p>
                </div>
              ) : (
                managers.map((manager) => (
                  <div
                    className="employee-card"
                    key={manager.id}
                  >
                    <div className="employee-card-top">
                      <div className="employee-avatar">
                        {manager.name?.charAt(0)?.toUpperCase()}
                      </div>

                      <span className="employee-role">
                        MANAGER
                      </span>
                    </div>

                    <h3>{manager.name}</h3>
                    <p>{manager.email}</p>

                    <div className="employee-metrics">
                      <div>
                        <strong>
                          {manager.total_employees ?? 0}
                        </strong>

                        <small>Employees</small>
                      </div>

                      <div>
                        <strong>{manager.id}</strong>
                        <small>Manager ID</small>
                      </div>
                    </div>

                    <button
                      onClick={() => {
                        setActivePage("employees");
                      }}
                    >
                      View employees →
                    </button>
                  </div>
                ))
              )}
            </div>
          </section>
        )}

        {/* =========================
            CREATE EMPLOYEE - ADMIN
        ========================= */}

        {activePage === "createEmployee" && isAdmin && (
          <section className="form-panel">
            <div className="form-panel-heading">
              <div className="form-icon">♙</div>

              <div>
                <h2>Create Employee Account</h2>

                <p>
                  Create an employee and assign them to a manager.
                </p>
              </div>
            </div>

            {managers.length === 0 ? (
              <div className="empty-state">
                <h3>No managers available</h3>

                <p>
                  Create a manager before creating an employee.
                </p>

                <button
                  className="primary-action"
                  onClick={() => setActivePage("createManager")}
                >
                  Create Manager
                </button>
              </div>
            ) : (
              <form
                onSubmit={createEmployee}
                className="manager-form"
              >
                <label>Full name</label>

                <input
                  placeholder="Enter employee name"
                  value={employeeForm.name}
                  onChange={(e) =>
                    setEmployeeForm({
                      ...employeeForm,
                      name: e.target.value,
                    })
                  }
                  required
                />

                <label>Email address</label>

                <input
                  type="email"
                  placeholder="employee@example.com"
                  value={employeeForm.email}
                  onChange={(e) =>
                    setEmployeeForm({
                      ...employeeForm,
                      email: e.target.value,
                    })
                  }
                  required
                />

                <label>Temporary password</label>

                <input
                  type="password"
                  minLength={8}
                  placeholder="Minimum 8 characters"
                  value={employeeForm.password}
                  onChange={(e) =>
                    setEmployeeForm({
                      ...employeeForm,
                      password: e.target.value,
                    })
                  }
                  required
                />

                <label>Assign to Manager</label>

                <select
                  value={employeeForm.manager_id}
                  onChange={(e) =>
                    setEmployeeForm({
                      ...employeeForm,
                      manager_id: e.target.value,
                    })
                  }
                  required
                >
                  <option value="">
                    Select Manager
                  </option>

                  {managers.map((manager) => (
                    <option
                      key={manager.id}
                      value={manager.id}
                    >
                      {manager.name} — {manager.email}
                    </option>
                  ))}
                </select>

                <button
                  type="submit"
                  className="primary-action"
                >
                  Create Employee →
                </button>
              </form>
            )}
          </section>
        )}

        {/* =========================
            EMPLOYEE LIST
        ========================= */}

        {activePage === "employees" &&
          (isAdmin || isManager) && (
            <section className="manager-section">
              <div className="section-heading">
                <div>
                  <span className="eyebrow">
                    {isAdmin
                      ? "ORGANIZATION"
                      : "YOUR TEAM"}
                  </span>

                  <h2>
                    {isAdmin
                      ? "All Employees"
                      : "Your Employees"}
                  </h2>

                  <p>
                    {isAdmin
                      ? "All employees registered in the organization."
                      : "Employees registered under your management."}
                  </p>
                </div>

                {isAdmin && (
                  <button
                    className="primary-action"
                    onClick={() => setActivePage("createEmployee")}
                  >
                    + Create Employee
                  </button>
                )}
              </div>

              <div className="employee-grid">
                {employees.length === 0 ? (
                  <div className="empty-state">
                    <div className="empty-icon">♙</div>

                    <h3>No employees yet</h3>

                    <p>
                      {isAdmin
                        ? "Create an employee and assign them to a manager."
                        : "Your team members will appear here."}
                    </p>

                    {isAdmin && (
                      <button
                        className="primary-action"
                        onClick={() => setActivePage("createEmployee")}
                      >
                        Create Employee
                      </button>
                    )}
                  </div>
                ) : (
                  employees.map((employee) => {
                    const employeeTasks = isManager
                      ? tasks.filter(
                          (task) =>
                            task.assigned_to === employee.id
                        )
                      : [];

                    const done = employeeTasks.filter(
                      (task) => task.status === "completed"
                    ).length;

                    return (
                      <div
                        className="employee-card"
                        key={employee.id}
                      >
                        <div className="employee-card-top">
                          <div className="employee-avatar">
                            {employee.name?.charAt(0)?.toUpperCase()}
                          </div>

                          <span className="employee-role">
                            EMPLOYEE
                          </span>
                        </div>

                        <h3>{employee.name}</h3>
                        <p>{employee.email}</p>

                        {isAdmin ? (
                          <div className="employee-metrics">
                            <div>
                              <strong>
                                {employee.manager_name || "Unassigned"}
                              </strong>

                              <small>Manager</small>
                            </div>

                            <div>
                              <strong>{employee.id}</strong>
                              <small>Employee ID</small>
                            </div>
                          </div>
                        ) : (
                          <div className="employee-metrics">
                            <div>
                              <strong>
                                {employeeTasks.length}
                              </strong>

                              <small>Assigned tasks</small>
                            </div>

                            <div>
                              <strong>{done}</strong>
                              <small>Completed</small>
                            </div>
                          </div>
                        )}

                        {isManager && (
                          <button
                            onClick={() => setActivePage("tasks")}
                          >
                            View team tasks →
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </section>
          )}

        {/* =========================
            ASSIGN TASK - MANAGER
        ========================= */}

        {activePage === "createTask" && isManager && (
          <section className="form-panel">
            <div className="form-panel-heading">
              <div className="form-icon">＋</div>

              <div>
                <h2>Assign a New Task</h2>

                <p>
                  Create a task and assign it to one of your employees.
                </p>
              </div>
            </div>

            {employees.length === 0 ? (
              <div className="empty-state">
                <h3>No employees available</h3>

                <p>
                  Contact your admin to add employees to your team.
                </p>
              </div>
            ) : (
              <form
                onSubmit={createTask}
                className="manager-form"
              >
                <label>Task title</label>

                <input
                  placeholder="e.g. Complete frontend dashboard"
                  value={taskForm.title}
                  onChange={(e) =>
                    setTaskForm({
                      ...taskForm,
                      title: e.target.value,
                    })
                  }
                  required
                />

                <label>Description</label>

                <textarea
                  rows="4"
                  placeholder="Describe the task and expected outcome..."
                  value={taskForm.description}
                  onChange={(e) =>
                    setTaskForm({
                      ...taskForm,
                      description: e.target.value,
                    })
                  }
                />

                <label>Assign to employee</label>

                <select
                  value={taskForm.assigned_to}
                  onChange={(e) =>
                    setTaskForm({
                      ...taskForm,
                      assigned_to: e.target.value,
                    })
                  }
                  required
                >
                  <option value="">
                    Select employee
                  </option>

                  {employees.map((employee) => (
                    <option
                      key={employee.id}
                      value={employee.id}
                    >
                      {employee.name} — {employee.email}
                    </option>
                  ))}
                </select>

                <label>Priority</label>

                <select
                  value={taskForm.priority}
                  onChange={(e) =>
                    setTaskForm({
                      ...taskForm,
                      priority: e.target.value,
                    })
                  }
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>

                <label>Due date</label>

                <input
                  type="datetime-local"
                  value={taskForm.due_date}
                  onChange={(e) =>
                    setTaskForm({
                      ...taskForm,
                      due_date: e.target.value,
                    })
                  }
                />

                <button
                  type="submit"
                  className="primary-action"
                >
                  Assign Task →
                </button>
              </form>
            )}
          </section>
        )}

        {/* =========================
            TASK LIST
        ========================= */}

        {activePage === "tasks" &&
          (isManager || isEmployee) && (
            <section className="tasks-section">
              <div className="section-heading">
                <div>
                  <span className="eyebrow">
                    {isManager
                      ? "TEAM MANAGEMENT"
                      : "YOUR WORK"}
                  </span>

                  <h2>
                    {isManager
                      ? "All Team Tasks"
                      : "My Assigned Tasks"}
                  </h2>

                  <p>
                    {isManager
                      ? "Track the progress of tasks assigned to your employees."
                      : "Manage the status of your assigned work."}
                  </p>
                </div>

                <button
                  className="refresh-btn"
                  onClick={refreshData}
                  disabled={refreshing}
                >
                  ⟳ {refreshing ? "Refreshing..." : "Refresh"}
                </button>
              </div>

              <TaskList
                tasks={tasks}
                isManager={isManager}
                onStatusChange={updateTaskStatus}
              />
            </section>
          )}

        {/* =========================
            AI ASSISTANT
        ========================= */}

        {activePage === "assistant" && (
          <section className="chat-section">
            <div className="section-heading">
              <div>
                <span className="eyebrow">
                  POWERED BY RAG
                </span>

                <h2>AI Task Assistant</h2>

                <p>
                  Ask questions about your workspace and productivity.
                </p>
              </div>

              <div className="ai-status">
                <span /> AI Online
              </div>
            </div>

            <div className="chat-box">
              <div className="chat-header">
                <div className="chat-avatar">✦</div>

                <div>
                  <strong>TaskFlow AI Assistant</strong>

                  <small>
                    <span /> Ready to help you
                  </small>
                </div>
              </div>

              <div className="chat-messages">
                {messages.length === 0 && (
                  <div className="chat-welcome">
                    <div className="ai-welcome-icon">✦</div>

                    <h3>Hello, {firstName}!</h3>

                    <p>
                      {isAdmin
                        ? "Ask me questions about your TaskFlow workspace and administration."
                        : isManager
                        ? "Ask about your team, employee tasks, pending work or overall progress."
                        : "Ask me about your assigned tasks, deadlines or progress."}
                    </p>

                    <div className="suggestion-list">
                      {(isAdmin
                        ? [
                            "How can I manage my organization?",
                            "How do I create a manager?",
                            "Explain the TaskFlow AI system",
                          ]
                        : isManager
                        ? [
                            "Summarize my team's tasks",
                            "Which tasks are pending?",
                            "Show team progress",
                          ]
                        : [
                            "Show my pending tasks",
                            "What are my upcoming deadlines?",
                            "Summarize my progress",
                          ]
                      ).map((text) => (
                        <button
                          key={text}
                          type="button"
                          onClick={() => setQuestion(text)}
                        >
                          {text}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {messages.map((message, index) => (
                  <div
                    key={index}
                    className={`message ${message.type}`}
                  >
                    <strong>
                      {message.type === "user"
                        ? "You"
                        : "✦ TaskFlow AI"}
                    </strong>

                    <p>{message.text}</p>
                  </div>
                ))}

                {chatLoading && (
                  <div className="message ai">
                    <strong>✦ TaskFlow AI</strong>
                    <p className="chat-loading">
                      Thinking...
                    </p>
                  </div>
                )}
              </div>

              <form
                className="chat-form"
                onSubmit={sendMessage}
              >
                <input
                  placeholder="Ask anything about your work..."
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  disabled={chatLoading}
                />

                <button
                  type="submit"
                  disabled={chatLoading || !question.trim()}
                >
                  {chatLoading ? "..." : "Send ↗"}
                </button>
              </form>

              <p className="chat-disclaimer">
                ✦ AI responses are generated using your available task information.
              </p>
            </div>
          </section>
        )}

        {/* FOOTER */}

        <footer className="dashboard-footer">
          <span>© 2026 TaskFlow AI</span>
          <span>Made for smarter productivity ✦</span>
        </footer>

      </main>
    </div>
  );
}

// ===================================
// TASK LIST COMPONENT
// ===================================

function TaskList({
  tasks,
  isManager,
  onStatusChange,
}) {
  if (!tasks.length) {
    return (
      <div className="empty-state">
        <div className="empty-icon">☷</div>

        <h3>No tasks found</h3>

        <p>
          {isManager
            ? "Tasks assigned to your employees will appear here."
            : "Your assigned tasks will appear here."}
        </p>
      </div>
    );
  }

  return (
    <div className="task-list">
      {tasks.map((task) => (
        <div
          className="task-card"
          key={task.id}
        >
          <div className="task-main">
            <div className="task-check">✓</div>

            <div className="task-info">
              <h3>{task.title}</h3>

              <p>
                {task.description ||
                  "No description provided."}
              </p>

              <div className="task-meta">
                <span
                  className={`priority priority-${(
                    task.priority || "medium"
                  ).toLowerCase()}`}
                >
                  ● {task.priority || "Medium"} priority
                </span>

                <span className="due-date">
                  ◷ Due:{" "}
                  {task.due_date
                    ? new Date(task.due_date).toLocaleString()
                    : "Not specified"}
                </span>

                {isManager && (
                  <span className="due-date">
                    Employee ID: {task.assigned_to}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="task-actions">
            <span
              className={`status status-${task.status}`}
            >
              {(task.status || "pending").replace("_", " ")}
            </span>

            {!isManager && (
              <select
                aria-label={`Update status for ${task.title}`}
                value={task.status}
                onChange={(e) =>
                  onStatusChange(
                    task.id,
                    e.target.value
                  )
                }
              >
                <option value="pending">Pending</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
              </select>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

export default App;
