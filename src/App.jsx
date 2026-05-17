import { useEffect, useMemo, useState } from "react";
import { Link, Navigate, NavLink, Route, Routes, useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  CreditCard,
  Database,
  Eye,
  EyeOff,
  Gauge,
  LayoutDashboard,
  LockKeyhole,
  LogOut,
  Mail,
  Moon,
  PiggyBank,
  Plus,
  ReceiptText,
  Save,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  Target,
  Trash2,
  UserRound,
  WalletCards,
  X,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from "recharts";
import {
  addMonths,
  formatCurrency,
  formatDate,
  formatMonth,
  localISODate,
  monthDates,
  percent,
  sumBy,
  uid,
} from "./lib/finance";
import {
  deleteLocalUser,
  isEmailValid,
  isPasswordStrong,
  isUsernameValid,
  loginLocalUser,
  normalizeUsername,
  registerLocalUser,
  updateLocalPassword,
  updateLocalProfile,
} from "./lib/auth";
import { isSupabaseConfigured, subscribeToTable } from "./lib/supabase";
import { useAppStore } from "./store/useAppStore";

const navItems = [
  { to: "/app", label: "Dashboard", icon: LayoutDashboard },
  { to: "/app/uang", label: "Uang", icon: PiggyBank },
  { to: "/app/kalender", label: "Kalender", icon: CalendarDays },
  { to: "/app/pengaturan", label: "Pengaturan", icon: Settings },
];

const accountTypes = ["Bank", "E-Wallet", "Cash", "Investasi"];
const categories = ["Makan", "Transport", "Kos", "Kuliah", "Hiburan", "Freelance", "Beasiswa", "Lainnya"];
const days = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];
const gold = "#d6b34a";
const teal = "#00d49a";
const red = "#ff5b5b";
const blue = "#5b8cff";
const chartColors = [gold, teal, blue, red, "#a78bfa", "#fb923c"];

function cx(...classes) {
  return classes.filter(Boolean).join(" ");
}

function onlyDigits(value) {
  return String(value || "").replace(/[^\d]/g, "");
}

function taskDeadlineDate(task) {
  return new Date(`${task.dueDate}T${task.dueTime || "23:59"}:00`);
}

function hoursUntilTask(task) {
  return Math.ceil((taskDeadlineDate(task) - new Date()) / 3600000);
}

function sortTasksByDeadline(tasks) {
  return [...tasks].sort((a, b) => taskDeadlineDate(a) - taskDeadlineDate(b));
}

function deadlineDistance(task) {
  const hours = hoursUntilTask(task);
  const abs = Math.abs(hours);
  if (hours < 0) return `Lewat ${abs < 24 ? `${abs} jam` : `${Math.ceil(abs / 24)} hari`}`;
  if (hours === 0) return "Kurang dari 1 jam lagi";
  if (hours < 24) return `${hours} jam lagi`;
  return `${Math.ceil(hours / 24)} hari lagi`;
}

function formatTaskDeadline(task) {
  return `${formatDate(task.dueDate)} ${task.dueTime || "23:59"}`;
}

function App() {
  const darkMode = useAppStore((state) => state.settings.darkMode);
  useRealtimeBridge();

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
  }, [darkMode]);

  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/app" element={<Protected><AppLayout><DashboardPage /></AppLayout></Protected>} />
      <Route path="/app/uang" element={<Protected><AppLayout><MoneyPage /></AppLayout></Protected>} />
      <Route path="/app/kalender" element={<Protected><AppLayout><CalendarTasksPage /></AppLayout></Protected>} />
      <Route path="/app/pengaturan" element={<Protected><AppLayout><SettingsPage /></AppLayout></Protected>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function Protected({ children }) {
  const session = useAppStore((state) => state.session);
  return session ? children : <Navigate to="/login" replace />;
}

function useRealtimeBridge() {
  const recordRealtimeEvent = useAppStore((state) => state.recordRealtimeEvent);

  useEffect(() => {
    if (!isSupabaseConfigured) return undefined;
    const tables = ["accounts", "transactions", "savings_goals", "savings_deposits", "tasks", "calendar_events"];
    const unsubscribers = tables.map((table) =>
      subscribeToTable(table, (payload) => recordRealtimeEvent({ table, event: payload.eventType })),
    );
    return () => unsubscribers.forEach((unsubscribe) => unsubscribe());
  }, [recordRealtimeEvent]);
}

function LandingPage() {
  const session = useAppStore((state) => state.session);
  return (
    <main className="min-h-screen bg-[#080808] text-white">
      <header className="border-b border-white/10">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Brand />
          <div className="flex items-center gap-2">
            <Link className="btn-ghost" to={session ? "/app" : "/login"}>Masuk</Link>
            <Link className="btn-gold" to="/register">Daftar</Link>
          </div>
        </div>
      </header>

      <section className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-7xl content-center px-4 py-12 sm:px-6">
        <div className="mx-auto max-w-3xl text-center">
          <div className="mx-auto mb-8 flex h-14 w-14 items-center justify-center rounded-2xl bg-gold text-xl font-black text-black shadow-[0_0_80px_rgba(214,179,74,0.24)]">
            D
          </div>
          <h1 className="text-balance text-4xl font-black tracking-normal sm:text-6xl">
            Kontrol <span className="text-gold">Uang & Kuliah</span> dalam Satu Tempat
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-balance text-base leading-7 text-zinc-400">
            Tabungan multi-rekening, manajemen uang jajan, deadline tugas, kalender akademik, dan kebiasaan harian
            untuk mahasiswa Indonesia.
          </p>
          <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
            <Link className="btn-gold min-h-12 px-7" to="/register">Daftar Sekarang</Link>
            <Link className="btn-ghost min-h-12 px-7" to="/login">Sudah Punya Akun</Link>
          </div>
          <div className="mt-12 flex flex-wrap justify-center gap-3 text-sm text-zinc-300">
            <FeaturePill icon={PiggyBank} label="Tabungan" />
            <FeaturePill icon={CalendarDays} label="Kalender" />
            <FeaturePill icon={BarChart3} label="Keuangan" />
            <FeaturePill icon={ShieldCheck} label="Privat" />
          </div>
        </div>
      </section>
    </main>
  );
}

function FeaturePill({ icon: Icon, label }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2">
      <Icon className="h-4 w-4 text-gold" />
      {label}
    </span>
  );
}

function Brand() {
  const session = useAppStore((state) => state.session);
  return (
    <Link to={session ? "/app" : "/"} className="flex items-center gap-3 font-black">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-gold text-black">D</span>
      <span>Duit<span className="text-gold">Ku</span></span>
    </Link>
  );
}

function AuthShell({ title, subtitle, children }) {
  return (
    <main className="grid min-h-screen place-items-center bg-[#080808] px-4 py-10 text-white">
      <div className="w-full max-w-md">
        <Link to="/" className="mx-auto mb-6 grid h-12 w-12 place-items-center rounded-2xl bg-gold text-xl font-black text-black">D</Link>
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-black">{title}</h1>
          <p className="mt-2 text-sm text-zinc-500">{subtitle}</p>
        </div>
        {children}
      </div>
    </main>
  );
}

