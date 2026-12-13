import { useEffect, useMemo, useState } from "react";
import {
  Link,
  NavLink,
  Navigate,
  Outlet,
  Route,
  Routes,
  useNavigate,
  useParams,
} from "react-router-dom";

const STORAGE_KEY = "assignment6a.tasks";
const USER_KEY = "assignment6a.user";
const DEFAULT_DUE_DATE = "2026-08-28T23:59";
const priorities = ["High", "Medium", "Low"];
const categories = ["Academic", "Personal"];
const statuses = ["Raised", "Pending", "Closed"];

function readTasks() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : [];
  } catch (error) {
    if (error instanceof SyntaxError) {
      localStorage.removeItem(STORAGE_KEY);
      return [];
    }
    throw error;
  }
}

function App() {
  const [tasks, setTasks] = useState(readTasks);
  const [user, setUser] = useState(() => sessionStorage.getItem(USER_KEY));

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  }, [tasks]);

  function signIn(name) {
    sessionStorage.setItem(USER_KEY, name);
    setUser(name);
  }

  function signOut() {
    sessionStorage.removeItem(USER_KEY);
    setUser(null);
  }

  function saveTask(task) {
    setTasks((current) => {
      const exists = current.some((item) => item.id === task.id);
      return exists
        ? current.map((item) => (item.id === task.id ? task : item))
        : [task, ...current];
    });
  }

  function updateStatus(id, status) {
    setTasks((current) =>
      current.map((task) => (task.id === id ? { ...task, status } : task)),
    );
  }

  function deleteTask(id) {
    setTasks((current) => current.filter((task) => task.id !== id));
  }

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <LoginPage onLogin={signIn} />} />
      <Route
        path="/"
        element={
          <ProtectedRoute user={user}>
            <AppLayout user={user} onSignOut={signOut} />
          </ProtectedRoute>
        }
      >
        <Route index element={<DashboardPage tasks={tasks} onStatusChange={updateStatus} />} />
        <Route path="tasks" element={<TasksPage tasks={tasks} onStatusChange={updateStatus} onDelete={deleteTask} />} />
        <Route path="tasks/new" element={<TaskFormPage onSave={saveTask} />} />
        <Route path="tasks/:taskId" element={<TaskDetailsPage tasks={tasks} onStatusChange={updateStatus} onDelete={deleteTask} />} />
        <Route path="tasks/:taskId/edit" element={<TaskFormPage tasks={tasks} onSave={saveTask} />} />
        <Route path="completed" element={<CompletedPage tasks={tasks} onStatusChange={updateStatus} onDelete={deleteTask} />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}

function ProtectedRoute({ user, children }) {
  return user ? children : <Navigate to="/login" replace />;
}

function LoginPage({ onLogin }) {
  const [name, setName] = useState("");

  function submit(event) {
    event.preventDefault();
    const trimmedName = name.trim();
    if (trimmedName) onLogin(trimmedName);
  }

  return (
    <main className="login-screen">
      <form className="login-card" onSubmit={submit}>
        <div className="brand-mark">✓</div>
        <p className="eyebrow">WELCOME BACK</p>
        <h1>Your work, in focus.</h1>
        <p className="muted">Sign in to open your personal task workspace.</p>
        <label htmlFor="display-name">Your name</label>
        <input
          id="display-name"
          autoComplete="name"
          placeholder="e.g. Alex"
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
        />
        <button className="button button-primary full-width" type="submit">Continue to tasks</button>
        <p className="fine-print">Demo sign-in for this assignment. No password is required.</p>
      </form>
    </main>
  );
}

function AppLayout({ user, onSignOut }) {
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link className="brand" to="/">
          <span className="brand-mark">✓</span>
          <span>daymark<span className="brand-period">.</span></span>
        </Link>
        <div className="nav-section-label">WORKSPACE</div>
        <nav className="main-nav" aria-label="Main navigation">
          <NavLink to="/" end className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}>
            <span className="nav-icon">⌂</span> Dashboard
          </NavLink>
          <NavLink to="/tasks" className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}>
            <span className="nav-icon">▤</span> All tasks
          </NavLink>
          <NavLink to="/completed" className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}>
            <span className="nav-icon">✓</span> Completed
          </NavLink>
        </nav>
        <Link className="sidebar-add" to="/tasks/new"><span>＋</span> Add a task</Link>
        <div className="sidebar-bottom">
          <div className="avatar">{user?.charAt(0).toUpperCase()}</div>
          <div className="user-copy"><strong>{user}</strong><span>Personal workspace</span></div>
          <button className="icon-button sign-out" onClick={onSignOut} title="Sign out" aria-label="Sign out">↪</button>
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <div className="breadcrumb">Workspace <span>/</span> <strong>My tasks</strong></div>
          <div className="topbar-date">{new Intl.DateTimeFormat("en", { weekday: "short", month: "short", day: "numeric" }).format(new Date())}</div>
        </header>
        <main className="page-content"><Outlet /></main>
      </div>
    </div>
  );
}

