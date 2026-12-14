'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import {
  LayoutDashboard,
  Utensils,
  Lightbulb,
  HeartPulse,
  BookOpen,
  Wallet,
  CalendarCheck,
  Settings,
  Plus,
  Trash2,
  Copy,
  Check,
  ArrowLeft,
  ExternalLink,
  LogIn,
  LogOut,
  Menu,
  X,
} from 'lucide-react';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
const supabase =
  supabaseUrl && supabaseAnonKey ? createClient(supabaseUrl, supabaseAnonKey) : null;

type NavKey =
  | 'overview'
  | 'food'
  | 'ideas'
  | 'health'
  | 'knowledge'
  | 'finance'
  | 'calendar'
  | 'settings';

type MealPeriod = 'morning' | 'lunch' | 'evening' | 'late_night' | 'any';

interface FoodItem {
  id: string;
  name: string;
  address: string;
  meal_period: MealPeriod;
  cuisine: string;
  rating: number;
  maps_url: string;
  notes: string;
}

interface IdeaItem {
  id: string;
  title: string;
  content: string;
  status: 'new' | 'in_progress' | 'completed' | 'archived';
  priority: 'low' | 'medium' | 'high';
}

interface HealthItem {
  id: string;
  log_date: string;
  pushups: number;
  steps: number;
  sleep_hours: number;
  weight_kg: number;
  workout_minutes: number;
  notes: string;
}

interface NoteTopic {
  id: string;
  title: string;
  description: string;
}

interface NoteEntry {
  id: string;
  topic_id: string;
  title: string;
  content: string;
  is_pinned: boolean;
  images?: string[];
}

interface FinanceTx {
  id: string;
  transaction_date: string;
  kind: 'income' | 'expense';
  amount: number;
  title: string;
  notes: string;
}

interface FixedCostItem {
  id: string;
  title: string;
  amount: number;
  day_of_month: number;
  is_active: boolean;
}

interface TaskItem {
  id: string;
  title: string;
  description: string;
  due_date: string;
  status: 'todo' | 'in_progress' | 'done';
  priority: 'low' | 'medium' | 'high';
}

const MEAL_LABELS: Record<MealPeriod, string> = {
  morning: 'Buổi Sáng',
  lunch: 'Buổi Trưa',
  evening: 'Chiều - Tối',
  late_night: 'Ăn Khuya',
  any: 'Mọi Khung Giờ',
};

const NAV_ITEMS: {
  key: NavKey;
  label: string;
  sub: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { key: 'overview', label: 'Tổng quan', sub: 'Sơn Thủy Các', icon: LayoutDashboard },
  { key: 'food', label: 'Quán ăn', sub: 'Sáng · Trưa · Tối · Khuya', icon: Utensils },
  { key: 'ideas', label: 'Kho ý tưởng', sub: 'Linh Cảm & Dự Án', icon: Lightbulb },
  { key: 'health', label: 'Sức khỏe', sub: 'Hít Đất & Chỉ Số', icon: HeartPulse },
  { key: 'knowledge', label: 'Kho kiến thức', sub: 'Ghi Chú 2 Tầng', icon: BookOpen },
  { key: 'finance', label: 'Tài chính', sub: '12 Tháng · Lịch 31 Ngày', icon: Wallet },
  { key: 'calendar', label: 'Lịch & Công việc', sub: 'Kế Hoạch Nhật Ký', icon: CalendarCheck },
  { key: 'settings', label: 'Cài đặt', sub: 'Tài Khoản & Kết Nối', icon: Settings },
];

const STORAGE_KEY = 'PERSONAL_HUB_ANCIENT_V1';

