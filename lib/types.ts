export type Priority = 'low' | 'medium' | 'high';
export type MealPeriod = 'morning' | 'lunch' | 'evening' | 'late_night' | 'any';
export type FoodStatus = 'want_to_try' | 'tried' | 'favorite';
export type IdeaStatus = 'new' | 'in_progress' | 'completed' | 'archived';
export type TaskStatus = 'todo' | 'in_progress' | 'done' | 'cancelled';
export type TxKind = 'income' | 'expense';

export interface Goals {
  pushups?: number;
  steps?: number;
  sleep_hours?: number;
  workout_minutes?: number;
  weight_kg?: number;
}

export interface ProfileSettings {
  goals?: Goals;
  appearance?: { motion?: boolean; scenery?: boolean; fontSize?: 'sm' | 'md' | 'lg' };
  notifications?: { taskReminders?: boolean };
}

export interface Profile {
  id: string;
  display_name: string | null;
  avatar_url: string | null;
  settings: ProfileSettings | null;
  created_at: string;
}

export interface FoodPlace {
  id: string;
  name: string;
  address: string | null;
  meal_period: MealPeriod;
  cuisine: string | null;
  price_min: number | null;
  price_max: number | null;
  rating: number | null;
  status: FoodStatus;
  maps_url: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface Idea {
  id: string;
  title: string;
  content: string | null;
  category: string | null;
  status: IdeaStatus;
  priority: Priority;
  created_at: string;
  updated_at: string;
}

export interface NoteTopic {
  id: string;
  title: string;
  description: string | null;
  color: string | null;
  sort_order: number;
  created_at: string;
}

export interface Note {
  id: string;
  topic_id: string;
  title: string;
  content: string | null;
  tags: string[];
  is_pinned: boolean;
  created_at: string;
  updated_at: string;
}

export interface HealthLog {
  id: string;
  log_date: string;
  pushups: number;
  steps: number | null;
  sleep_hours: number | null;
  weight_kg: number | null;
  workout_minutes: number | null;
  notes: string | null;
  created_at: string;
}

export interface FinanceCategory {
  id: string;
  name: string;
  kind: TxKind;
  icon: string | null;
  color: string | null;
  created_at: string;
}

export interface FinanceTx {
  id: string;
  category_id: string | null;
  transaction_date: string;
  kind: TxKind;
  amount: number;
  title: string;
  notes: string | null;
  created_at: string;
}

export interface FixedCost {
  id: string;
  title: string;
  amount: number;
  category_id: string | null;
  day_of_month: number;
  is_active: boolean;
  created_at: string;
}

export interface Task {
  id: string;
  title: string;
  description: string | null;
  due_at: string | null;
  status: TaskStatus;
  priority: Priority;
  created_at: string;
}

export const MEAL_LABELS: Record<MealPeriod, string> = {
  morning: 'Buổi sáng',
  lunch: 'Buổi trưa',
  evening: 'Buổi tối',
  late_night: 'Khuya',
  any: 'Mọi lúc',
};

export const FOOD_STATUS_LABELS: Record<FoodStatus, string> = {
  want_to_try: 'Muốn thử',
  tried: 'Đã ăn',
  favorite: 'Yêu thích',
};

export const IDEA_STATUS_LABELS: Record<IdeaStatus, string> = {
  new: 'Mới',
  in_progress: 'Đang thực hiện',
  completed: 'Hoàn thành',
  archived: 'Lưu trữ',
};

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  todo: 'Cần làm',
  in_progress: 'Đang làm',
  done: 'Hoàn thành',
  cancelled: 'Đã hủy',
};

export const PRIORITY_LABELS: Record<Priority, string> = {
  low: 'Thấp',
  medium: 'Vừa',
  high: 'Cao',
};

export const DEFAULT_GOALS: Required<Goals> = {
  pushups: 50,
  steps: 8000,
  sleep_hours: 7.5,
  workout_minutes: 30,
  weight_kg: 0,
};