function DashboardPage({ tasks, onStatusChange }) {
  const active = tasks.filter((task) => task.status !== "Closed");
  const completed = tasks.filter((task) => task.status === "Closed");
  const upcoming = [...active].sort((a, b) => a.dueAt.localeCompare(b.dueAt)).slice(0, 4);
  const highPriority = active.filter((task) => task.priority === "High").length;

  return (
    <>
      <div className="page-heading heading-with-action">
        <div><p className="eyebrow">YOUR OVERVIEW</p><h1>Good work starts here.</h1><p className="muted">A little progress each day adds up.</p></div>
        <Link className="button button-primary" to="/tasks/new"><span>＋</span> New task</Link>
      </div>
      <section className="stats-grid" aria-label="Task overview">
        <StatCard label="Open tasks" value={active.length} icon="▤" tone="blue" detail="Across all categories" />
        <StatCard label="Completed" value={completed.length} icon="✓" tone="green" detail="Nice work so far" />
        <StatCard label="High priority" value={highPriority} icon="↗" tone="orange" detail="Needs your attention" />
      </section>
      <section className="panel upcoming-panel">
        <div className="panel-heading">
          <div><p className="eyebrow">STAY ON TRACK</p><h2>Upcoming tasks</h2></div>
          <Link className="text-link" to="/tasks">View all <span>→</span></Link>
        </div>
        {upcoming.length ? <TaskList tasks={upcoming} onStatusChange={onStatusChange} /> : <EmptyState title="A clear schedule." message="Add a task to start organizing your day." action={<Link className="button button-secondary" to="/tasks/new">Create your first task</Link>} />}
      </section>
    </>
  );
}

function StatCard({ label, value, icon, tone, detail }) {
  return (
    <article className="stat-card">
      <div className={`stat-icon ${tone}`}>{icon}</div>
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
      <div className="stat-detail">{detail}</div>
    </article>
  );
}

function TasksPage({ tasks, onStatusChange, onDelete }) {
  const [query, setQuery] = useState("");
  const [priority, setPriority] = useState("All priorities");
  const [category, setCategory] = useState("All categories");
  const [status, setStatus] = useState("All statuses");
  const filtered = useMemo(() => tasks.filter((task) => {
    const matchesQuery = `${task.title} ${task.description}`.toLowerCase().includes(query.toLowerCase());
    return matchesQuery &&
      (priority === "All priorities" || task.priority === priority) &&
      (category === "All categories" || task.category === category) &&
      (status === "All statuses" || task.status === status);
  }), [tasks, query, priority, category, status]);

  return (
    <>
      <div className="page-heading heading-with-action">
        <div><p className="eyebrow">YOUR WORKSPACE</p><h1>All tasks</h1><p className="muted">Keep your priorities moving forward.</p></div>
        <Link className="button button-primary" to="/tasks/new"><span>＋</span> Add task</Link>
      </div>
      <section className="panel task-panel">
        <div className="filter-bar">
          <label className="search-field"><span>⌕</span><input aria-label="Search tasks" placeholder="Search your tasks..." value={query} onChange={(event) => setQuery(event.target.value)} /></label>
          <select aria-label="Filter by priority" value={priority} onChange={(event) => setPriority(event.target.value)}><option>All priorities</option>{priorities.map((value) => <option key={value}>{value}</option>)}</select>
          <select aria-label="Filter by category" value={category} onChange={(event) => setCategory(event.target.value)}><option>All categories</option>{categories.map((value) => <option key={value}>{value}</option>)}</select>
          <select aria-label="Filter by status" value={status} onChange={(event) => setStatus(event.target.value)}><option>All statuses</option>{statuses.map((value) => <option key={value}>{value}</option>)}</select>
        </div>
        <div className="results-caption">{filtered.length} {filtered.length === 1 ? "task" : "tasks"}</div>
        {filtered.length ? <TaskList tasks={filtered} onStatusChange={onStatusChange} onDelete={onDelete} /> : <EmptyState title={tasks.length ? "No matching tasks." : "Nothing on your list yet."} message={tasks.length ? "Try changing the search or filters." : "Create a task to see it here."} action={!tasks.length && <Link className="button button-secondary" to="/tasks/new">Add your first task</Link>} />}
      </section>
    </>
  );
}

