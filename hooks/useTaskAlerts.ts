'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/components/providers/AuthProvider';
import type { Task } from '@/lib/types';
import { toDateStr } from '@/lib/utils';

/**
 * Đếm việc quá hạn / hôm nay và (nếu đã bật) gửi thông báo trình duyệt khi sắp đến hạn.
 * Lưu ý: thông báo chỉ hoạt động khi trang PERSONAL HUB đang mở trong trình duyệt.
 */
export function useTaskAlerts() {
  const { user, settings } = useAuth();
  const [counts, setCounts] = useState({ overdue: 0, today: 0 });
  const remindersOn = settings.notifications?.taskReminders === true;

  useEffect(() => {
    if (!supabase || !user) return;
    let stop = false;

    const check = async () => {
      const now = new Date();
      const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const { data } = await supabase!
        .from('tasks')
        .select('id,title,due_at,status')
        .in('status', ['todo', 'in_progress'])
        .not('due_at', 'is', null)
        .lt('due_at', endOfToday.toISOString())
        .limit(200);
      if (stop || !data) return;
      const list = data as Pick<Task, 'id' | 'title' | 'due_at' | 'status'>[];
      const overdue = list.filter((t) => new Date(t.due_at!) < startOfToday).length;
      setCounts({ overdue, today: list.length - overdue });

      if (remindersOn && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        let seen: string[] = [];
        try { seen = JSON.parse(sessionStorage.getItem('ph:notified') || '[]'); } catch { /* bỏ qua */ }
        const fresh: string[] = [];
        for (const t of list) {
          const due = new Date(t.due_at!);
          const allDay = due.getHours() === 0 && due.getMinutes() === 0;
          const minsLeft = (due.getTime() - now.getTime()) / 60000;
          const key = `${t.id}:${toDateStr(due)}`;
          if (seen.includes(key)) continue;
          const dueSoon = !allDay && minsLeft <= 30;
          const allDayToday = allDay && toDateStr(due) === toDateStr(now) && now.getHours() >= 8;
          if (dueSoon || allDayToday) {
            new Notification('PERSONAL HUB · Nhắc việc', { body: t.title, tag: key });
            fresh.push(key);
          }
        }
        if (fresh.length) {
          try { sessionStorage.setItem('ph:notified', JSON.stringify([...seen, ...fresh])); } catch { /* bỏ qua */ }
        }
      }
    };

    check();
    const timer = setInterval(check, 60_000);
    const onChange = () => check();
    window.addEventListener('ph:tasks-changed', onChange);
    return () => {
      stop = true;
      clearInterval(timer);
      window.removeEventListener('ph:tasks-changed', onChange);
    };
  }, [user, remindersOn]);

  return counts;
}

export const notifyTasksChanged = () => {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event('ph:tasks-changed'));
};