function LoginPage() {
  const navigate = useNavigate();
  const setSession = useAppStore((state) => state.setSession);
  const updateProfile = useAppStore((state) => state.updateProfile);
  const [form, setForm] = useState({ identifier: "", password: "" });
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setError("");
    const identifier = form.identifier.trim();
    if (identifier.length < 4) {
      setError("Username atau email minimal 4 karakter");
      return;
    }
    setBusy(true);
    try {
      const user = await loginLocalUser(identifier, form.password);
      setSession(user);
      updateProfile({ displayName: user.displayName || "", username: user.username, email: user.email || "" });
      navigate("/app", { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell title="Masuk ke DuitKu" subtitle="Login memakai username/email dan password">
      <form className="space-y-4" onSubmit={submit}>
        {error && <AlertMessage>{error}</AlertMessage>}
        <Field label="Username atau email">
          <input
            className="field-dark"
            value={form.identifier}
            onChange={(event) => setForm((current) => ({ ...current, identifier: event.target.value }))}
            placeholder="username atau email"
            autoComplete="username"
          />
        </Field>
        <Field label="Password">
          <PasswordInput
            value={form.password}
            onChange={(password) => setForm((current) => ({ ...current, password }))}
            show={showPassword}
            onToggle={() => setShowPassword((value) => !value)}
          />
        </Field>
        <button className="btn-gold w-full min-h-12" type="submit" disabled={busy}>
          {busy ? "Memeriksa..." : "Masuk"}
        </button>
      </form>
      <p className="mt-7 text-center text-sm text-zinc-500">
        Belum punya akun? <Link className="text-gold" to="/register">Daftar di sini</Link>
      </p>
    </AuthShell>
  );
}

function RegisterPage() {
  const navigate = useNavigate();
  const startFreshAccount = useAppStore((state) => state.startFreshAccount);
  const [form, setForm] = useState({ username: "", email: "", password: "", confirm: "" });
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setError("");
    const username = normalizeUsername(form.username);
    if (!isUsernameValid(username)) return setError("Username minimal 4 karakter dan hanya huruf angka");
    if (!isEmailValid(form.email)) return setError("Format email tidak valid");
    if (!isPasswordStrong(form.password)) return setError("Password harus 8 karakter, huruf besar, angka, dan simbol");
    if (form.password !== form.confirm) return setError("Confirm password harus sama");

    setBusy(true);
    try {
      const user = await registerLocalUser({ ...form, username });
      startFreshAccount(user);
      navigate("/app", { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell title="Buat Akun DuitKu" subtitle="Daftar memakai username, email boleh dikosongkan">
      <form className="space-y-4" onSubmit={submit}>
        {error && <AlertMessage>{error}</AlertMessage>}
        <Field label="Username">
          <input className="field-dark" value={form.username} onChange={(event) => setForm((current) => ({ ...current, username: event.target.value }))} placeholder="min 4 karakter" autoComplete="username" />
          <p className="mt-2 text-xs text-zinc-500">Huruf dan angka saja, tanpa spasi.</p>
        </Field>
        <Field label="Email opsional">
          <input className="field-dark" type="email" value={form.email} onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))} placeholder="email@gmail.com" />
        </Field>
        <Field label="Password">
          <PasswordInput value={form.password} onChange={(password) => setForm((current) => ({ ...current, password }))} show={showPassword} onToggle={() => setShowPassword((value) => !value)} />
        </Field>
        <Field label="Konfirmasi password">
          <input className="field-dark" type="password" value={form.confirm} onChange={(event) => setForm((current) => ({ ...current, confirm: event.target.value }))} placeholder="Ulangi password" />
        </Field>
        <button className="btn-gold w-full min-h-12" type="submit" disabled={busy}>{busy ? "Membuat..." : "Buat Akun"}</button>
      </form>
      <p className="mt-7 text-center text-sm text-zinc-500">
        Sudah punya akun? <Link className="text-gold" to="/login">Masuk di sini</Link>
      </p>
    </AuthShell>
  );
}

function PasswordInput({ value, onChange, show, onToggle }) {
  return (
    <div className="relative">
      <input className="field-dark pr-11" type={show ? "text" : "password"} value={value} onChange={(event) => onChange(event.target.value)} placeholder="Min. 8 karakter" autoComplete="current-password" />
      <button className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center text-zinc-500" type="button" onClick={onToggle} title="Tampilkan password">
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}

function AppLayout({ children }) {
  const profile = useAppStore((state) => state.profile);
  const session = useAppStore((state) => state.session);
  const logout = useAppStore((state) => state.logout);
  const [clock, setClock] = useState(() => new Date());
  const accountLabel = profile.displayName || session?.username || profile.username || "akun";

  useEffect(() => {
    const interval = setInterval(() => setClock(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen bg-[#080808] text-white">
      <header className="fixed inset-x-0 top-0 z-30 h-14 border-b border-white/10 bg-[#080808]/95 backdrop-blur">
        <div className="flex h-full items-center justify-between px-3 sm:px-5">
          <Brand />
          <div className="flex items-center gap-3 text-xs text-zinc-500 sm:text-sm">
            <RealtimeClock now={clock} compact />
            <span className="hidden max-w-40 truncate sm:inline">{accountLabel}</span>
            <button className="text-zinc-500 hover:text-gold" type="button" onClick={logout}>Keluar</button>
          </div>
        </div>
      </header>
      <aside className="fixed bottom-0 left-0 top-14 z-20 hidden w-16 border-r border-white/10 bg-[#080808] sm:block">
        <nav className="flex flex-col items-center gap-2 py-4">
          {navItems.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.to === "/app"} className={({ isActive }) => cx("side-icon", isActive && "side-icon-active")} title={item.label}>
              <item.icon className="h-5 w-5" />
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="mx-auto max-w-4xl px-4 pb-24 pt-20 sm:pl-20 sm:pr-6 lg:max-w-5xl">{children}</main>
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-white/10 bg-[#080808] p-2 sm:hidden">
        {navItems.map((item) => (
          <NavLink key={item.to} to={item.to} end={item.to === "/app"} className={({ isActive }) => cx("mobile-icon", isActive && "mobile-icon-active")}>
            <item.icon className="h-5 w-5" />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

function RealtimeClock({ now, compact = false }) {
  return (
    <div className="flex items-center gap-2 rounded-full border border-white/10 px-3 py-1.5 text-zinc-400">
      <Clock3 className="h-4 w-4 text-gold" />
      <span className="font-mono text-zinc-200">{new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit" }).format(now)}</span>
      {!compact && <span>{new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "2-digit", month: "long", year: "numeric" }).format(now)}</span>}
    </div>
  );
}

function DashboardPage() {
  const profile = useAppStore((state) => state.profile);
  const settings = useAppStore((state) => state.settings);
  const accounts = useAppStore((state) => state.accounts);
  const transactions = useAppStore((state) => state.transactions);
  const tasks = useAppStore((state) => state.tasks);
  const metrics = useMetrics();
  const todayLogged = transactions.some((transaction) => transaction.date === localISODate() && transaction.type === "expense");
  const hasMoneySetup = accounts.length > 0 || transactions.length > 0;
  const pendingTasks = sortTasksByDeadline(tasks.filter((task) => task.status !== "done"));
  const displayName = profile.displayName || profile.username || "mahasiswa";

  return (
    <div className="space-y-6">
      {hasMoneySetup && !todayLogged && (
        <div className="rounded-lg border border-gold/40 bg-gold/10 px-4 py-3 text-sm font-semibold text-gold">
          Kamu belum memasukkan uang jajan hari ini. <Link className="underline" to="/app/uang">Catat sekarang</Link>
        </div>
      )}
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-black sm:text-3xl">Selamat datang, {displayName}</h1>
          <p className="mt-1 text-sm text-zinc-500">{new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "2-digit", month: "long", year: "numeric" }).format(new Date())}</p>
        </div>
        <div className="flex gap-2">
          <Link className="btn-ghost" to="/app/kalender">Tambah Tugas</Link>
          <Link className="btn-gold" to="/app/uang">Catat Uang</Link>
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        <MetricCard label="Total Semua Uang" value={formatCurrency(metrics.totalBalance, settings.currency)} helper="Tabungan + Cash" color="text-gold" />
        <MetricCard label="Pengeluaran Hari Ini" value={formatCurrency(metrics.todayExpense, settings.currency)} helper="Total keluar hari ini" color="text-red-400" />
        <MetricCard label="Tugas Pending" value={metrics.pendingTasks} helper={`${metrics.dueSoon} deadline dekat`} color="text-emerald-400" />
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <Panel title="Distribusi Uang" icon={BarChart3} action={`${metrics.distribution.length} sumber`}>
          <ChartBox empty={!metrics.distribution.length}>
            <ResponsiveContainer width="100%" height={230}>
              <PieChart>
                <Pie data={metrics.distribution} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={3}>
                  {metrics.distribution.map((entry, index) => <Cell key={entry.name} fill={chartColors[index % chartColors.length]} />)}
                </Pie>
                <Tooltip formatter={(value) => formatCurrency(value, settings.currency)} />
              </PieChart>
            </ResponsiveContainer>
          </ChartBox>
        </Panel>
        <Panel title="Tugas Pending" icon={CalendarDays} action={<Link className="text-gold" to="/app/kalender">Semua</Link>}>
          {pendingTasks.length ? pendingTasks.slice(0, 4).map((task) => <TaskRow key={task.id} task={task} />) : <EmptyState text="Semua tugas selesai" />}
        </Panel>
      </section>

      <Panel title="Riwayat Transaksi" icon={ReceiptText} action={`${transactions.length} transaksi`}>
        {transactions.length ? transactions.slice(0, 5).map((transaction) => <TransactionRow key={transaction.id} transaction={transaction} />) : <EmptyState text="Belum ada transaksi" />}
      </Panel>
    </div>
  );
}

function MoneyPage() {
  const settings = useAppStore((state) => state.settings);
  const accounts = useAppStore((state) => state.accounts);
  const transactions = useAppStore((state) => state.transactions);
  const deposits = useAppStore((state) => state.deposits);
  const goals = useAppStore((state) => state.goals);
  const [modal, setModal] = useState(null);
  const metrics = useMetrics();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tabungan & Keuangan"
        icon={PiggyBank}
        action={
          <div className="flex flex-wrap gap-2">
            <button className="btn-ghost" onClick={() => setModal("manage")} type="button">Edit Rekening</button>
            <button className="btn-gold" onClick={() => setModal("money")} type="button">Catat</button>
          </div>
        }
      />
      <section className="grid gap-3 sm:grid-cols-3">
        <MetricCard label="Total Tabungan" value={formatCurrency(metrics.totalSavings, settings.currency)} color="text-gold" />
        <MetricCard label="Total Masukan" value={formatCurrency(metrics.totalIncome, settings.currency)} color="text-emerald-400" />
        <MetricCard label="Total Pengeluaran" value={formatCurrency(metrics.totalExpense, settings.currency)} color="text-red-400" />
      </section>

      <Panel title="Rekening Tabungan" icon={CreditCard} action={<button className="text-gold" onClick={() => setModal("account")} type="button">Buat baru</button>}>
        {accounts.length ? (
          <div className="grid gap-3 md:grid-cols-3">
            {accounts.map((account) => (
              <div key={account.id} className="rounded-lg border border-white/10 bg-white/[0.03] p-4">
                <p className="text-xs uppercase tracking-normal text-zinc-500">{account.type}</p>
                <div className="mt-3 flex items-center justify-between gap-3">
                  <h3 className="truncate font-black">{account.name}</h3>
                  <span className="h-3 w-3 rounded-full bg-gold" />
                </div>
                <p className="mt-3 truncate text-xl font-black text-gold">{formatCurrency(account.balance, settings.currency)}</p>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState text="Belum ada rekening. Buat bank, e-wallet, atau cash dulu." />
        )}
      </Panel>

      <section className="grid gap-4 lg:grid-cols-2">
        <Panel title="Grafik Harian" icon={BarChart3} action="7 hari terakhir">
          <ChartBox>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={metrics.dailyMoneyChart}>
                <XAxis dataKey="day" stroke="#71717a" />
                <Tooltip formatter={(value) => formatCurrency(value, settings.currency)} />
                <Bar dataKey="masuk" fill={teal} radius={[6, 6, 0, 0]} />
                <Bar dataKey="keluar" fill={red} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartBox>
        </Panel>
        <Panel title="Grafik Mingguan" icon={BarChart3} action="4 minggu terakhir">
          <ChartBox>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={metrics.weeklyMoneyChart}>
                <XAxis dataKey="week" stroke="#71717a" />
                <Tooltip formatter={(value) => formatCurrency(value, settings.currency)} />
                <Bar dataKey="masuk" fill={teal} radius={[6, 6, 0, 0]} />
                <Bar dataKey="keluar" fill={red} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartBox>
        </Panel>
      </section>

      <Panel title="Target Tabungan" icon={Target} action={`${goals.length} target`}>
        {goals.length ? (
          <div className="grid gap-3 md:grid-cols-2">
            {goals.map((goal) => {
              const saved = sumBy(deposits, (deposit) => deposit.goalId === goal.id);
              return <GoalCard key={goal.id} goal={goal} saved={saved} />;
            })}
          </div>
        ) : (
          <EmptyState text="Belum ada target tabungan" />
        )}
      </Panel>

      <Panel title="Riwayat Transaksi" icon={ReceiptText} action={`${transactions.length} transaksi`}>
        {transactions.length ? transactions.slice(0, 8).map((transaction) => <TransactionRow key={transaction.id} transaction={transaction} />) : <EmptyState text="Belum ada transaksi" />}
      </Panel>

      {modal === "money" && <MoneyModal onClose={() => setModal(null)} />}
      {modal === "account" && <AccountModal onClose={() => setModal(null)} />}
      {modal === "manage" && <MoneyManageModal onClose={() => setModal(null)} openModal={setModal} />}
      {modal?.type === "account" && <AccountModal account={modal.account} onClose={() => setModal("manage")} />}
      {modal?.type === "goal" && <GoalEditModal goal={modal.goal} onClose={() => setModal("manage")} />}
      {modal?.type === "transaction" && <TransactionEditModal transaction={modal.transaction} onClose={() => setModal("manage")} />}
    </div>
  );
}

function CalendarTasksPage() {
  const settings = useAppStore((state) => state.settings);
  const tasks = useAppStore((state) => state.tasks);
  const events = useAppStore((state) => state.events);
  const setActiveMonth = useAppStore((state) => state.setActiveMonth);
  const toggleChecklist = useAppStore((state) => state.toggleChecklist);
  const updateTaskStatus = useAppStore((state) => state.updateTaskStatus);
  const deleteTask = useAppStore((state) => state.deleteTask);
  const [editingTask, setEditingTask] = useState(null);
  const [modal, setModal] = useState(false);
  const [filter, setFilter] = useState("all");
  const calendarDays = monthDates(settings.activeMonth);

  const itemsByDate = useMemo(() => {
    const map = {};
    tasks.forEach((task) => {
      map[task.dueDate] = [...(map[task.dueDate] || []), { ...task, kind: "Tugas" }];
    });
    events.forEach((event) => {
      map[event.date] = [...(map[event.date] || []), { ...event, kind: event.type }];
    });
    return map;
  }, [tasks, events]);

  const visibleTasks = sortTasksByDeadline(
    tasks.filter((task) => filter === "all" || (filter === "done" ? task.status === "done" : task.status !== "done")),
  );

  return (
    <div className="space-y-6">
      <PageHeader title="Tugas & Kalender" icon={CalendarDays} action={<button className="btn-gold" onClick={() => { setEditingTask(null); setModal(true); }} type="button">Tambah Tugas</button>} />
      <Panel>
        <div className="mb-5 flex items-center justify-between">
          <button className="icon-dark" onClick={() => setActiveMonth(addMonths(settings.activeMonth, -1))} type="button"><ChevronLeft className="h-4 w-4" /></button>
          <h2 className="font-black">{formatMonth(settings.activeMonth)}</h2>
          <button className="icon-dark" onClick={() => setActiveMonth(addMonths(settings.activeMonth, 1))} type="button"><ChevronRight className="h-4 w-4" /></button>
        </div>
        <div className="grid grid-cols-7 border-t border-l border-white/10 text-center text-xs">
          {days.map((day) => <div key={day} className="border-b border-r border-white/10 py-3 font-bold text-zinc-500">{day}</div>)}
          {calendarDays.map((day) => (
            <div key={day.date} className={cx("min-h-20 border-b border-r border-white/10 p-1.5 text-left", !day.inMonth && "bg-white/[0.03] text-zinc-700")}>
              <span className={cx("grid h-6 w-6 place-items-center rounded-md text-xs font-black", day.date === localISODate() && "bg-gold text-black")}>{day.day}</span>
              {(itemsByDate[day.date] || []).slice(0, 2).map((item) => (
                <p key={`${item.id}-${item.kind}`} className="mt-1 truncate rounded bg-gold/15 px-1.5 py-1 text-[10px] font-bold text-gold">{item.title}</p>
              ))}
            </div>
          ))}
        </div>
      </Panel>
      <div className="flex items-center justify-between">
        <div className="flex gap-2">
          <FilterButton active={filter === "all"} onClick={() => setFilter("all")}>Semua</FilterButton>
          <FilterButton active={filter === "pending"} onClick={() => setFilter("pending")}>Pending</FilterButton>
          <FilterButton active={filter === "done"} onClick={() => setFilter("done")}>Selesai</FilterButton>
        </div>
        <span className="text-sm text-zinc-500">{visibleTasks.length} tugas</span>
      </div>
      <Panel>
        {visibleTasks.length ? visibleTasks.map((task) => (
          <div key={task.id} className="border-b border-white/10 py-4 last:border-0">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="font-black">{task.title}</p>
                <p className="mt-1 text-sm text-gold">{deadlineDistance(task)}</p>
                <p className="mt-1 text-sm text-zinc-500">{task.course || "Tanpa mata kuliah"} - {formatTaskDeadline(task)} - {task.taskType}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button className={cx("btn-ghost", task.status === "done" && "border-emerald-500/40 text-emerald-300")} onClick={() => updateTaskStatus(task.id, task.status === "done" ? "todo" : "done")} type="button">
                  {task.status === "done" ? "Selesai" : "Selesai?"}
                </button>
                <button className="btn-ghost" onClick={() => { setEditingTask(task); setModal(true); }} type="button">Edit</button>
                <button className="btn-danger" onClick={() => deleteTask(task.id)} type="button">Hapus</button>
              </div>
            </div>
            {!!task.checklist?.length && (
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {task.checklist.map((item) => (
                  <button key={item.id} className="flex items-center gap-2 rounded-md bg-white/[0.03] px-3 py-2 text-left text-sm" onClick={() => toggleChecklist(task.id, item.id)} type="button">
                    <span className={cx("grid h-4 w-4 place-items-center rounded border border-white/20", item.done && "bg-gold text-black")}>{item.done && <Check className="h-3 w-3" />}</span>
                    <span className={cx(item.done && "line-through text-zinc-500")}>{item.text}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )) : <EmptyState text="Tidak ada tugas" />}
      </Panel>
      {modal && <TaskModal task={editingTask} onClose={() => { setModal(false); setEditingTask(null); }} />}
    </div>
  );
}

function SettingsPage() {
  const session = useAppStore((state) => state.session);
  const profile = useAppStore((state) => state.profile);
  const settings = useAppStore((state) => state.settings);
  const updateProfile = useAppStore((state) => state.updateProfile);
  const updateSettings = useAppStore((state) => state.updateSettings);
  const setSession = useAppStore((state) => state.setSession);
  const logout = useAppStore((state) => state.logout);
  const toggleDarkMode = useAppStore((state) => state.toggleDarkMode);
  const [profileDraft, setProfileDraft] = useState(profile);
  const [passwordDraft, setPasswordDraft] = useState({ password: "", confirm: "" });
  const [message, setMessage] = useState("");

  function saveProfile(event) {
    event.preventDefault();
    const username = normalizeUsername(profileDraft.username);
    if (!isUsernameValid(username)) return setMessage("Username minimal 4 karakter, huruf angka saja");
    if (!isEmailValid(profileDraft.email)) return setMessage("Format email tidak valid");
    const nextSession = session
      ? updateLocalProfile(session.id, { displayName: profileDraft.displayName, username, email: profileDraft.email })
      : null;
    if (nextSession) setSession(nextSession);
    updateProfile({ ...profileDraft, username });
    updateSettings({
      ...settings,
      currency: settings.currency,
    });
    setMessage("Perubahan disimpan");
  }

  async function changePassword(event) {
    event.preventDefault();
    if (!session) return;
    if (!isPasswordStrong(passwordDraft.password)) return setMessage("Password baru belum cukup kuat");
    if (passwordDraft.password !== passwordDraft.confirm) return setMessage("Konfirmasi password tidak sama");
    await updateLocalPassword(session.id, passwordDraft.password);
    setPasswordDraft({ password: "", confirm: "" });
    setMessage("Password berhasil diganti");
  }

  function deleteAccount() {
    if (!session) return;
    deleteLocalUser(session.id);
    logout();
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Pengaturan Akun" icon={Settings} action={<button className="icon-dark" onClick={toggleDarkMode} type="button">{settings.darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}</button>} />
      {message && <AlertMessage>{message}</AlertMessage>}
      <section className="grid gap-4 lg:grid-cols-2">
        <Panel title="Profil" icon={UserRound}>
          <form className="space-y-4" onSubmit={saveProfile}>
            <Field label="Nama tampilan">
              <input className="field-dark" value={profileDraft.displayName} onChange={(event) => setProfileDraft((current) => ({ ...current, displayName: event.target.value }))} placeholder="Opsional, boleh dikosongkan" />
            </Field>
            <Field label="Username">
              <input className="field-dark" value={profileDraft.username} onChange={(event) => setProfileDraft((current) => ({ ...current, username: event.target.value }))} />
            </Field>
            <Field label="Email">
              <input className="field-dark" type="email" value={profileDraft.email} onChange={(event) => setProfileDraft((current) => ({ ...current, email: event.target.value }))} placeholder="Boleh dikosongkan" />
            </Field>
            <p className="rounded-lg border border-white/10 bg-white/[0.03] p-3 text-sm text-zinc-500">
              Jika nama tampilan kosong, kanan atas dan sapaan dashboard akan memakai username.
            </p>
            <button className="btn-gold w-full" type="submit"><Save className="h-4 w-4" /> Simpan Perubahan</button>
          </form>
        </Panel>
        <Panel title="Keamanan" icon={LockKeyhole} action={isSupabaseConfigured ? "Supabase" : "Lokal"}>
          <form className="space-y-4" onSubmit={changePassword}>
            <Field label="Password baru">
              <input className="field-dark" type="password" value={passwordDraft.password} onChange={(event) => setPasswordDraft((current) => ({ ...current, password: event.target.value }))} placeholder="Min. 8 karakter" />
            </Field>
            <Field label="Konfirmasi password baru">
              <input className="field-dark" type="password" value={passwordDraft.confirm} onChange={(event) => setPasswordDraft((current) => ({ ...current, confirm: event.target.value }))} placeholder="Ulangi password baru" />
            </Field>
            <button className="btn-ghost w-full" type="submit">Ganti Password</button>
          </form>
        </Panel>
      </section>
      <Panel>
        <div className="flex flex-col gap-3 sm:flex-row">
          <button className="btn-ghost flex-1" onClick={logout} type="button"><LogOut className="h-4 w-4" /> Keluar dari Akun</button>
          <button className="btn-danger flex-1" onClick={deleteAccount} type="button"><Trash2 className="h-4 w-4" /> Hapus Akun</button>
        </div>
      </Panel>
    </div>
  );
}

function useMetrics() {
  const settings = useAppStore((state) => state.settings);
  const accounts = useAppStore((state) => state.accounts);
  const transactions = useAppStore((state) => state.transactions);
  const deposits = useAppStore((state) => state.deposits);
  const goals = useAppStore((state) => state.goals);
  const tasks = useAppStore((state) => state.tasks);

  return useMemo(() => {
    const monthTransactions = transactions.filter((item) => item.date.startsWith(settings.activeMonth));
    const totalIncome = sumBy(monthTransactions, (item) => item.type === "income");
    const totalExpense = sumBy(monthTransactions, (item) => item.type === "expense");
    const totalBalance = accounts.reduce((sum, account) => sum + Number(account.balance || 0), 0);
    const totalSavings = sumBy(deposits, () => true);
    const todayExpense = sumBy(transactions, (item) => item.date === localISODate() && item.type === "expense");
    const pendingTasks = tasks.filter((task) => task.status !== "done").length;
    const dueSoon = tasks.filter((task) => task.status !== "done" && hoursUntilTask(task) <= 24).length;
    const distribution = accounts.map((account) => ({ name: account.name, value: Number(account.balance || 0) })).filter((item) => item.value > 0);
    const dailyMoneyChart = Array.from({ length: 7 }, (_, index) => {
      const date = new Date();
      date.setDate(date.getDate() - (6 - index));
      const iso = localISODate(date);
      return {
        day: new Intl.DateTimeFormat("id-ID", { weekday: "short" }).format(date),
        masuk: sumBy(transactions, (transaction) => transaction.date === iso && transaction.type === "income"),
        keluar: sumBy(transactions, (transaction) => transaction.date === iso && transaction.type === "expense"),
      };
    });
    const weeklyMoneyChart = Array.from({ length: 4 }, (_, index) => {
      const end = new Date();
      end.setDate(end.getDate() - (3 - index) * 7);
      const start = new Date(end);
      start.setDate(end.getDate() - 6);
      const startIso = localISODate(start);
      const endIso = localISODate(end);
      return {
        week: `M${index + 1}`,
        masuk: sumBy(transactions, (transaction) => transaction.date >= startIso && transaction.date <= endIso && transaction.type === "income"),
        keluar: sumBy(transactions, (transaction) => transaction.date >= startIso && transaction.date <= endIso && transaction.type === "expense"),
      };
    });
    return {
      totalIncome,
      totalExpense,
      totalBalance,
      totalSavings,
      todayExpense,
      pendingTasks,
      dueSoon,
      distribution,
      dailyMoneyChart,
      weeklyMoneyChart,
      goals,
    };
  }, [accounts, deposits, goals, settings.activeMonth, tasks, transactions]);
}

function MoneyModal({ onClose }) {
  const accounts = useAppStore((state) => state.accounts);
  const goals = useAppStore((state) => state.goals);
  const addTransaction = useAppStore((state) => state.addTransaction);
  const addDeposit = useAppStore((state) => state.addDeposit);
  const addGoal = useAppStore((state) => state.addGoal);
  const [tab, setTab] = useState("income");
  const [form, setForm] = useState({
    amount: "",
    note: "",
    category: "Makan",
    customCategory: "",
    accountId: accounts[0]?.id || "",
    goalId: goals[0]?.id || "",
    title: "",
    target: "",
    deadline: localISODate(),
  });
  const { busy, run } = useSubmitGuard("money-modal");
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    setError("");
    await run(async (mutationId) => {
      let result = { ok: true };
      if (tab === "goal") {
        if (!form.title || !Number(form.target) || !form.accountId) return;
        result = addGoal({ title: form.title, target: form.target, deadline: form.deadline, accountId: form.accountId, color: "teal" }, mutationId);
      } else if (tab === "deposit") {
        if (!form.goalId || !form.accountId || !Number(form.amount)) return;
        result = addDeposit({ goalId: form.goalId, accountId: form.accountId, amount: form.amount, note: form.note, date: localISODate() }, mutationId);
      } else {
        const category = form.category === "Lainnya" ? form.customCategory.trim() : form.category;
        if (!form.accountId || !Number(form.amount) || !category) return;
        result = addTransaction({ accountId: form.accountId, type: tab, category, amount: form.amount, note: form.note, date: localISODate() }, mutationId);
      }
      if (!result?.ok) {
        setError(result.error);
        return;
      }
      onClose();
    });
  }

  return (
    <Modal title="Catat Uang" onClose={onClose}>
      <div className="mb-5 grid grid-cols-4 gap-1 border-b border-white/10">
        {[
          ["income", "Masukan"],
          ["expense", "Pengeluaran"],
          ["deposit", "Nabung"],
          ["goal", "Buat Tabungan"],
        ].map(([id, label]) => (
          <button key={id} className={cx("px-2 py-3 text-xs font-bold text-zinc-500", tab === id && "border-b-2 border-gold text-gold")} onClick={() => setTab(id)} type="button">{label}</button>
        ))}
      </div>
      {!accounts.length && (
        <AlertMessage>Buat rekening bank, e-wallet, atau cash terlebih dahulu sebelum mencatat uang/tabungan.</AlertMessage>
      )}
      {error && <div className="mb-4"><AlertMessage>{error}</AlertMessage></div>}
      <form className="space-y-4" onSubmit={submit}>
        {tab === "goal" ? (
          <>
            <Field label="Nama target"><input className="field-dark" value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} placeholder="Laptop, KKN, dana darurat" /></Field>
            <Field label="Target"><input className="field-dark no-spinner" inputMode="numeric" value={form.target} onChange={(event) => setForm((current) => ({ ...current, target: onlyDigits(event.target.value) }))} placeholder="2500000" /></Field>
            <Field label="Disimpan di rekening">
              <select className="field-dark" value={form.accountId} onChange={(event) => setForm((current) => ({ ...current, accountId: event.target.value }))}>
                <option value="">Pilih rekening</option>
                {accounts.map((account) => <option key={account.id} value={account.id}>{account.type} - {account.name}</option>)}
              </select>
            </Field>
            <Field label="Deadline"><input className="field-dark" type="date" value={form.deadline} onChange={(event) => setForm((current) => ({ ...current, deadline: event.target.value }))} /></Field>
          </>
        ) : (
          <>
            <Field label="Nominal">
              <input className="field-dark no-spinner" inputMode="numeric" value={form.amount} onChange={(event) => setForm((current) => ({ ...current, amount: onlyDigits(event.target.value) }))} placeholder="50000" />
            </Field>
            <Field label="Rekening">
              <select className="field-dark" value={form.accountId} onChange={(event) => setForm((current) => ({ ...current, accountId: event.target.value }))}>
                <option value="">Pilih rekening</option>
                {accounts.map((account) => <option key={account.id} value={account.id}>{account.type} - {account.name}</option>)}
              </select>
            </Field>
            {tab === "deposit" ? (
              <Field label="Target">
                <select className="field-dark" value={form.goalId} onChange={(event) => setForm((current) => ({ ...current, goalId: event.target.value }))}>
                  <option value="">Pilih target tabungan</option>
                  {goals.map((goal) => <option key={goal.id} value={goal.id}>{goal.title}</option>)}
                </select>
              </Field>
            ) : (
              <Field label="Kategori">
                <select className="field-dark" value={form.category} onChange={(event) => setForm((current) => ({ ...current, category: event.target.value }))}>
                  {categories.map((category) => <option key={category}>{category}</option>)}
                </select>
              </Field>
            )}
            {form.category === "Lainnya" && tab !== "deposit" && (
              <Field label="Nama kategori lainnya">
                <input className="field-dark" value={form.customCategory} onChange={(event) => setForm((current) => ({ ...current, customCategory: event.target.value }))} placeholder="Contoh: Fotokopi, organisasi" />
              </Field>
            )}
            <Field label="Keterangan">
              <input className="field-dark" value={form.note} onChange={(event) => setForm((current) => ({ ...current, note: event.target.value }))} placeholder="Opsional" />
            </Field>
          </>
        )}
        <div className="grid grid-cols-2 gap-2">
          <button className="btn-gold" type="submit" disabled={busy}>{busy ? "Menyimpan..." : "Simpan"}</button>
          <button className="btn-ghost" type="button" onClick={onClose}>Batal</button>
        </div>
      </form>
    </Modal>
  );
}

function AccountModal({ account, onClose }) {
  const addAccount = useAppStore((state) => state.addAccount);
  const updateAccount = useAppStore((state) => state.updateAccount);
  const [form, setForm] = useState(() => ({
    name: account?.name || "",
    type: account?.type || "Bank",
    balance: account ? String(account.balance || 0) : "",
  }));
  const { busy, run } = useSubmitGuard("account-modal");
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    setError("");
    await run(async (mutationId) => {
      if (!form.name) return;
      const result = account ? updateAccount(account.id, form) : addAccount(form, mutationId);
      if (!result?.ok) {
        setError(result.error);
        return;
      }
      onClose();
    });
  }

  return (
    <Modal title={account ? "Edit Rekening" : "Rekening Baru"} onClose={onClose}>
      {error && <div className="mb-4"><AlertMessage>{error}</AlertMessage></div>}
      <form className="space-y-4" onSubmit={submit}>
        <Field label="Nama rekening"><input className="field-dark" value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} placeholder="BNI, BCA, DANA, OVO, Cash Dompet" /></Field>
        <Field label="Tipe">
          <select className="field-dark" value={form.type} onChange={(event) => setForm((current) => ({ ...current, type: event.target.value }))}>
            {accountTypes.map((type) => <option key={type}>{type}</option>)}
          </select>
        </Field>
        <Field label={account ? "Saldo rekening" : "Saldo awal"}><input className="field-dark no-spinner" inputMode="numeric" value={form.balance} onChange={(event) => setForm((current) => ({ ...current, balance: onlyDigits(event.target.value) }))} placeholder="0" /></Field>
        <button className="btn-gold w-full" disabled={busy} type="submit">{busy ? "Menyimpan..." : account ? "Simpan Rekening" : "Tambah Rekening"}</button>
      </form>
    </Modal>
  );
}

function MoneyManageModal({ onClose, openModal }) {
  const settings = useAppStore((state) => state.settings);
  const accounts = useAppStore((state) => state.accounts);
  const goals = useAppStore((state) => state.goals);
  const deposits = useAppStore((state) => state.deposits);
  const transactions = useAppStore((state) => state.transactions);
  const deleteAccount = useAppStore((state) => state.deleteAccount);
  const deleteGoal = useAppStore((state) => state.deleteGoal);
  const deleteTransaction = useAppStore((state) => state.deleteTransaction);
  const [tab, setTab] = useState("accounts");
  const [message, setMessage] = useState("");

  function handleResult(result, successMessage) {
    setMessage(result?.ok ? successMessage : result?.error || "Aksi gagal diproses.");
  }

  return (
    <Modal title="Edit Data Keuangan" onClose={onClose}>
      {message && <div className="mb-4"><AlertMessage>{message}</AlertMessage></div>}
      <div className="mb-5 grid grid-cols-3 gap-1 border-b border-white/10">
        {[
          ["accounts", "Rekening"],
          ["goals", "Target"],
          ["transactions", "Riwayat"],
        ].map(([id, label]) => (
          <button key={id} className={cx("px-2 py-3 text-xs font-bold text-zinc-500", tab === id && "border-b-2 border-gold text-gold")} onClick={() => setTab(id)} type="button">{label}</button>
        ))}
      </div>

      {tab === "accounts" && (
        <div className="space-y-3">
          {accounts.length ? accounts.map((account) => (
            <div key={account.id} className="rounded-lg border border-white/10 bg-white/[0.03] p-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-black">{account.name}</p>
                  <p className="mt-1 text-xs uppercase tracking-normal text-zinc-500">{account.type}</p>
                  <p className="mt-2 font-black text-gold">{formatCurrency(account.balance, settings.currency)}</p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button className="btn-ghost min-h-9 px-3 py-1 text-xs" onClick={() => openModal({ type: "account", account })} type="button">Edit</button>
                  <button className="btn-danger min-h-9 px-3 py-1 text-xs" onClick={() => handleResult(deleteAccount(account.id), "Rekening dihapus.")} type="button">Hapus</button>
                </div>
              </div>
            </div>
          )) : <EmptyState text="Belum ada rekening" />}
        </div>
      )}

      {tab === "goals" && (
        <div className="space-y-3">
          {goals.length ? goals.map((goal) => {
            const saved = sumBy(deposits, (deposit) => deposit.goalId === goal.id);
            return (
              <div key={goal.id} className="rounded-lg border border-white/10 bg-white/[0.03] p-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-black">{goal.title}</p>
                    <p className="mt-1 text-sm text-zinc-500">{formatCurrency(saved, settings.currency)} / {formatCurrency(goal.target, settings.currency)}</p>
                    <p className="mt-1 text-xs text-zinc-600">Deadline {formatDate(goal.deadline)}</p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <button className="btn-ghost min-h-9 px-3 py-1 text-xs" onClick={() => openModal({ type: "goal", goal })} type="button">Edit</button>
                    <button className="btn-danger min-h-9 px-3 py-1 text-xs" onClick={() => handleResult(deleteGoal(goal.id), "Target tabungan dihapus.")} type="button">Hapus</button>
                  </div>
                </div>
              </div>
            );
          }) : <EmptyState text="Belum ada target tabungan" />}
        </div>
      )}

      {tab === "transactions" && (
        <div className="space-y-3">
          {transactions.length ? transactions.map((transaction) => {
            const account = accounts.find((item) => item.id === transaction.accountId);
            return (
              <div key={transaction.id} className="rounded-lg border border-white/10 bg-white/[0.03] p-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-black">{transaction.note || transaction.category}</p>
                    <p className="mt-1 text-sm text-zinc-500">{formatDate(transaction.date)} - {account?.name || "Rekening"}</p>
                    <p className={cx("mt-2 font-black", transaction.type === "income" ? "text-emerald-400" : "text-red-400")}>
                      {transaction.type === "income" ? "+" : "-"}{formatCurrency(transaction.amount, settings.currency)}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <button className="btn-ghost min-h-9 px-3 py-1 text-xs" onClick={() => openModal({ type: "transaction", transaction })} type="button">Edit</button>
                    <button className="btn-danger min-h-9 px-3 py-1 text-xs" onClick={() => handleResult(deleteTransaction(transaction.id), "Transaksi dihapus.")} type="button">Hapus</button>
                  </div>
                </div>
              </div>
            );
          }) : <EmptyState text="Belum ada riwayat transaksi" />}
        </div>
      )}
    </Modal>
  );
}

function GoalEditModal({ goal, onClose }) {
  const accounts = useAppStore((state) => state.accounts);
  const updateGoal = useAppStore((state) => state.updateGoal);
  const [form, setForm] = useState(() => ({
    title: goal.title || "",
    target: String(goal.target || 0),
    deadline: goal.deadline || localISODate(),
    accountId: goal.accountId || accounts[0]?.id || "",
  }));
  const { busy, run } = useSubmitGuard("goal-edit-modal");
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    setError("");
    await run(async () => {
      if (!form.title || !Number(form.target)) return;
      const result = updateGoal(goal.id, form);
      if (!result?.ok) {
        setError(result.error);
        return;
      }
      onClose();
    });
  }

  return (
    <Modal title="Edit Target Tabungan" onClose={onClose}>
      {error && <div className="mb-4"><AlertMessage>{error}</AlertMessage></div>}
      <form className="space-y-4" onSubmit={submit}>
        <Field label="Nama target"><input className="field-dark" value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} /></Field>
        <Field label="Target"><input className="field-dark no-spinner" inputMode="numeric" value={form.target} onChange={(event) => setForm((current) => ({ ...current, target: onlyDigits(event.target.value) }))} /></Field>
        <Field label="Rekening utama">
          <select className="field-dark" value={form.accountId} onChange={(event) => setForm((current) => ({ ...current, accountId: event.target.value }))}>
            <option value="">Pilih rekening</option>
            {accounts.map((account) => <option key={account.id} value={account.id}>{account.type} - {account.name}</option>)}
          </select>
        </Field>
        <Field label="Deadline"><input className="field-dark" type="date" value={form.deadline} onChange={(event) => setForm((current) => ({ ...current, deadline: event.target.value }))} /></Field>
        <div className="grid grid-cols-2 gap-2">
          <button className="btn-gold" type="submit" disabled={busy}>{busy ? "Menyimpan..." : "Simpan Target"}</button>
          <button className="btn-ghost" type="button" onClick={onClose}>Batal</button>
        </div>
      </form>
    </Modal>
  );
}

function TransactionEditModal({ transaction, onClose }) {
  const accounts = useAppStore((state) => state.accounts);
  const updateTransaction = useAppStore((state) => state.updateTransaction);
  const isLinkedDeposit = Boolean(transaction.linkedDepositId);
  const categoryIsKnown = categories.includes(transaction.category);
  const [form, setForm] = useState(() => ({
    accountId: transaction.accountId || accounts[0]?.id || "",
    type: transaction.type || "expense",
    category: categoryIsKnown ? transaction.category : "Lainnya",
    customCategory: categoryIsKnown ? "" : transaction.category || "",
    amount: String(transaction.amount || 0),
    note: transaction.note || "",
    date: transaction.date || localISODate(),
  }));
  const { busy, run } = useSubmitGuard("transaction-edit-modal");
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    setError("");
    await run(async () => {
      const category = isLinkedDeposit ? "Tabungan" : form.category === "Lainnya" ? form.customCategory.trim() : form.category;
      if (!form.accountId || !Number(form.amount) || !category) return;
      const result = updateTransaction(transaction.id, {
        accountId: form.accountId,
        type: isLinkedDeposit ? "expense" : form.type,
        category,
        amount: form.amount,
        note: form.note,
        date: form.date,
      });
      if (!result?.ok) {
        setError(result.error);
        return;
      }
      onClose();
    });
  }

  return (
    <Modal title="Edit Transaksi" onClose={onClose}>
      {isLinkedDeposit && (
        <div className="mb-4"><AlertMessage>Transaksi ini berasal dari fitur nabung. Perubahan nominal ikut mengubah data target tabungan.</AlertMessage></div>
      )}
      {error && <div className="mb-4"><AlertMessage>{error}</AlertMessage></div>}
      <form className="space-y-4" onSubmit={submit}>
        <Field label="Nominal"><input className="field-dark no-spinner" inputMode="numeric" value={form.amount} onChange={(event) => setForm((current) => ({ ...current, amount: onlyDigits(event.target.value) }))} /></Field>
        <Field label="Tanggal"><input className="field-dark" type="date" value={form.date} onChange={(event) => setForm((current) => ({ ...current, date: event.target.value }))} /></Field>
        <Field label="Rekening">
          <select className="field-dark" value={form.accountId} onChange={(event) => setForm((current) => ({ ...current, accountId: event.target.value }))}>
            <option value="">Pilih rekening</option>
            {accounts.map((account) => <option key={account.id} value={account.id}>{account.type} - {account.name}</option>)}
          </select>
        </Field>
        {!isLinkedDeposit && (
          <>
            <Field label="Jenis transaksi">
              <div className="grid grid-cols-2 gap-2">
                {[
                  ["income", "Masukan"],
                  ["expense", "Pengeluaran"],
                ].map(([id, label]) => (
                  <button key={id} className={cx("btn-ghost", form.type === id && "border-gold text-gold")} onClick={() => setForm((current) => ({ ...current, type: id }))} type="button">{label}</button>
                ))}
              </div>
            </Field>
            <Field label="Kategori">
              <select className="field-dark" value={form.category} onChange={(event) => setForm((current) => ({ ...current, category: event.target.value }))}>
                {categories.map((category) => <option key={category}>{category}</option>)}
              </select>
            </Field>
            {form.category === "Lainnya" && (
              <Field label="Nama kategori lainnya">
                <input className="field-dark" value={form.customCategory} onChange={(event) => setForm((current) => ({ ...current, customCategory: event.target.value }))} placeholder="Contoh: Fotokopi" />
              </Field>
            )}
          </>
        )}
        <Field label="Keterangan"><input className="field-dark" value={form.note} onChange={(event) => setForm((current) => ({ ...current, note: event.target.value }))} placeholder="Opsional" /></Field>
        <div className="grid grid-cols-2 gap-2">
          <button className="btn-gold" type="submit" disabled={busy}>{busy ? "Menyimpan..." : "Simpan Transaksi"}</button>
          <button className="btn-ghost" type="button" onClick={onClose}>Batal</button>
        </div>
      </form>
    </Modal>
  );
}

function TaskModal({ task, onClose }) {
  const addTask = useAppStore((state) => state.addTask);
  const updateTask = useAppStore((state) => state.updateTask);
  const [form, setForm] = useState(() => ({
    title: task?.title || "",
    course: task?.course || "",
    dueDate: task?.dueDate || localISODate(),
    dueTime: task?.dueTime || "23:59",
    taskType: task?.taskType || "Individu",
    note: task?.note || "",
    checklist: task?.checklist?.map((item) => item.text).join("\n") || "",
  }));
  const { busy, run } = useSubmitGuard("task-modal");

  async function submit(event) {
    event.preventDefault();
    await run(async (mutationId) => {
      if (!form.title) return;
      const checklist = form.checklist
        .split("\n")
        .map((text) => text.trim())
        .filter(Boolean)
        .map((text) => {
          const existing = task?.checklist?.find((item) => item.text === text);
          return existing || { id: uid("chk"), text, done: false };
        });
      const payload = { ...form, priority: task?.priority || "Sedang", status: task?.status || "todo", checklist };
      if (task) {
        updateTask(task.id, payload);
      } else {
        addTask(payload, mutationId);
      }
      onClose();
    });
  }

  return (
    <Modal title={task ? "Edit Tugas" : "Tambah Tugas"} onClose={onClose}>
      <form className="space-y-4" onSubmit={submit}>
        <Field label="Judul tugas"><input className="field-dark" value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} placeholder="UTS, makalah, praktikum" /></Field>
        <Field label="Mata kuliah"><input className="field-dark" value={form.course} onChange={(event) => setForm((current) => ({ ...current, course: event.target.value }))} placeholder="Kalkulus, Bahasa Indonesia" /></Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Tanggal deadline"><input className="field-dark" type="date" value={form.dueDate} onChange={(event) => setForm((current) => ({ ...current, dueDate: event.target.value }))} /></Field>
          <Field label="Jam deadline"><input className="field-dark" type="time" value={form.dueTime} onChange={(event) => setForm((current) => ({ ...current, dueTime: event.target.value }))} /></Field>
        </div>
        <Field label="Jenis tugas">
          <div className="grid grid-cols-2 gap-2">
            {["Individu", "Kelompok"].map((type) => <button key={type} className={cx("btn-ghost", form.taskType === type && "border-gold text-gold")} onClick={() => setForm((current) => ({ ...current, taskType: type }))} type="button">{type}</button>)}
          </div>
        </Field>
        <Field label="Daily checklist">
          <textarea className="field-dark min-h-24 resize-y" value={form.checklist} onChange={(event) => setForm((current) => ({ ...current, checklist: event.target.value }))} />
        </Field>
        <div className="grid grid-cols-2 gap-2">
          <button className="btn-gold" type="submit" disabled={busy}>{busy ? "Menyimpan..." : task ? "Simpan Tugas" : "Tambah Tugas"}</button>
          <button className="btn-ghost" type="button" onClick={onClose}>Batal</button>
        </div>
      </form>
    </Modal>
  );
}

function useSubmitGuard(scope) {
  const beginPending = useAppStore((state) => state.beginPending);
  const endPending = useAppStore((state) => state.endPending);
  const isPending = useAppStore((state) => state.isPending);
  const [busy, setBusy] = useState(false);

  async function run(action) {
    const mutationId = uid(scope);
    if (busy || isPending(scope)) return;
    setBusy(true);
    beginPending(scope);
    try {
      await action(mutationId);
    } finally {
      endPending(scope);
      setBusy(false);
    }
  }

  return { busy, run };
}

function Modal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/75 px-4 py-8">
      <div className="w-full max-w-md rounded-lg border border-white/10 bg-[#151515] p-5 shadow-2xl">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="font-black">{title}</h2>
          <button className="icon-dark" onClick={onClose} type="button"><X className="h-4 w-4" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

function PageHeader({ title, icon: Icon, action }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h1 className="flex min-w-0 items-center gap-2 truncate text-xl font-black sm:text-2xl"><Icon className="h-5 w-5 text-gold" />{title}</h1>
      <div className="shrink-0">{action}</div>
    </div>
  );
}

function MetricCard({ label, value, helper, color }) {
  return (
    <div className="rounded-lg border border-white/10 bg-white/[0.04] p-4">
      <p className="text-[11px] font-black uppercase tracking-normal text-zinc-500">{label}</p>
      <p className={cx("mt-3 truncate text-2xl font-black", color)}>{value}</p>
      {helper && <p className="mt-2 truncate text-xs text-zinc-500">{helper}</p>}
    </div>
  );
}

function Panel({ title, icon: Icon, action, children }) {
  return (
    <section className="rounded-lg border border-white/10 bg-white/[0.04] p-4 sm:p-5">
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="flex min-w-0 items-center gap-2 truncate font-black">{Icon && <Icon className="h-4 w-4 text-gold" />}{title}</h2>}
          {action && <div className="shrink-0 text-sm text-zinc-500">{action}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

function ChartBox({ empty, children }) {
  return empty ? <EmptyState text="Belum ada data uang" /> : <div className="h-[260px]">{children}</div>;
}

function GoalCard({ goal, saved }) {
  const settings = useAppStore((state) => state.settings);
  const value = percent(saved, goal.target);
  return (
    <div className="rounded-lg border border-white/10 bg-black/20 p-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="truncate font-black">{goal.title}</h3>
        <span className="text-sm font-bold text-gold">{value}%</span>
      </div>
      <div className="mt-4 h-2 overflow-hidden rounded bg-white/10">
        <div className="h-full rounded bg-gold" style={{ width: `${value}%` }} />
      </div>
      <p className="mt-3 text-sm text-zinc-500">{formatCurrency(saved, settings.currency)} / {formatCurrency(goal.target, settings.currency)}</p>
      <p className="mt-1 text-xs text-zinc-600">Deadline {formatDate(goal.deadline)}</p>
    </div>
  );
}

function TransactionRow({ transaction }) {
  const settings = useAppStore((state) => state.settings);
  const accounts = useAppStore((state) => state.accounts);
  const account = accounts.find((item) => item.id === transaction.accountId);
  return (
    <div className="flex items-center justify-between gap-3 border-b border-white/10 py-3 last:border-0">
      <div className="min-w-0">
        <p className="truncate font-bold">{transaction.note || transaction.category}</p>
        <p className="mt-1 truncate text-sm text-zinc-500">{formatDate(transaction.date)} · {account?.name || "Rekening"}</p>
      </div>
      <p className={cx("shrink-0 font-black", transaction.type === "income" ? "text-emerald-400" : "text-red-400")}>
        {transaction.type === "income" ? "+" : "-"}{formatCurrency(transaction.amount, settings.currency)}
      </p>
    </div>
  );
}

function TaskRow({ task }) {
  const hours = hoursUntilTask(task);
  return (
    <div className="flex items-center justify-between gap-3 border-b border-white/10 py-3 last:border-0">
      <div className="min-w-0">
        <p className="truncate font-bold">{task.title}</p>
        <p className="mt-1 truncate text-sm text-zinc-500">{task.course || "Tanpa mata kuliah"} - {formatTaskDeadline(task)}</p>
      </div>
      <span className={cx("rounded-full px-3 py-1 text-xs font-black", hours <= 24 ? "bg-red-500/15 text-red-300" : "bg-gold/15 text-gold")}>
        {deadlineDistance(task)}
      </span>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="mb-2 block text-[11px] font-black uppercase tracking-normal text-zinc-500">{label}</span>
      {children}
    </label>
  );
}

function EmptyState({ text }) {
  return <div className="grid min-h-32 place-items-center rounded-lg border border-dashed border-white/10 text-sm font-semibold text-zinc-500">{text}</div>;
}

function AlertMessage({ children }) {
  return (
    <div className="flex items-start gap-2 rounded-lg border border-gold/40 bg-gold/10 px-3 py-2 text-sm font-semibold text-gold">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{children}</span>
    </div>
  );
}

function FilterButton({ active, children, onClick }) {
  return <button className={cx("btn-ghost min-h-9 px-3 py-1 text-xs", active && "border-gold bg-gold text-black")} onClick={onClick} type="button">{children}</button>;
}

export default App;