function TaskList({ tasks, onStatusChange, onDelete }) {
  return (
    <div className="task-list">
      {tasks.map((task) => (
        <article className="task-row" key={task.id}>
          <button
            className={`task-check${task.status === "Closed" ? " checked" : ""}`}
            onClick={() => onStatusChange?.(task.id, task.status === "Closed" ? "Pending" : "Closed")}
            aria-label={task.status === "Closed" ? `Reopen ${task.title}` : `Complete ${task.title}`}
            title={task.status === "Closed" ? "Reopen task" : "Complete task"}
          >{task.status === "Closed" ? "✓" : ""}</button>
          <Link className="task-main" to={`/tasks/${task.id}`}>
            <strong className={task.status === "Closed" ? "task-complete" : ""}>{task.title}</strong>
            <span>{task.description || "No description"} </span>
          </Link>
          <div className="task-tags"><span className={`priority-tag ${task.priority.toLowerCase()}`}>{task.priority}</span><span className="category-tag">{task.category}</span></div>
          <div className="task-due"><span>Due</span>{formatDate(task.dueAt)}</div>
          <span className={`status-tag ${task.status.toLowerCase()}`}>{task.status}</span>
          {onDelete && <button className="icon-button delete-button" onClick={() => onDelete(task.id)} aria-label={`Delete ${task.title}`} title="Delete task">×</button>}
        </article>
      ))}
    </div>
  );
}

function TaskDetailsPage({ tasks, onStatusChange, onDelete }) {
  const { taskId } = useParams();
  const navigate = useNavigate();
  const task = tasks.find((item) => item.id === taskId);

  if (!task) return <NotFoundPage message="We couldn't find that task." />;

  function removeTask() {
    onDelete(task.id);
    navigate("/tasks");
  }

  return (
    <>
      <div className="back-link-wrap"><Link className="back-link" to="/tasks">← Back to tasks</Link></div>
      <section className="panel detail-card">
        <div className="detail-topline">
          <div><span className={`priority-tag ${task.priority.toLowerCase()}`}>{task.priority} priority</span><span className="category-tag">{task.category}</span></div>
          <span className={`status-tag ${task.status.toLowerCase()}`}>{task.status}</span>
        </div>
        <h1>{task.title}</h1>
        <p className="detail-description">{task.description || "No description provided."}</p>
        <div className="detail-metadata">
          <div><span>Raised</span><strong>{formatDateTime(task.raisedAt)}</strong></div>
          <div><span>Due date</span><strong>{formatDateTime(task.dueAt)}</strong></div>
        </div>
        <div className="detail-actions">
          <Link className="button button-secondary" to={`/tasks/${task.id}/edit`}>Edit task</Link>
          <button className="button button-primary" onClick={() => onStatusChange(task.id, task.status === "Closed" ? "Pending" : "Closed")}>{task.status === "Closed" ? "Reopen task" : "Mark complete"}</button>
          <button className="button button-danger" onClick={removeTask}>Delete</button>
        </div>
      </section>
    </>
  );
}

