import { create } from "zustand";
import { persist } from "zustand/middleware";
import { localISODate, monthKey, uid } from "../lib/finance";

const emptyDailyPlans = [
  { id: "plan-1", day: "Sen", amount: 0 },
  { id: "plan-2", day: "Sel", amount: 0 },
  { id: "plan-3", day: "Rab", amount: 0 },
  { id: "plan-4", day: "Kam", amount: 0 },
  { id: "plan-5", day: "Jum", amount: 0 },
  { id: "plan-6", day: "Sab", amount: 0 },
  { id: "plan-7", day: "Min", amount: 0 },
];

const initialState = {
  session: null,
  profile: {
    displayName: "",
    campus: "",
    major: "",
    semester: "",
    username: "",
    email: "",
  },
  settings: {
    currency: "IDR",
    savingsTargetDaily: 25000,
    darkMode: true,
    activeMonth: monthKey(),
  },
  accounts: [],
  dailyPlans: emptyDailyPlans,
  transactions: [],
  goals: [],
  deposits: [],
  tasks: [],
  events: [],
  pendingKeys: {},
  realtimeEvents: [],
};

function freshUserState(user) {
  return {
    session: user,
    profile: {
      displayName: user.displayName || "",
      campus: "",
      major: "",
      semester: "",
      username: user.username,
      email: user.email || "",
    },
    accounts: [],
    dailyPlans: emptyDailyPlans,
    transactions: [],
    goals: [],
    deposits: [],
    tasks: [],
    events: [],
    pendingKeys: {},
    realtimeEvents: [],
  };
}

function applyAccountDelta(accounts, accountId, delta) {
  if (!accountId) return accounts;
  return accounts.map((account) =>
    account.id === accountId ? { ...account, balance: Number(account.balance || 0) + Number(delta || 0) } : account,
  );
}

function hasMutation(items, key) {
  return Boolean(key && items.some((item) => item.clientMutationId === key));
}

function signedTransactionAmount(transaction) {
  return transaction.type === "income" ? Number(transaction.amount || 0) : -Number(transaction.amount || 0);
}

function findAccount(accounts, accountId) {
  return accounts.find((account) => account.id === accountId);
}

function insufficientBalanceMessage() {
  return "Saldo tidak cukup, gunakan rekening lain atau tambah uang terlebih dahulu.";
}

function hasNegativeAccount(accounts) {
  return accounts.some((account) => Number(account.balance || 0) < 0);
}

