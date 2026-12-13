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