function TaskFormPage({ tasks = [], onSave }) {
  const { taskId } = useParams();
  const navigate = useNavigate();
  const existing = tasks.find((task) => task.id === taskId);
  const [form, setForm] = useState(() => existing ? { ...existing } : {
    title: "",
    description: "",
    priority: "Medium",
    category: "Academic",
    dueAt: DEFAULT_DUE_DATE,
    status: "Raised",
  });
  const [error, setError] = useState("");
  const editing = Boolean(taskId);

  if (editing && !existing) return <NotFoundPage message="We couldn't find that task." />;

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function submit(event) {
    event.preventDefault();
    if (!form.title.trim()) {
      setError("Enter a task title before saving.");
      return;
    }
    onSave({
      ...form,
      title: form.title.trim(),
      description: form.description.trim(),
      id: existing?.id ?? crypto.randomUUID(),
      raisedAt: existing?.raisedAt ?? new Date().toISOString(),
    });
    navigate(editing ? `/tasks/${existing.id}` : "/tasks");
  }

  return (
    <>
      <div className="back-link-wrap"><Link className="back-link" to={editing ? `/tasks/${taskId}` : "/tasks"}>← {editing ? "Back to task" : "Back to tasks"}</Link></div>
      <div className="page-heading form-heading"><p className="eyebrow">{editing ? "MAKE AN UPDATE" : "MAKE SOME SPACE"}</p><h1>{editing ? "Edit task" : "Create a task"}</h1><p className="muted">{editing ? "Keep the details up to date." : "Get it out of your head and onto your list."}</p></div>
      <form className="panel task-form" onSubmit={submit}>
        <div className="form-field">
          <label htmlFor="task-title">Task header <span className="required">*</span></label>
          <input id="task-title" autoFocus maxLength="100" placeholder="What needs to get done?" value={form.title} onChange={(event) => { update("title", event.target.value); setError(""); }} required />
          {error && <span className="field-error" role="alert">{error}</span>}
        </div>
        <div className="form-field">
          <label htmlFor="task-description">Description</label>
          <textarea id="task-description" rows="4" maxLength="1000" placeholder="Add a few details to help you get started..." value={form.description} onChange={(event) => update("description", event.target.value)} />
        </div>
        <div className="form-grid">
          <div className="form-field"><label htmlFor="task-priority">Priority</label><select id="task-priority" value={form.priority} onChange={(event) => update("priority", event.target.value)}>{priorities.map((value) => <option key={value}>{value}</option>)}</select></div>
          <div className="form-field"><label htmlFor="task-category">Category</label><select id="task-category" value={form.category} onChange={(event) => update("category", event.target.value)}>{categories.map((value) => <option key={value}>{value}</option>)}</select></div>
          <div className="form-field"><label htmlFor="task-due">Due date and time</label><input id="task-due" type="datetime-local" value={form.dueAt} onChange={(event) => update("dueAt", event.target.value)} required /></div>
          {editing && <div className="form-field"><label htmlFor="task-status">Status</label><select id="task-status" value={form.status} onChange={(event) => update("status", event.target.value)}>{statuses.map((value) => <option key={value}>{value}</option>)}</select></div>}
        </div>
        <div className="form-footer"><p><span className="required">*</span> Required field</p><div><Link className="button button-quiet" to={editing ? `/tasks/${taskId}` : "/tasks"}>Cancel</Link><button className="button button-primary" type="submit">{editing ? "Save changes" : "Create task"}</button></div></div>
      </form>
    </>
  );
}

function CompletedPage({ tasks, onStatusChange, onDelete }) {
  const completed = tasks.filter((task) => task.status === "Closed");
  return (
    <>
      <div className="page-heading"><p className="eyebrow">LOOK WHAT YOU DID</p><h1>Completed tasks</h1><p className="muted">Every finished task is progress worth celebrating.</p></div>
      <section className="panel task-panel">
        <div className="panel-heading compact-heading"><div><p className="eyebrow">YOUR WINS</p><h2>{completed.length} completed</h2></div></div>
        {completed.length ? <TaskList tasks={completed} onStatusChange={onStatusChange} onDelete={onDelete} /> : <EmptyState title="Your wins are waiting." message="Completed tasks will show up here." action={<Link className="button button-secondary" to="/tasks">Browse your tasks</Link>} />}
      </section>
    </>
  );
}

function EmptyState({ title, message, action }) {
  return <div className="empty-state"><div className="empty-icon">✳</div><h3>{title}</h3><p>{message}</p>{action}</div>;
}

function NotFoundPage({ message = "That page doesn't exist." }) {
  return <div className="not-found"><p className="eyebrow">404 · NOT FOUND</p><h1>Lost your place?</h1><p className="muted">{message}</p><Link className="button button-primary" to="/">Go to dashboard</Link></div>;
}

function formatDate(value) {
  if (!value) return "No date";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "No date" : new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(date);
}

function formatDateTime(value) {
  if (!value) return "Not set";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Not set"
    : new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }).format(date);
}

export default App;