export default function PersonalHubPage() {
  const [activeNav, setActiveNav] = useState<NavKey>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Auth state
  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [authMsg, setAuthMsg] = useState('');

  // 1. Food Map
  const [foods, setFoods] = useState<FoodItem[]>([
    {
      id: 'f-1',
      name: 'Bún Bò Thanh Xuân',
      address: 'Hòa Cường, Đà Nẵng',
      meal_period: 'morning',
      cuisine: 'Bún nước',
      rating: 4.8,
      maps_url: 'https://maps.google.com',
      notes: 'Nước thanh, chả cua ngon',
    },
    {
      id: 'f-2',
      name: 'Cơm Niêu Sơn Thủy',
      address: 'Trung tâm thành phố',
      meal_period: 'lunch',
      cuisine: 'Cơm gia đình',
      rating: 4.6,
      maps_url: 'https://maps.google.com',
      notes: 'Canh chua cá lóc',
    },
  ]);
  const [mealFilter, setMealFilter] = useState<'all' | MealPeriod>('all');
  const [foodForm, setFoodForm] = useState({
    name: '',
    address: '',
    meal_period: 'morning' as MealPeriod,
    cuisine: '',
    rating: '4.5',
    maps_url: '',
    notes: '',
  });

  // 2. Idea Vault
  const [ideas, setIdeas] = useState<IdeaItem[]>([
    {
      id: 'i-1',
      title: 'Bộ sưu tập Prompt & Workflow cá nhân',
      content: 'Phân loại câu lệnh theo từng chủ đề để tra cứu và sao chép nhanh.',
      status: 'in_progress',
      priority: 'high',
    },
  ]);
  const [ideaForm, setIdeaForm] = useState({
    title: '',
    content: '',
    priority: 'medium' as 'low' | 'medium' | 'high',
  });

  // 3. Health
  const todayStr = new Date().toISOString().slice(0, 10);
  const [healthLogs, setHealthLogs] = useState<HealthItem[]>([
    {
      id: 'h-1',
      log_date: todayStr,
      pushups: 40,
      steps: 6500,
      sleep_hours: 7.5,
      weight_kg: 65,
      workout_minutes: 30,
      notes: 'Giữ nhịp đều',
    },
  ]);
  const [healthForm, setHealthForm] = useState({
    log_date: todayStr,
    pushups: '30',
    steps: '',
    sleep_hours: '',
    weight_kg: '',
    workout_minutes: '',
    notes: '',
  });

  // 4. Knowledge Base (Note 2 tầng: Chủ đề -> Ghi chú chi tiết)
  const [topics, setTopics] = useState<NoteTopic[]>([
    { id: 'tp-1', title: 'Câu lệnh AI & Prompt', description: 'Các mẫu câu lệnh tối ưu công việc và phân tích' },
    { id: 'tp-2', title: 'Game & Giải trí', description: 'Mẹo chơi, thiết lập và ghi chú trải nghiệm' },
  ]);
  const [notes, setNotes] = useState<NoteEntry[]>([
    {
      id: 'nt-1',
      topic_id: 'tp-1',
      title: 'Prompt rà soát logic & trình bày',
      content: 'Hãy đóng vai biên tập viên kỹ thuật, kiểm tra tính mạch lạc và trình bày gọn gàng.',
      is_pinned: true,
    },
  ]);
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);
  const [topicTitleInput, setTopicTitleInput] = useState('');
  const [topicDescInput, setTopicDescInput] = useState('');
  const [noteForm, setNoteForm] = useState({ title: '', content: '', images: [] as string[] });
  const [copiedNoteId, setCopiedNoteId] = useState<string | null>(null);

  // 5. Finance (12 tháng + Lịch 31 ngày + Chi phí cố định)
  const now = new Date();
  const [selectedYear] = useState<number>(now.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState<number>(now.getMonth() + 1);
  const [selectedDay, setSelectedDay] = useState<number>(now.getDate());
  const [transactions, setTransactions] = useState<FinanceTx[]>([
    {
      id: 'tx-1',
      transaction_date: todayStr,
      kind: 'expense',
      amount: 45000,
      title: 'Ăn trưa & trà',
      notes: '',
    },
  ]);
  const [fixedCosts, setFixedCosts] = useState<FixedCostItem[]>([
    { id: 'fc-1', title: 'Tiền phòng & sinh hoạt cố định', amount: 2500000, day_of_month: 5, is_active: true },
  ]);
  const [txForm, setTxForm] = useState({
    kind: 'expense' as 'income' | 'expense',
    amount: '',
    title: '',
    notes: '',
  });
  const [fixedForm, setFixedForm] = useState({
    title: '',
    amount: '',
    day_of_month: '1',
  });

  // 6. Calendar & Tasks
  const [tasks, setTasks] = useState<TaskItem[]>([
    {
      id: 'tk-1',
      title: 'Cập nhật sổ chi tiêu cuối ngày',
      description: 'Kiểm tra tiền vào, tiền ra và ghi chú ngày',
      due_date: todayStr,
      status: 'todo',
      priority: 'medium',
    },
  ]);
  const [calendarMonth, setCalendarMonth] = useState(new Date().getMonth());
  const [calendarYear, setCalendarYear] = useState(new Date().getFullYear());
  const [calendarSelectedDate, setCalendarSelectedDate] = useState(todayStr);

  const [taskForm, setTaskForm] = useState({
    title: '',
    description: '',
    due_date: todayStr,
    priority: 'medium' as 'low' | 'medium' | 'high',
  });

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.foods) setFoods(parsed.foods);
        if (parsed.ideas) setIdeas(parsed.ideas);
        if (parsed.healthLogs) setHealthLogs(parsed.healthLogs);
        if (parsed.topics) setTopics(parsed.topics);
        if (parsed.notes) setNotes(parsed.notes);
        if (parsed.transactions) setTransactions(parsed.transactions);
        if (parsed.fixedCosts) setFixedCosts(parsed.fixedCosts);
        if (parsed.tasks) setTasks(parsed.tasks);
      }
    } catch {
      // Bỏ qua lỗi đọc localStorage
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          foods,
          ideas,
          healthLogs,
          topics,
          notes,
          transactions,
          fixedCosts,
          tasks,
        })
      );
    } catch {
      // Bỏ qua lỗi ghi localStorage
    }
  }, [foods, ideas, healthLogs, topics, notes, transactions, fixedCosts, tasks]);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      const session = data.session;
      setUserId(session?.user?.id ?? null);
      setUserEmail(session?.user?.email ?? null);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserId(session?.user?.id ?? null);
      setUserEmail(session?.user?.email ?? null);
    });
    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthMsg('');
    if (!supabase) {
      setAuthMsg('Chưa cấu hình biến môi trường Supabase.');
      return;
    }
    const { error } = await supabase.auth.signInWithPassword({
      email: emailInput.trim(),
      password: passwordInput,
    });
    if (error) {
      setAuthMsg(`Đăng nhập chưa thành công: ${error.message}`);
    } else {
      setAuthMsg('Đã đăng nhập tài khoản cá nhân.');
      setPasswordInput('');
    }
  };

  const handleLogout = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setAuthMsg('Đã đăng xuất.');
  };

  const formatVnd = (val: number) => `${Number(val || 0).toLocaleString('vi-VN')} đ`;
  const pad2 = (n: number) => String(n).padStart(2, '0');
  const activeDayDateStr = `${selectedYear}-${pad2(selectedMonth)}-${pad2(selectedDay)}`;

  const monthPrefix = `${selectedYear}-${pad2(selectedMonth)}-`;
  const monthTransactions = useMemo(
    () => transactions.filter((t) => t.transaction_date.startsWith(monthPrefix)),
    [transactions, monthPrefix]
  );

  const monthIncome = useMemo(
    () =>
      monthTransactions
        .filter((t) => t.kind === 'income')
        .reduce((acc, item) => acc + Number(item.amount || 0), 0),
    [monthTransactions]
  );

  const monthDailyExpense = useMemo(
    () =>
      monthTransactions
        .filter((t) => t.kind === 'expense')
        .reduce((acc, item) => acc + Number(item.amount || 0), 0),
    [monthTransactions]
  );

  const activeFixedTotal = useMemo(
    () =>
      fixedCosts
        .filter((fc) => fc.is_active)
        .reduce((acc, item) => acc + Number(item.amount || 0), 0),
    [fixedCosts]
  );

  const monthTotalExpense = monthDailyExpense + activeFixedTotal;
  const monthNetBalance = monthIncome - monthTotalExpense;

  const totalPushups = useMemo(
    () => healthLogs.reduce((acc, h) => acc + Number(h.pushups || 0), 0),
    [healthLogs]
  );

  const selectedTopic = useMemo(
    () => topics.find((t) => t.id === selectedTopicId) || null,
    [topics, selectedTopicId]
  );

  const topicNotes = useMemo(
    () => notes.filter((n) => n.topic_id === selectedTopicId),
    [notes, selectedTopicId]
  );

  const addFood = (e: React.FormEvent) => {
    e.preventDefault();
    if (!foodForm.name.trim()) return;
    const item: FoodItem = {
      id: `f-${Date.now()}`,
      name: foodForm.name.trim(),
      address: foodForm.address.trim(),
      meal_period: foodForm.meal_period,
      cuisine: foodForm.cuisine.trim(),
      rating: Number(foodForm.rating) || 4.5,
      maps_url: foodForm.maps_url.trim(),
      notes: foodForm.notes.trim(),
    };
    setFoods((prev) => [item, ...prev]);
    setFoodForm({
      name: '',
      address: '',
      meal_period: foodForm.meal_period,
      cuisine: '',
      rating: '4.5',
      maps_url: '',
      notes: '',
    });
  };

  const addIdea = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ideaForm.title.trim()) return;
    setIdeas((prev) => [
      {
        id: `i-${Date.now()}`,
        title: ideaForm.title.trim(),
        content: ideaForm.content.trim(),
        status: 'new',
        priority: ideaForm.priority,
      },
      ...prev,
    ]);
    setIdeaForm({ title: '', content: '', priority: 'medium' });
  };

  const addHealthLog = (e: React.FormEvent) => {
    e.preventDefault();
    const pushupsNum = Math.max(0, Number(healthForm.pushups || 0));
    setHealthLogs((prev) => [
      {
        id: `h-${Date.now()}`,
        log_date: healthForm.log_date || todayStr,
        pushups: pushupsNum,
        steps: Math.max(0, Number(healthForm.steps || 0)),
        sleep_hours: Math.max(0, Number(healthForm.sleep_hours || 0)),
        weight_kg: Math.max(0, Number(healthForm.weight_kg || 0)),
        workout_minutes: Math.max(0, Number(healthForm.workout_minutes || 0)),
        notes: healthForm.notes.trim(),
      },
      ...prev,
    ]);
    setHealthForm((prev) => ({ ...prev, pushups: '20', notes: '' }));
  };

  const quickPushups = (amount: number) => {
    setHealthLogs((prev) => [
      {
        id: `h-${Date.now()}`,
        log_date: todayStr,
        pushups: amount,
        steps: 0,
        sleep_hours: 0,
        weight_kg: 0,
        workout_minutes: 0,
        notes: `Ghi nhanh +${amount} cái hít đất`,
      },
      ...prev,
    ]);
  };

  const addTopic = (e: React.FormEvent) => {
    e.preventDefault();
    if (!topicTitleInput.trim()) return;
    setTopics((prev) => [
      ...prev,
      {
        id: `tp-${Date.now()}`,
        title: topicTitleInput.trim(),
        description: topicDescInput.trim() || 'Chủ đề ghi chú cá nhân',
      },
    ]);
    setTopicTitleInput('');
    setTopicDescInput('');
  };

  const handleNoteImages = (files: FileList | null) => {
    if (!files?.length) return;
    const selected = Array.from(files).slice(0, 5 - noteForm.images.length);
    selected.forEach((file) => {
      if (!file.type.startsWith('image/')) return;
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const maxSide = 1400;
          const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          const ctx = canvas.getContext('2d');
          if (!ctx) return;
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const compressed = canvas.toDataURL('image/jpeg', 0.78);
          setNoteForm((prev) => ({ ...prev, images: [...prev.images, compressed].slice(0, 5) }));
        };
        img.src = String(reader.result);
      };
      reader.readAsDataURL(file);
    });
  };

  const addNoteInTopic = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTopicId || !noteForm.title.trim()) return;
    setNotes((prev) => [
      {
        id: `nt-${Date.now()}`,
        topic_id: selectedTopicId,
        title: noteForm.title.trim(),
        content: noteForm.content.trim(),
        is_pinned: false,
        images: noteForm.images,
      },
      ...prev,
    ]);
    setNoteForm({ title: '', content: '', images: [] });
  };

  const addTransactionForSelectedDay = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(txForm.amount);
    if (!amt || amt <= 0) return;
    setTransactions((prev) => [
      {
        id: `tx-${Date.now()}`,
        transaction_date: activeDayDateStr,
        kind: txForm.kind,
        amount: amt,
        title: txForm.title.trim() || (txForm.kind === 'income' ? 'Tiền vào' : 'Tiền ra'),
        notes: txForm.notes.trim(),
      },
      ...prev,
    ]);
    setTxForm({ kind: txForm.kind, amount: '', title: '', notes: '' });
  };

  const addFixedCost = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(fixedForm.amount);
    if (!fixedForm.title.trim() || !amt || amt <= 0) return;
    const dayClamped = Math.min(31, Math.max(1, Number(fixedForm.day_of_month || 1)));
    setFixedCosts((prev) => [
      ...prev,
      {
        id: `fc-${Date.now()}`,
        title: fixedForm.title.trim(),
        amount: amt,
        day_of_month: dayClamped,
        is_active: true,
      },
    ]);
    setFixedForm({ title: '', amount: '', day_of_month: '1' });
  };

  const addTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskForm.title.trim()) return;
    const dueDate = taskForm.due_date || todayStr;
    setTasks((prev) => [
      {
        id: `tk-${Date.now()}`,
        title: taskForm.title.trim(),
        description: taskForm.description.trim(),
        due_date: dueDate,
        status: 'todo',
        priority: taskForm.priority,
      },
      ...prev,
    ]);
    setCalendarSelectedDate(dueDate);
    const due = new Date(`${dueDate}T12:00:00`);
    setCalendarMonth(due.getMonth());
    setCalendarYear(due.getFullYear());
    setTaskForm({ title: '', description: '', due_date: todayStr, priority: 'medium' });
  };

  const filteredFoods = useMemo(
    () => (mealFilter === 'all' ? foods : foods.filter((f) => f.meal_period === mealFilter)),
    [foods, mealFilter]
  );

  const calendarFirstDay = new Date(calendarYear, calendarMonth, 1).getDay();
  const calendarDays = new Date(calendarYear, calendarMonth + 1, 0).getDate();
  const calendarCells = [...Array(calendarFirstDay).fill(null), ...Array.from({ length: calendarDays }, (_, i) => i + 1)];
  const calendarDateKey = (day: number) => `${calendarYear}-${pad2(calendarMonth + 1)}-${pad2(day)}`;
  const selectedDateTasks = tasks.filter((task) => task.due_date === calendarSelectedDate);
  const moveCalendarMonth = (delta: number) => {
    const next = new Date(calendarYear, calendarMonth + delta, 1);
    setCalendarMonth(next.getMonth()); setCalendarYear(next.getFullYear());
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row text-[#78634B]">
      {/* Thanh điều hướng Mobile */}
      <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 ancient-sidebar border-b border-[#C6A66B]/45">
        <div>
          <p className="font-ancient-serif text-lg font-bold tracking-wide text-[#78634B]">
            PERSONAL HUB
          </p>
          <p className="text-[11px] text-[#829A91] font-medium">Sơn Thủy Thư Phòng</p>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          className="p-2 rounded-xl bg-[#E8D9B8]/70 border border-[#C6A66B]/50 text-[#78634B]"
          aria-label="Mở menu"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      {/* Sidebar Cổ Phong bên trái */}
      <aside
        className={`${
          mobileMenuOpen ? 'block' : 'hidden'
        } lg:block w-full lg:w-72 shrink-0 ancient-sidebar lg:min-h-screen p-4 lg:p-5 z-20`}
      >
        <div className="hidden lg:block pb-5 mb-4 border-b border-[#C6A66B]/40">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#E8D9B8]/70 border border-[#C6A66B]/45 text-[11px] font-medium text-[#78634B]">
            <span className="w-2 h-2 rounded-full bg-[#829A91]" />
            Sơn Thủy Hữu Tình
          </div>
          <h1 className="font-ancient-serif text-2xl font-bold mt-2.5 tracking-wide text-[#78634B]">
            PERSONAL HUB
          </h1>
          <p className="text-xs text-[#78634B]/75 mt-0.5">
            An nhiên giữa núi non · Quản lý trọn vẹn
          </p>
        </div>

        <nav className="space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setActiveNav(item.key);
                  setSelectedTopicId(null);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-left transition-all ${
                  active
                    ? 'bg-[#829A91] text-[#F5F0E6] shadow-sm border border-[#78634B]/20'
                    : 'text-[#78634B] hover:bg-[#E8D9B8]/65 border border-transparent hover:border-[#C6A66B]/35'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#F5F0E6]' : 'text-[#829A91]'}`} />
                <div className="min-w-0">
                  <div className="text-sm font-semibold truncate">{item.label}</div>
                  <div
                    className={`text-[11px] truncate ${
                      active ? 'text-[#F5F0E6]/85' : 'text-[#78634B]/65'
                    }`}
                  >
                    {item.sub}
                  </div>
                </div>
              </button>
            );
          })}
        </nav>

        <div className="mt-6 pt-4 border-t border-[#C6A66B]/40">
          <div className="p-3 rounded-xl bg-[#E8D9B8]/55 border border-[#C6A66B]/45 text-xs">
            <div className="font-semibold text-[#78634B]">
              {userEmail ? `Đã vào: ${userEmail}` : 'Chế độ Không gian cá nhân'}
            </div>
            <div className="text-[11px] text-[#78634B]/75 mt-0.5">
              {userId ? 'Đã liên kết tài khoản Supabase' : 'Lưu cục bộ & sẵn sàng đồng bộ'}
            </div>
          </div>
        </div>
      </aside>

      {/* Nội dung chính */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:px-10 lg:py-5 w-full ancient-page-enter">
        {/* 1. OVERVIEW */}
        {activeNav === 'overview' && (
          <div className="space-y-6">
            <div className="overview-hero p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-widest text-[#829A91] font-semibold">
                  Vân Sơn Thư Các
                </p>
                <h2 className="font-ancient-serif text-2xl sm:text-3xl font-bold text-[#78634B] mt-1">
                  Chào bạn, giữa mây núi thanh bình
                </h2>
                <p className="text-sm text-[#78634B]/80 mt-1">
                  Hôm nay ({todayStr}) — sắp xếp quán ăn, ý tưởng, rèn luyện và dòng tiền thong dong.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setActiveNav('finance')}
                  className="px-4 py-2 rounded-xl bg-[#829A91] text-[#F5F0E6] text-xs font-semibold hover:opacity-95 transition"
                >
                  Sổ Tiền Bạc
                </button>
                <button
                  type="button"
                  onClick={() => setActiveNav('knowledge')}
                  className="px-4 py-2 rounded-xl bg-[#E8D9B8] text-[#78634B] border border-[#C6A66B]/60 text-xs font-semibold hover:bg-[#E8D9B8]/80 transition"
                >
                  Note 2 Tầng
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <div className="ancient-card overview-stat p-4">
                <p className="text-xs text-[#78634B]/75">Chi tiêu tháng {selectedMonth}</p>
                <p className="font-ancient-serif text-2xl font-bold text-[#78634B] mt-1">
                  {formatVnd(monthTotalExpense)}
                </p>
                <p className="text-[11px] text-[#829A91] mt-1">
                  Cố định: {formatVnd(activeFixedTotal)}
                </p>
              </div>

              <div className="ancient-card overview-stat p-4">
                <p className="text-xs text-[#78634B]/75">Tổng hít đất ghi nhận</p>
                <p className="font-ancient-serif text-2xl font-bold text-[#78634B] mt-1">
                  {totalPushups} cái
                </p>
                <p className="text-[11px] text-[#829A91] mt-1">{healthLogs.length} lần ghi chép</p>
              </div>

              <div className="ancient-card overview-stat p-4">
                <p className="text-xs text-[#78634B]/75">Kho ý tưởng & Note</p>
                <p className="font-ancient-serif text-2xl font-bold text-[#78634B] mt-1">
                  {ideas.length} ý tưởng · {notes.length} note
                </p>
                <p className="text-[11px] text-[#829A91] mt-1">{topics.length} chủ đề phân tầng</p>
              </div>

              <div className="ancient-card overview-stat p-4">
                <p className="text-xs text-[#78634B]/75">Quán ngon đã lưu</p>
                <p className="font-ancient-serif text-2xl font-bold text-[#78634B] mt-1">
                  {foods.length} địa điểm
                </p>
                <p className="text-[11px] text-[#829A91] mt-1">Sáng · Trưa · Chiều-Tối · Khuya</p>
              </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-5 gap-4">
              <section className="ancient-card overview-lower-card xl:col-span-3 overflow-hidden p-5 sm:p-6 flex flex-col sm:flex-row items-stretch gap-5">
                <div className="sm:w-1/2 min-h-44 rounded-xl overflow-hidden border border-white/70 shadow-inner relative journey-art">
                  <div className="absolute inset-0 bg-gradient-to-t from-[#26372f]/30 via-transparent to-transparent" />
                  <span className="absolute bottom-3 left-3 text-white/95 text-xs tracking-[.22em]">山水 · HÀNH TRÌNH</span>
                </div>
                <div className="flex-1 flex flex-col justify-center items-start py-2">
                  <p className="text-xs font-semibold tracking-widest text-[#9b8056] uppercase">✦ Hành trình của bạn</p>
                  <p className="font-ancient-serif text-xl sm:text-2xl italic leading-relaxed text-[#55483a] mt-3">“Mỗi ngày là một bước tiến gần hơn đến phiên bản tốt hơn của chính mình.”</p>
                  <div className="mt-4 w-20 h-px bg-[#c6a66b]" />
                </div>
              </section>
              <section className="ancient-card overview-lower-card xl:col-span-2 p-5 sm:p-6">
                <div className="flex items-center justify-between gap-3 mb-4">
                  <h3 className="font-ancient-serif text-xl font-bold text-[#55483a]">▦ Lịch hôm nay</h3>
                  <button type="button" onClick={() => setActiveNav('calendar')} className="text-xs font-semibold text-[#8b7658] hover:underline">Xem lịch →</button>
                </div>
                <div className="flex gap-5 items-center">
                  <div className="min-w-[92px] border-r border-[#c6a66b]/55 pr-4">
                    <p className="font-ancient-serif text-5xl font-bold text-[#4c4035]">{new Date().getDate()}</p>
                    <p className="text-sm font-semibold mt-1">{new Intl.DateTimeFormat('vi-VN',{weekday:'long'}).format(new Date())}</p>
                    <p className="text-xs text-[#78634B]/70">Tháng {new Date().getMonth()+1}, {new Date().getFullYear()}</p>
                  </div>
                  <div className="flex-1 space-y-3 min-w-0">
                    {tasks.filter((task) => task.due_date === todayStr).slice(0,3).map((task) => (
                      <div key={task.id} className="flex items-start gap-2 text-sm min-w-0"><span className={`mt-1 w-3.5 h-3.5 rounded-full border shrink-0 ${task.status === 'done' ? 'bg-[#829a91] border-[#829a91]' : 'border-[#c6a66b]'}`} /><span className={`truncate ${task.status === 'done' ? 'line-through opacity-55' : ''}`}>{task.title}</span></div>
                    ))}
                    {tasks.filter((task) => task.due_date === todayStr).length === 0 && <p className="text-sm text-[#78634B]/65">Hôm nay chưa có công việc nào.</p>}
                  </div>
                </div>
              </section>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {NAV_ITEMS.filter((n) => n.key !== 'overview' && n.key !== 'settings').map((card) => {
                const Icon = card.icon;
                return (
                  <button
                    key={card.key}
                    type="button"
                    onClick={() => setActiveNav(card.key)}
                    className="ancient-card p-4 text-left flex items-start gap-3.5"
                  >
                    <div className="p-2.5 rounded-xl bg-[#B8CCC2]/45 border border-[#829A91]/35 text-[#78634B]">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-ancient-serif text-lg font-bold text-[#78634B]">
                        {card.label}
                      </h3>
                      <p className="text-xs text-[#78634B]/75 mt-0.5">{card.sub}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 2. FOOD MAP */}
        {activeNav === 'food' && (
          <div className="space-y-6">
            <div>
              <h2 className="font-ancient-serif text-2xl sm:text-3xl font-bold text-[#78634B]">
                Quán Ăn Theo Khung Giờ
              </h2>
              <p className="text-xs text-[#78634B]/75 mt-0.5">
                Phân loại địa chỉ ngon cho buổi sáng, trưa, chiều-tối và khuya
              </p>
            </div>

            <form
              onSubmit={addFood}
              className="ancient-card p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3"
            >
              <input
                placeholder="Tên quán ngon..."
                value={foodForm.name}
                onChange={(e) => setFoodForm({ ...foodForm, name: e.target.value })}
                className="lg:col-span-2 px-3 py-2 rounded-xl bg-[#F5F0E6] border border-[#C6A66B]/60 text-sm text-[#78634B]"
              />
              <select
                value={foodForm.meal_period}
                onChange={(e) =>
                  setFoodForm({ ...foodForm, meal_period: e.target.value as MealPeriod })
                }
                className="px-3 py-2 rounded-xl bg-[#F5F0E6] border border-[#C6A66B]/60 text-sm text-[#78634B]"
              >
                <option value="morning">Buổi Sáng</option>
                <option value="lunch">Buổi Trưa</option>
                <option value="evening">Chiều - Tối</option>
                <option value="late_night">Ăn Khuya</option>
                <option value="any">Mọi Khung Giờ</option>
              </select>
              <input
                placeholder="Địa chỉ..."
                value={foodForm.address}
                onChange={(e) => setFoodForm({ ...foodForm, address: e.target.value })}
                className="px-3 py-2 rounded-xl bg-[#F5F0E6] border border-[#C6A66B]/60 text-sm text-[#78634B]"
              />
              <input
                placeholder="Link Maps / Ghi chú..."
                value={foodForm.maps_url}
                onChange={(e) => setFoodForm({ ...foodForm, maps_url: e.target.value })}
                className="px-3 py-2 rounded-xl bg-[#F5F0E6] border border-[#C6A66B]/60 text-sm text-[#78634B]"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#829A91] text-[#F5F0E6] text-sm font-semibold inline-flex items-center justify-center gap-1.5 hover:opacity-95"
              >
                <Plus className="w-4 h-4" /> Lưu quán
              </button>
            </form>

            <div className="flex flex-wrap gap-2">
              {(
                [
                  ['all', 'Tất cả'],
                  ['morning', 'Buổi Sáng'],
                  ['lunch', 'Buổi Trưa'],
                  ['evening', 'Chiều - Tối'],
                  ['late_night', 'Ăn Khuya'],
                  ['any', 'Mọi Khung Giờ'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setMealFilter(key)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
                    mealFilter === key
                      ? 'bg-[#829A91] text-[#F5F0E6] border-[#829A91]'
                      : 'bg-[#F5F0E6]/85 text-[#78634B] border-[#C6A66B]/50 hover:bg-[#E8D9B8]/70'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredFoods.map((food) => (
                <div key={food.id} className="ancient-card p-4 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#B8CCC2]/55 text-[#78634B] border border-[#829A91]/35">
                        {MEAL_LABELS[food.meal_period]}
                      </span>
                      <button
                        type="button"
                        onClick={() => setFoods((prev) => prev.filter((x) => x.id !== food.id))}
                        className="text-[#78634B]/55 hover:text-[#78634B]"
                        aria-label="Xóa quán"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <h3 className="font-ancient-serif text-xl font-bold text-[#78634B] mt-2">
                      {food.name}
                    </h3>
                    {food.address && (
                      <p className="text-xs text-[#78634B]/80 mt-1">Địa chỉ: {food.address}</p>
                    )}
                    {food.notes && (
                      <p className="text-xs text-[#78634B]/70 mt-1">Ghi chú: {food.notes}</p>
                    )}
                  </div>
                  {food.maps_url && (
                    <a
                      href={food.maps_url.startsWith('http') ? food.maps_url : `https://${food.maps_url}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#829A91] hover:underline"
                    >
                      Mở bản đồ <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 3. IDEA VAULT */}
        {activeNav === 'ideas' && (
          <div className="space-y-6">
            <div>
              <h2 className="font-ancient-serif text-2xl sm:text-3xl font-bold text-[#78634B]">
                Kho Ý Tưởng
              </h2>
              <p className="text-xs text-[#78634B]/75 mt-0.5">
                Ghi nhanh các ý tưởng chợt lóe lên để nuôi dưỡng lâu dài
              </p>
            </div>

            <form onSubmit={addIdea} className="ancient-card p-4 sm:p-5 space-y-3">
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  placeholder="Tiêu đề ý tưởng..."
                  value={ideaForm.title}
                  onChange={(e) => setIdeaForm({ ...ideaForm, title: e.target.value })}
                  className="flex-1 px-3 py-2 rounded-xl bg-[#F5F0E6] border border-[#C6A66B]/60 text-sm text-[#78634B]"
                />
                <select
                  value={ideaForm.priority}
                  onChange={(e) =>
                    setIdeaForm({
                      ...ideaForm,
                      priority: e.target.value as 'low' | 'medium' | 'high',
                    })
                  }
                  className="px-3 py-2 rounded-xl bg-[#F5F0E6] border border-[#C6A66B]/60 text-sm text-[#78634B]"
                >
                  <option value="low">Mức độ: Nhẹ</option>
                  <option value="medium">Mức độ: Vừa</option>
                  <option value="high">Mức độ: Cao</option>
                </select>
              </div>
              <textarea
                rows={3}
                placeholder="Nội dung chi tiết ý tưởng..."
                value={ideaForm.content}
                onChange={(e) => setIdeaForm({ ...ideaForm, content: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#F5F0E6] border border-[#C6A66B]/60 text-sm text-[#78634B]"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#829A91] text-[#F5F0E6] text-sm font-semibold inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" /> Thêm ý tưởng
              </button>
            </form>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {ideas.map((idea) => (
                <div key={idea.id} className="ancient-card p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#E8D9B8] text-[#78634B] border border-[#C6A66B]/50">
                      Ưu tiên: {idea.priority}
                    </span>
                    <button
                      type="button"
                      onClick={() => setIdeas((prev) => prev.filter((x) => x.id !== idea.id))}
                      className="text-[#78634B]/55 hover:text-[#78634B]"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <h3 className="font-ancient-serif text-xl font-bold text-[#78634B]">{idea.title}</h3>
                  <p className="text-sm text-[#78634B]/85 whitespace-pre-line">{idea.content}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 4. HEALTH */}
        {activeNav === 'health' && (
          <div className="space-y-6">
            <div>
              <h2 className="font-ancient-serif text-2xl sm:text-3xl font-bold text-[#78634B]">
                Quản Lý Sức Khỏe & Hít Đất
              </h2>
              <p className="text-xs text-[#78634B]/75 mt-0.5">
                Ghi nhận số lần hít đất, bước chân, giấc ngủ và cân nặng
              </p>
            </div>

            <div className="ancient-card p-4 flex flex-wrap items-center gap-2.5">
              <span className="text-xs font-semibold text-[#78634B] mr-1">Ghi nhanh hít đất:</span>
              {[15, 20, 30, 50].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => quickPushups(num)}
                  className="px-3.5 py-1.5 rounded-xl bg-[#B8CCC2]/55 hover:bg-[#829A91] hover:text-[#F5F0E6] text-[#78634B] border border-[#829A91]/40 text-xs font-semibold transition"
                >
                  +{num} cái
                </button>
              ))}
            </div>

            <form
              onSubmit={addHealthLog}
              className="ancient-card p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3"
            >
              <input
                type="date"
                value={healthForm.log_date}
                onChange={(e) => setHealthForm({ ...healthForm, log_date: e.target.value })}
                className="px-3 py-2 rounded-xl bg-[#F5F0E6] border border-[#C6A66B]/60 text-sm text-[#78634B]"
              />
              <input
                type="number"
                placeholder="Hít đất (cái)"
                value={healthForm.pushups}
                onChange={(e) => setHealthForm({ ...healthForm, pushups: e.target.value })}
                className="px-3 py-2 rounded-xl bg-[#F5F0E6] border border-[#C6A66B]/60 text-sm text-[#78634B]"
              />
              <input
                type="number"
                placeholder="Số bước chân"
                value={healthForm.steps}
                onChange={(e) => setHealthForm({ ...healthForm, steps: e.target.value })}
                className="px-3 py-2 rounded-xl bg-[#F5F0E6] border border-[#C6A66B]/60 text-sm text-[#78634B]"
              />
              <input
                type="number"
                step="0.1"
                placeholder="Cân nặng (kg)"
                value={healthForm.weight_kg}
                onChange={(e) => setHealthForm({ ...healthForm, weight_kg: e.target.value })}
                className="px-3 py-2 rounded-xl bg-[#F5F0E6] border border-[#C6A66B]/60 text-sm text-[#78634B]"
              />
              <input
                placeholder="Ghi chú thêm..."
                value={healthForm.notes}
                onChange={(e) => setHealthForm({ ...healthForm, notes: e.target.value })}
                className="px-3 py-2 rounded-xl bg-[#F5F0E6] border border-[#C6A66B]/60 text-sm text-[#78634B]"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#829A91] text-[#F5F0E6] text-sm font-semibold"
              >
                + Lưu nhật ký
              </button>
            </form>

            <div className="ancient-card divide-y divide-[#C6A66B]/30">
              {healthLogs.map((log) => (
                <div key={log.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#E8D9B8] text-[#78634B]">
                      {log.log_date}
                    </span>
                    <span className="ml-3 font-semibold text-sm text-[#78634B]">
                      Hít đất: {log.pushups} cái
                    </span>
                    {log.steps ? (
                      <span className="ml-3 text-xs text-[#78634B]/80">· {log.steps} bước</span>
                    ) : null}
                    {log.weight_kg ? (
                      <span className="ml-3 text-xs text-[#78634B]/80">· {log.weight_kg} kg</span>
                    ) : null}
                    {log.notes ? (
                      <p className="text-xs text-[#78634B]/70 mt-1">{log.notes}</p>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    onClick={() => setHealthLogs((prev) => prev.filter((x) => x.id !== log.id))}
                    className="text-[#78634B]/55 hover:text-[#78634B]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 5. KNOWLEDGE BASE (NOTE 2 TẦNG) */}
        {activeNav === 'knowledge' && (
          <div className="space-y-6">
            {!selectedTopic ? (
              <>
                <div>
                  <h2 className="font-ancient-serif text-2xl sm:text-3xl font-bold text-[#78634B]">
                    Kho Kiến Thức — Tầng 1: Chủ Đề
                  </h2>
                  <p className="text-xs text-[#78634B]/75 mt-0.5">
                    Tạo chủ đề rồi bấm vào để viết ghi chú chi tiết bên trong
                  </p>
                </div>

                <form
                  onSubmit={addTopic}
                  className="ancient-card p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-3 gap-3"
                >
                  <input
                    placeholder="Tên chủ đề mới (VD: Câu lệnh AI)..."
                    value={topicTitleInput}
                    onChange={(e) => setTopicTitleInput(e.target.value)}
                    className="px-3 py-2 rounded-xl bg-[#F5F0E6] border border-[#C6A66B]/60 text-sm text-[#78634B]"
                  />
                  <input
                    placeholder="Mô tả ngắn gọn..."
                    value={topicDescInput}
                    onChange={(e) => setTopicDescInput(e.target.value)}
                    className="px-3 py-2 rounded-xl bg-[#F5F0E6] border border-[#C6A66B]/60 text-sm text-[#78634B]"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-[#829A91] text-[#F5F0E6] text-sm font-semibold inline-flex items-center justify-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" /> Thêm chủ đề
                  </button>
                </form>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {topics.map((topic) => {
                    const count = notes.filter((n) => n.topic_id === topic.id).length;
                    return (
                      <div
                        key={topic.id}
                        onClick={() => setSelectedTopicId(topic.id)}
                        className="ancient-card p-5 cursor-pointer flex flex-col justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-[#829A91]">
                              {count} ghi chú chi tiết
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setTopics((prev) => prev.filter((t) => t.id !== topic.id));
                              }}
                              className="text-[#78634B]/55 hover:text-[#78634B]"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                          <h3 className="font-ancient-serif text-xl font-bold text-[#78634B] mt-2">
                            {topic.title}
                          </h3>
                          <p className="text-xs text-[#78634B]/75 mt-1">{topic.description}</p>
                        </div>
                        <span className="text-xs font-semibold text-[#829A91]">
                          Mở ghi chú bên trong →
                        </span>
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedTopicId(null)}
                    className="p-2.5 rounded-xl bg-[#F5F0E6]/90 border border-[#C6A66B]/60 text-[#78634B] hover:bg-[#E8D9B8]"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <div>
                    <p className="text-xs font-semibold text-[#829A91]">Tầng 2 · Chủ đề đang chọn</p>
                    <h2 className="font-ancient-serif text-2xl sm:text-3xl font-bold text-[#78634B]">
                      {selectedTopic.title}
                    </h2>
                  </div>
                </div>

                <form onSubmit={addNoteInTopic} className="ancient-card p-4 sm:p-5 space-y-3">
                  <input
                    placeholder="Tiêu đề ghi chú / Tên câu lệnh..."
                    value={noteForm.title}
                    onChange={(e) => setNoteForm({ ...noteForm, title: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#F5F0E6] border border-[#C6A66B]/60 text-sm text-[#78634B]"
                  />
                  <textarea
                    rows={4}
                    placeholder="Nội dung chi tiết hoặc câu lệnh..."
                    value={noteForm.content}
                    onChange={(e) => setNoteForm({ ...noteForm, content: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#F5F0E6] border border-[#C6A66B]/60 text-sm text-[#78634B]"
                  />
                  <div className="rounded-xl border border-dashed border-[#C6A66B]/70 bg-[#E8D9B8]/25 p-3 space-y-3">
                    <label className="inline-flex items-center gap-2 cursor-pointer text-sm font-semibold text-[#78634B]">
                      <Plus className="w-4 h-4" /> Đính kèm hình ảnh (tối đa 5 ảnh)
                      <input type="file" accept="image/*" multiple className="hidden"
                        onChange={(e) => { handleNoteImages(e.target.files); e.currentTarget.value = ''; }} />
                    </label>
                    {noteForm.images.length > 0 && (
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                        {noteForm.images.map((src, index) => (
                          <div key={index} className="relative">
                            <img src={src} alt={`Ảnh đính kèm ${index + 1}`} className="w-full h-24 object-cover rounded-lg border border-[#C6A66B]/50" />
                            <button type="button" onClick={() => setNoteForm((prev) => ({ ...prev, images: prev.images.filter((_, i) => i !== index) }))}
                              className="absolute top-1 right-1 rounded-full bg-[#78634B] text-white p-1" aria-label="Xóa ảnh"><X className="w-3 h-3" /></button>
                          </div>
                        ))}
                      </div>
                    )}
                    <p className="text-[11px] text-[#78634B]/65">Ảnh được tự động thu nhỏ để tiết kiệm dung lượng lưu trên trình duyệt.</p>
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-[#829A91] text-[#F5F0E6] text-sm font-semibold inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" /> Lưu vào {selectedTopic.title}
                  </button>
                </form>

                <div className="space-y-3">
                  {topicNotes.map((note) => (
                    <div key={note.id} className="ancient-card p-4 sm:p-5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-ancient-serif text-lg font-bold text-[#78634B]">
                          {note.title}
                        </h3>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(note.content);
                              setCopiedNoteId(note.id);
                              setTimeout(() => setCopiedNoteId(null), 1800);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-[#E8D9B8] border border-[#C6A66B]/55 text-xs font-semibold text-[#78634B] inline-flex items-center gap-1"
                          >
                            {copiedNoteId === note.id ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-[#829A91]" /> Đã chép
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" /> Sao chép
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => setNotes((prev) => prev.filter((x) => x.id !== note.id))}
                            className="text-[#78634B]/55 hover:text-[#78634B]"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      <pre className="p-3 rounded-xl bg-[#F5F0E6] border border-[#C6A66B]/40 text-xs sm:text-sm text-[#78634B] whitespace-pre-wrap font-ancient-sans">
                        {note.content}
                      </pre>
                      {note.images && note.images.length > 0 && (
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          {note.images.map((src, index) => (
                            <a key={index} href={src} target="_blank" rel="noreferrer" className="block">
                              <img src={src} alt={`Ảnh ghi chú ${index + 1}`} className="w-full h-32 object-cover rounded-xl border border-[#C6A66B]/50 hover:opacity-90 transition" />
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {/* 6. FINANCE (12 THÁNG & LỊCH 31 NGÀY) */}
        {activeNav === 'finance' && (
          <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h2 className="font-ancient-serif text-2xl sm:text-3xl font-bold text-[#78634B]">
                  Quản Lý Tiền Bạc — {selectedYear}
                </h2>
                <p className="text-xs text-[#78634B]/75 mt-0.5">
                  Chọn 12 tháng, xem lịch 31 ngày, ghi tiền vào / tiền ra và chi phí cố định
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {Array.from({ length: 12 }, (_, idx) => idx + 1).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      setSelectedMonth(m);
                      setSelectedDay(1);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition ${
                      selectedMonth === m
                        ? 'bg-[#829A91] text-[#F5F0E6] border-[#829A91]'
                        : 'bg-[#F5F0E6]/85 text-[#78634B] border-[#C6A66B]/50 hover:bg-[#E8D9B8]/70'
                    }`}
                  >
                    T{m}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="ancient-card p-4">
                <p className="text-xs text-[#78634B]/75">Tiền vào tháng {selectedMonth}</p>
                <p className="font-ancient-serif text-xl font-bold text-[#829A91] mt-1">
                  +{formatVnd(monthIncome)}
                </p>
              </div>
              <div className="ancient-card p-4">
                <p className="text-xs text-[#78634B]/75">Chi phí cố định tháng</p>
                <p className="font-ancient-serif text-xl font-bold text-[#78634B] mt-1">
                  {formatVnd(activeFixedTotal)}
                </p>
              </div>
              <div className="ancient-card p-4">
                <p className="text-xs text-[#78634B]/75">Tổng tiền ra (Ngày + Cố định)</p>
                <p className="font-ancient-serif text-xl font-bold text-[#78634B] mt-1">
                  -{formatVnd(monthTotalExpense)}
                </p>
              </div>
              <div className="ancient-card p-4">
                <p className="text-xs text-[#78634B]/75">Còn lại tháng {selectedMonth}</p>
                <p className="font-ancient-serif text-xl font-bold text-[#78634B] mt-1">
                  {formatVnd(monthNetBalance)}
                </p>
              </div>
            </div>

            <div className="ancient-card p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-ancient-serif text-lg font-bold text-[#78634B]">
                  Lịch 31 Ngày — Tháng {selectedMonth}/{selectedYear}
                </h3>
                <span className="text-xs text-[#78634B]/75">Bấm ngày để ghi chi tiết</span>
              </div>

              <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => {
                  const dayPrefix = `${selectedYear}-${pad2(selectedMonth)}-${pad2(day)}`;
                  const dayTxs = transactions.filter((t) => t.transaction_date === dayPrefix);
                  const dIn = dayTxs
                    .filter((t) => t.kind === 'income')
                    .reduce((s, c) => s + Number(c.amount || 0), 0);
                  const dOut = dayTxs
                    .filter((t) => t.kind === 'expense')
                    .reduce((s, c) => s + Number(c.amount || 0), 0);
                  const isSel = selectedDay === day;

                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => setSelectedDay(day)}
                      className={`p-2 rounded-xl border text-left min-h-[74px] flex flex-col justify-between transition ${
                        isSel
                          ? 'bg-[#E8D9B8] border-[#829A91] ring-1 ring-[#829A91]'
                          : 'bg-[#F5F0E6]/80 border-[#C6A66B]/45 hover:bg-[#E8D9B8]/55'
                      }`}
                    >
                      <span className="text-xs font-bold text-[#78634B]">Ngày {day}</span>
                      <div className="text-[11px] leading-tight space-y-0.5">
                        {dIn > 0 && (
                          <div className="text-[#829A91] font-semibold truncate">
                            +{Math.round(dIn / 1000).toLocaleString('vi-VN')}k
                          </div>
                        )}
                        {dOut > 0 && (
                          <div className="text-[#78634B] font-semibold truncate">
                            -{Math.round(dOut / 1000).toLocaleString('vi-VN')}k
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="ancient-card p-4 sm:p-5 space-y-4">
              <h3 className="font-ancient-serif text-lg font-bold text-[#78634B]">
                Ghi chép Ngày {selectedDay}/{selectedMonth}/{selectedYear}
              </h3>

              <form
                onSubmit={addTransactionForSelectedDay}
                className="grid grid-cols-1 sm:grid-cols-4 gap-3"
              >
                <select
                  value={txForm.kind}
                  onChange={(e) =>
                    setTxForm({ ...txForm, kind: e.target.value as 'income' | 'expense' })
                  }
                  className="px-3 py-2 rounded-xl bg-[#F5F0E6] border border-[#C6A66B]/60 text-sm text-[#78634B]"
                >
                  <option value="expense">Tiền ra (Chi tiêu)</option>
                  <option value="income">Tiền vào (Thu nhập)</option>
                </select>
                <input
                  type="number"
                  placeholder="Số tiền (VNĐ)..."
                  value={txForm.amount}
                  onChange={(e) => setTxForm({ ...txForm, amount: e.target.value })}
                  className="px-3 py-2 rounded-xl bg-[#F5F0E6] border border-[#C6A66B]/60 text-sm text-[#78634B]"
                />
                <input
                  placeholder="Khoản mục / Ghi chú..."
                  value={txForm.title}
                  onChange={(e) => setTxForm({ ...txForm, title: e.target.value })}
                  className="px-3 py-2 rounded-xl bg-[#F5F0E6] border border-[#C6A66B]/60 text-sm text-[#78634B]"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#829A91] text-[#F5F0E6] text-sm font-semibold"
                >
                  + Lưu khoản ngày {selectedDay}
                </button>
              </form>

              <div className="divide-y divide-[#C6A66B]/30">
                {transactions
                  .filter((t) => t.transaction_date === activeDayDateStr)
                  .map((t) => (
                    <div key={t.id} className="py-2.5 flex items-center justify-between text-sm">
                      <span className="text-[#78634B]">{t.title}</span>
                      <div className="flex items-center gap-3">
                        <span
                          className={`font-semibold ${
                            t.kind === 'income' ? 'text-[#829A91]' : 'text-[#78634B]'
                          }`}
                        >
                          {t.kind === 'income' ? '+' : '-'}
                          {formatVnd(t.amount)}
                        </span>
                        <button
                          type="button"
                          onClick={() => setTransactions((prev) => prev.filter((x) => x.id !== t.id))}
                          className="text-[#78634B]/55 hover:text-[#78634B]"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            </div>

            <div className="ancient-card p-4 sm:p-5 space-y-3">
              <h3 className="font-ancient-serif text-lg font-bold text-[#78634B]">
                Chi Phí Cố Định Hàng Tháng
              </h3>
              <form onSubmit={addFixedCost} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <input
                  placeholder="Tên chi phí (VD: Tiền trọ, Mạng...)"
                  value={fixedForm.title}
                  onChange={(e) => setFixedForm({ ...fixedForm, title: e.target.value })}
                  className="px-3 py-2 rounded-xl bg-[#F5F0E6] border border-[#C6A66B]/60 text-sm text-[#78634B]"
                />
                <input
                  type="number"
                  placeholder="Số tiền cố định..."
                  value={fixedForm.amount}
                  onChange={(e) => setFixedForm({ ...fixedForm, amount: e.target.value })}
                  className="px-3 py-2 rounded-xl bg-[#F5F0E6] border border-[#C6A66B]/60 text-sm text-[#78634B]"
                />
                <input
                  type="number"
                  min={1}
                  max={31}
                  placeholder="Ngày trong tháng (1-31)"
                  value={fixedForm.day_of_month}
                  onChange={(e) => setFixedForm({ ...fixedForm, day_of_month: e.target.value })}
                  className="px-3 py-2 rounded-xl bg-[#F5F0E6] border border-[#C6A66B]/60 text-sm text-[#78634B]"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#E8D9B8] text-[#78634B] border border-[#C6A66B]/60 text-sm font-semibold"
                >
                  + Thêm chi phí cố định
                </button>
              </form>

              <div className="divide-y divide-[#C6A66B]/30">
                {fixedCosts.map((fc) => (
                  <div key={fc.id} className="py-2 flex items-center justify-between text-sm">
                    <label className="flex items-center gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={fc.is_active}
                        onChange={() =>
                          setFixedCosts((prev) =>
                            prev.map((x) => (x.id === fc.id ? { ...x, is_active: !x.is_active } : x))
                          )
                        }
                        className="accent-[#829A91]"
                      />
                      <span className={fc.is_active ? 'text-[#78634B]' : 'line-through opacity-60'}>
                        {fc.title} (Ngày {fc.day_of_month})
                      </span>
                    </label>
                    <div className="flex items-center gap-3">
                      <span className="font-semibold text-[#78634B]">{formatVnd(fc.amount)}</span>
                      <button
                        type="button"
                        onClick={() => setFixedCosts((prev) => prev.filter((x) => x.id !== fc.id))}
                        className="text-[#78634B]/55 hover:text-[#78634B]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 7. CALENDAR & TASKS */}
        {activeNav === 'calendar' && (
          <div className="space-y-6">
            <div>
              <h2 className="font-ancient-serif text-2xl sm:text-3xl font-bold text-[#78634B]">
                Lịch & Công Việc
              </h2>
              <p className="text-xs text-[#78634B]/75 mt-0.5">
                Theo dõi đầu việc và mốc thời gian cần hoàn thành
              </p>
            </div>

            <section className="ancient-card p-4 sm:p-5 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div><h3 className="font-ancient-serif text-xl font-bold text-[#78634B]">Lịch tháng</h3><p className="text-xs text-[#78634B]/70">Chọn một ngày để xem các công việc đã lên lịch</p></div>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => moveCalendarMonth(-1)} className="p-2 rounded-lg border border-[#C6A66B]/50 hover:bg-[#E8D9B8]" aria-label="Tháng trước">‹</button>
                  <span className="min-w-28 text-center text-sm font-bold text-[#78634B]">{`Tháng ${calendarMonth + 1}/${calendarYear}`}</span>
                  <button type="button" onClick={() => moveCalendarMonth(1)} className="p-2 rounded-lg border border-[#C6A66B]/50 hover:bg-[#E8D9B8]" aria-label="Tháng sau">›</button>
                </div>
              </div>
              <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-bold text-[#829A91]">{['CN','T2','T3','T4','T5','T6','T7'].map((d) => <div key={d} className="py-2">{d}</div>)}</div>
              <div className="grid grid-cols-7 gap-1.5">
                {calendarCells.map((day, index) => {
                  if (!day) return <div key={`blank-${index}`} className="min-h-16 sm:min-h-24" />;
                  const dateKey = calendarDateKey(day);
                  const dayTasks = tasks.filter((task) => task.due_date === dateKey);
                  const selected = calendarSelectedDate === dateKey;
                  return <button key={dateKey} type="button" onClick={() => setCalendarSelectedDate(dateKey)}
                    className={`min-h-16 sm:min-h-24 p-1.5 sm:p-2 rounded-xl border text-left flex flex-col gap-1 transition ${selected ? 'bg-[#829A91]/20 border-[#829A91] ring-1 ring-[#829A91]' : 'bg-[#F5F0E6]/75 border-[#C6A66B]/35 hover:bg-[#E8D9B8]/55'}`}>
                    <span className={`text-xs font-bold ${dateKey === todayStr ? 'text-[#829A91] underline' : 'text-[#78634B]'}`}>{day}</span>
                    <span className="hidden sm:block space-y-1 w-full">
                      {dayTasks.slice(0,2).map((task) => <span key={task.id} className={`block truncate rounded px-1 py-0.5 text-[10px] ${task.status === 'done' ? 'bg-[#829A91]/15 line-through' : 'bg-[#E8D9B8]'} text-[#78634B]`}>{task.title}</span>)}
                      {dayTasks.length > 2 && <span className="block text-[10px] text-[#829A91]">+{dayTasks.length-2} việc</span>}
                    </span>
                    {dayTasks.length > 0 && <span className="sm:hidden w-1.5 h-1.5 rounded-full bg-[#829A91]" />}
                  </button>;
                })}
              </div>
              <p className="text-[11px] text-[#78634B]/70">Ngày hôm nay được gạch chân · Chấm xanh: có công việc</p>
            </section>

            <form
              onSubmit={addTask}
              className="ancient-card p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-4 gap-3"
            >
              <input
                placeholder="Tên công việc..."
                value={taskForm.title}
                onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                className="px-3 py-2 rounded-xl bg-[#F5F0E6] border border-[#C6A66B]/60 text-sm text-[#78634B]"
              />
              <input
                type="date"
                value={taskForm.due_date}
                onChange={(e) => setTaskForm({ ...taskForm, due_date: e.target.value })}
                className="px-3 py-2 rounded-xl bg-[#F5F0E6] border border-[#C6A66B]/60 text-sm text-[#78634B]"
              />
              <select
                value={taskForm.priority}
                onChange={(e) =>
                  setTaskForm({
                    ...taskForm,
                    priority: e.target.value as 'low' | 'medium' | 'high',
                  })
                }
                className="px-3 py-2 rounded-xl bg-[#F5F0E6] border border-[#C6A66B]/60 text-sm text-[#78634B]"
              >
                <option value="low">Ưu tiên thấp</option>
                <option value="medium">Ưu tiên vừa</option>
                <option value="high">Ưu tiên cao</option>
              </select>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#829A91] text-[#F5F0E6] text-sm font-semibold"
              >
                + Thêm công việc
              </button>
            </form>

            <div className="ancient-card divide-y divide-[#C6A66B]/30">
              <div className="p-4 flex items-center justify-between gap-3">
                <h3 className="font-ancient-serif text-lg font-bold text-[#78634B]">Công việc ngày {calendarSelectedDate.split('-').reverse().join('/')}</h3>
                <button type="button" onClick={() => setCalendarSelectedDate(todayStr)} className="text-xs text-[#829A91] font-semibold">Về hôm nay</button>
              </div>
              {selectedDateTasks.length === 0 && <p className="px-4 pb-4 text-sm text-[#78634B]/65">Chưa có công việc trong ngày này.</p>}
              {selectedDateTasks.map((tk) => (
                <div key={tk.id} className="p-4 flex items-center justify-between gap-3">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={tk.status === 'done'}
                      onChange={() =>
                        setTasks((prev) =>
                          prev.map((item) =>
                            item.id === tk.id
                              ? { ...item, status: item.status === 'done' ? 'todo' : 'done' }
                              : item
                          )
                        )
                      }
                      className="accent-[#829A91]"
                    />
                    <div>
                      <span
                        className={`text-sm font-semibold ${
                          tk.status === 'done' ? 'line-through opacity-60' : 'text-[#78634B]'
                        }`}
                      >
                        {tk.title}
                      </span>
                      <span className="ml-2.5 text-xs text-[#829A91]">{tk.due_date}</span>
                    </div>
                  </label>
                  <button
                    type="button"
                    onClick={() => setTasks((prev) => prev.filter((x) => x.id !== tk.id))}
                    className="text-[#78634B]/55 hover:text-[#78634B]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 8. SETTINGS */}
        {activeNav === 'settings' && (
          <div className="space-y-6">
            <div>
              <h2 className="font-ancient-serif text-2xl sm:text-3xl font-bold text-[#78634B]">
                Cài Đặt & Tài Khoản Supabase
              </h2>
              <p className="text-xs text-[#78634B]/75 mt-0.5">
                Đăng nhập tài khoản cá nhân để đồng bộ dữ liệu theo chính sách RLS của Supabase
              </p>
            </div>

            <div className="ancient-card p-5 space-y-4 max-w-xl">
              <div className="text-xs text-[#78634B]/80">
                Trạng thái biến môi trường Supabase:{' '}
                <strong className="text-[#829A91]">
                  {supabase ? 'Đã cấu hình URL & Key' : 'Chưa phát hiện biến môi trường'}
                </strong>
              </div>

              {userEmail ? (
                <div className="flex items-center justify-between p-3 rounded-xl bg-[#E8D9B8]/65 border border-[#C6A66B]/50">
                  <span className="text-sm font-semibold text-[#78634B]">{userEmail}</span>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="px-3 py-1.5 rounded-lg bg-[#78634B] text-[#F5F0E6] text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <LogOut className="w-3.5 h-3.5" /> Đăng xuất
                  </button>
                </div>
              ) : (
                <form onSubmit={handleLogin} className="space-y-3">
                  <input
                    type="email"
                    placeholder="Email tài khoản Supabase..."
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#F5F0E6] border border-[#C6A66B]/60 text-sm text-[#78634B]"
                  />
                  <input
                    type="password"
                    placeholder="Mật khẩu..."
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#F5F0E6] border border-[#C6A66B]/60 text-sm text-[#78634B]"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-[#829A91] text-[#F5F0E6] text-sm font-semibold inline-flex items-center gap-1.5"
                  >
                    <LogIn className="w-4 h-4" /> Đăng nhập Supabase
                  </button>
                </form>
              )}

              {authMsg && <p className="text-xs font-medium text-[#829A91]">{authMsg}</p>}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}