export const useAppStore = create(
  persist(
    (set, get) => ({
      ...initialState,
      setSession: (session) => set({ session }),
      startFreshAccount: (session) => set((state) => ({ ...state, ...freshUserState(session) })),
      logout: () => set({ session: null }),
      addAccount: (account, clientMutationId = uid("mut")) => {
        const amount = Number(account.balance || 0);
        if (amount < 0) return { ok: false, error: "Saldo awal tidak boleh minus." };
        if (hasMutation(get().accounts, clientMutationId)) return { ok: true, duplicate: true };
        set((state) => ({
          accounts: [
            {
              id: uid("acc"),
              clientMutationId,
              type: "Bank",
              color: "teal",
              ...account,
              balance: amount,
            },
            ...state.accounts,
          ],
        }));
        return { ok: true };
      },
      updateAccount: (id, patch) => {
        const amount = Number(patch.balance ?? findAccount(get().accounts, id)?.balance ?? 0);
        if (amount < 0) return { ok: false, error: "Saldo rekening tidak boleh minus." };
        set((state) => ({
          accounts: state.accounts.map((account) =>
            account.id === id ? { ...account, ...patch, balance: amount } : account,
          ),
        }));
        return { ok: true };
      },
      deleteAccount: (id) => {
        const state = get();
        const hasLinkedData =
          state.transactions.some((item) => item.accountId === id) ||
          state.goals.some((item) => item.accountId === id) ||
          state.deposits.some((item) => item.accountId === id);
        if (hasLinkedData) {
          return { ok: false, error: "Rekening masih dipakai transaksi atau target. Hapus data terkait dulu." };
        }
        set((current) => ({ accounts: current.accounts.filter((account) => account.id !== id) }));
        return { ok: true };
      },
      addTransaction: (transaction, clientMutationId = uid("mut")) => {
        const state = get();
        if (hasMutation(state.transactions, clientMutationId)) return { ok: true, duplicate: true };
        const amount = Number(transaction.amount || 0);
        const account = findAccount(state.accounts, transaction.accountId);
        if (!account) return { ok: false, error: "Pilih rekening terlebih dahulu." };
        if (transaction.type === "expense" && Number(account.balance || 0) < amount) {
          return { ok: false, error: insufficientBalanceMessage() };
        }
        const signedAmount = transaction.type === "income" ? amount : -amount;
        set((current) => ({
          accounts: applyAccountDelta(current.accounts, transaction.accountId, signedAmount),
          transactions: [
            {
              id: uid("trx"),
              clientMutationId,
              date: localISODate(),
              ...transaction,
              amount,
            },
            ...current.transactions,
          ],
        }));
        return { ok: true };
      },
      updateTransaction: (id, patch) => {
        const state = get();
        const target = state.transactions.find((item) => item.id === id);
        if (!target) return { ok: false, error: "Transaksi tidak ditemukan." };
        const nextTransaction = {
          ...target,
          ...patch,
          amount: Number(patch.amount ?? target.amount ?? 0),
        };
        const rollback = -signedTransactionAmount(target);
        const applyNext = signedTransactionAmount(nextTransaction);
        let nextAccounts = applyAccountDelta(state.accounts, target.accountId, rollback);
        const nextAccount = findAccount(nextAccounts, nextTransaction.accountId);
        if (!nextAccount) return { ok: false, error: "Pilih rekening terlebih dahulu." };
        if (nextTransaction.type === "expense" && Number(nextAccount.balance || 0) < Number(nextTransaction.amount || 0)) {
          return { ok: false, error: insufficientBalanceMessage() };
        }
        nextAccounts = applyAccountDelta(nextAccounts, nextTransaction.accountId, applyNext);
        if (hasNegativeAccount(nextAccounts)) return { ok: false, error: insufficientBalanceMessage() };
        set((current) => ({
          accounts: nextAccounts,
          transactions: current.transactions.map((item) => (item.id === id ? nextTransaction : item)),
          deposits: nextTransaction.linkedDepositId
            ? current.deposits.map((deposit) =>
                deposit.id === nextTransaction.linkedDepositId
                  ? {
                      ...deposit,
                      accountId: nextTransaction.accountId,
                      amount: nextTransaction.amount,
                      date: nextTransaction.date,
                      note: nextTransaction.note,
                    }
                  : deposit,
              )
            : current.deposits,
        }));
        return { ok: true };
      },
      deleteTransaction: (id) => {
        const state = get();
        const target = state.transactions.find((item) => item.id === id);
        if (!target) return { ok: false, error: "Transaksi tidak ditemukan." };
        const rollback = -signedTransactionAmount(target);
        const nextAccounts = applyAccountDelta(state.accounts, target.accountId, rollback);
        if (hasNegativeAccount(nextAccounts)) return { ok: false, error: insufficientBalanceMessage() };
        set((current) => ({
          accounts: nextAccounts,
          transactions: current.transactions.filter((item) => item.id !== id),
          deposits: target.linkedDepositId
            ? current.deposits.filter((deposit) => deposit.id !== target.linkedDepositId)
            : current.deposits,
        }));
        return { ok: true };
      },
      addGoal: (goal, clientMutationId = uid("mut")) => {
        if (hasMutation(get().goals, clientMutationId)) return { ok: true, duplicate: true };
        set((state) => ({
          goals: [
            {
              id: uid("goal"),
              clientMutationId,
              ...goal,
              target: Number(goal.target || 0),
            },
            ...state.goals,
          ],
        }));
        return { ok: true };
      },
      updateGoal: (id, patch) => {
        set((state) => ({
          goals: state.goals.map((goal) =>
            goal.id === id ? { ...goal, ...patch, target: Number(patch.target ?? goal.target) } : goal,
          ),
        }));
        return { ok: true };
      },
      deleteGoal: (id) => {
        const state = get();
        const goalDeposits = state.deposits.filter((item) => item.goalId === id);
        const restoredAccounts = goalDeposits.reduce(
          (accounts, deposit) => applyAccountDelta(accounts, deposit.accountId, Number(deposit.amount || 0)),
          state.accounts,
        );
        set((current) => ({
          accounts: restoredAccounts,
          goals: current.goals.filter((item) => item.id !== id),
          deposits: current.deposits.filter((item) => item.goalId !== id),
          transactions: current.transactions.filter((item) => item.goalId !== id),
        }));
        return { ok: true };
      },
      addDeposit: (deposit, clientMutationId = uid("mut")) => {
        const state = get();
        if (hasMutation(state.deposits, clientMutationId)) return { ok: true, duplicate: true };
        const amount = Number(deposit.amount || 0);
        const account = findAccount(state.accounts, deposit.accountId);
        const goal = state.goals.find((item) => item.id === deposit.goalId);
        if (!account) return { ok: false, error: "Pilih rekening terlebih dahulu." };
        if (!goal) return { ok: false, error: "Pilih target tabungan terlebih dahulu." };
        if (Number(account.balance || 0) < amount) return { ok: false, error: insufficientBalanceMessage() };
        const depositId = uid("dep");
        const transactionId = uid("trx");
        const note = deposit.note || `Nabung ke ${goal.title}`;
        set((current) => ({
          accounts: applyAccountDelta(current.accounts, deposit.accountId, -amount),
          deposits: [
            {
              id: depositId,
              clientMutationId,
              date: localISODate(),
              ...deposit,
              note,
              amount,
            },
            ...current.deposits,
          ],
          transactions: [
            {
              id: transactionId,
              clientMutationId: `${clientMutationId}-trx`,
              linkedDepositId: depositId,
              goalId: deposit.goalId,
              accountId: deposit.accountId,
              type: "expense",
              category: "Tabungan",
              amount,
              date: deposit.date || localISODate(),
              note,
            },
            ...current.transactions,
          ],
        }));
        return { ok: true };
      },
      addTask: (task, clientMutationId = uid("mut")) =>
        set((state) => {
          if (hasMutation(state.tasks, clientMutationId)) return state;
          return {
            tasks: [
              {
                id: uid("task"),
                clientMutationId,
                status: "todo",
                dueTime: "23:59",
                taskType: "Individu",
                checklist: [],
                ...task,
              },
              ...state.tasks,
            ],
          };
        }),
      updateTaskStatus: (id, status) =>
        set((state) => ({
          tasks: state.tasks.map((task) => (task.id === id ? { ...task, status } : task)),
        })),
      updateTask: (id, patch) =>
        set((state) => ({
          tasks: state.tasks.map((task) => (task.id === id ? { ...task, ...patch } : task)),
        })),
      toggleChecklist: (taskId, checklistId) =>
        set((state) => ({
          tasks: state.tasks.map((task) =>
            task.id === taskId
              ? {
                  ...task,
                  checklist: task.checklist.map((item) =>
                    item.id === checklistId ? { ...item, done: !item.done } : item,
                  ),
                }
              : task,
          ),
        })),
      deleteTask: (id) =>
        set((state) => ({
          tasks: state.tasks.filter((task) => task.id !== id),
          events: state.events.filter((event) => event.taskId !== id),
        })),
      addEvent: (event, clientMutationId = uid("mut")) =>
        set((state) => {
          if (hasMutation(state.events, clientMutationId)) return state;
          return {
            events: [
              {
                id: uid("evt"),
                clientMutationId,
                ...event,
              },
              ...state.events,
            ],
          };
        }),
      updateDailyPlan: (day, amount) =>
        set((state) => ({
          dailyPlans: state.dailyPlans.map((plan) =>
            plan.day === day ? { ...plan, amount: Number(amount || 0) } : plan,
          ),
        })),
      updateProfile: (profile) => set((state) => ({ profile: { ...state.profile, ...profile } })),
      updateSettings: (settings) => set((state) => ({ settings: { ...state.settings, ...settings } })),
      toggleDarkMode: () =>
        set((state) => ({ settings: { ...state.settings, darkMode: !state.settings.darkMode } })),
      setActiveMonth: (activeMonth) =>
        set((state) => ({ settings: { ...state.settings, activeMonth } })),
      beginPending: (key) =>
        set((state) => ({ pendingKeys: { ...state.pendingKeys, [key]: true } })),
      endPending: (key) =>
        set((state) => {
          const next = { ...state.pendingKeys };
          delete next[key];
          return { pendingKeys: next };
        }),
      isPending: (key) => Boolean(get().pendingKeys[key]),
      recordRealtimeEvent: (event) =>
        set((state) => ({
          realtimeEvents: [{ id: uid("rt"), at: new Date().toISOString(), ...event }, ...state.realtimeEvents].slice(
            0,
            8,
          ),
        })),
      resetDemoData: () => set(initialState),
    }),
    {
      name: "duitku-store",
      version: 3,
      migrate: () => initialState,
      partialize: (state) => {
        const { pendingKeys, ...persisted } = state;
        return persisted;
      },
    },
  ),
);
