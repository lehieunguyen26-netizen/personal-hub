import { BookOpen, CalendarCheck, HeartPulse, LayoutDashboard, Lightbulb, Settings, Utensils, Wallet, type LucideIcon } from 'lucide-react';

export interface NavItem { href: string; label: string; sub: string; icon: LucideIcon }

export const NAV_ITEMS: NavItem[] = [
  { href: '/', label: 'Tổng quan', sub: 'Bức tranh cuộc sống', icon: LayoutDashboard },
  { href: '/food', label: 'Quán ăn', sub: 'Food Map', icon: Utensils },
  { href: '/ideas', label: 'Kho ý tưởng', sub: 'Idea Vault', icon: Lightbulb },
  { href: '/health', label: 'Sức khỏe', sub: 'Rèn luyện & chỉ số', icon: HeartPulse },
  { href: '/knowledge', label: 'Kho kiến thức', sub: 'Chủ đề · Ghi chú', icon: BookOpen },
  { href: '/finance', label: 'Tài chính', sub: 'Thu chi · Báo cáo', icon: Wallet },
  { href: '/calendar', label: 'Lịch & Công việc', sub: 'Kế hoạch', icon: CalendarCheck },
  { href: '/settings', label: 'Cài đặt', sub: 'Tài khoản · Dữ liệu', icon: Settings },
];
