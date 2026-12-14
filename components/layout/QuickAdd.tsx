'use client';

import React, { useEffect, useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Field, Segmented, Spinner } from '@/components/ui';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/components/providers/AuthProvider';
import { useUi } from '@/components/providers/UiProvider';
import { friendlyError, partsToIso, todayStr } from '@/lib/utils';
import type { FinanceCategory, HealthLog, TxKind } from '@/lib/types';
import { notifyTasksChanged } from '@/hooks/useTaskAlerts';

type Tab = 'idea' | 'tx' | 'task' | 'pushup';

export function QuickAdd({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user } = useAuth();
  const { toast } = useUi();
  const [tab, setTab] = useState<Tab>('idea');
  const [busy, setBusy] = useState(false);
  const [text, setText] = useState('');
  const [amount, setAmount] = useState('');
  const [kind, setKind] = useState<TxKind>('expense');
  const [catId, setCatId] = useState('');
  const [cats, setCats] = useState<FinanceCategory[]>([]);
  const [date, setDate] = useState(todayStr());
  const [count, setCount] = useState('20');

  useEffect(() => {
    if (!open) return;
    setText(''); setAmount(''); setDate(todayStr());
  }, [open]);

  useEffect(() => {
    if (!open || tab !== 'tx' || !supabase || !user) return;
    supabase.from('finance_categories').select('*').order('name').then(({ data }) => setCats((data || []) as FinanceCategory[]));
  }, [open, tab, user]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !user) return;
    setBusy(true);
    try {
      let err: unknown = null;
      if (tab === 'idea') {
        if (!text.trim()) throw new Error('Hãy nhập tiêu đề ý tưởng.');
        ({ error: err } = await supabase.from('ideas').insert({ user_id: user.id, title: text.trim() }));
      } else if (tab === 'task') {
        if (!text.trim()) throw new Error('Hãy nhập tên công việc.');
        ({ error: err } = await supabase.from('tasks').insert({ user_id: user.id, title: text.trim(), due_at: partsToIso(date, '') }));
        notifyTasksChanged();
      } else if (tab === 'tx') {
        const amt = Number(amount);
        if (!amt || amt <= 0) throw new Error('Số tiền phải lớn hơn 0.');
        ({ error: err } = await supabase.from('finance_transactions').insert({
          user_id: user.id, kind, amount: Math.round(amt), title: text.trim() || (kind === 'income' ? 'Thu nhập' : 'Chi tiêu'),
          transaction_date: date, category_id: catId || null,
        }));
      } else {
        const n = Number(count);
        if (!n || n <= 0) throw new Error('Số lần phải lớn hơn 0.');
        const today = todayStr();
        const { data: existing, error: e1 } = await supabase.from('health_logs').select('*').eq('log_date', today).order('created_at').limit(1);
        if (e1) throw e1;
        const row = (existing || [])[0] as HealthLog | undefined;
        ({ error: err } = row
          ? await supabase.from('health_logs').update({ pushups: (row.pushups || 0) + n }).eq('id', row.id)
          : await supabase.from('health_logs').insert({ user_id: user.id, log_date: today, pushups: n }));
      }
      if (err) throw err;
      toast('Đã lưu. Mở module tương ứng để xem.');
      window.dispatchEvent(new Event('ph:data-changed'));
      onClose();
    } catch (er) {
      toast(friendlyError(er), 'error');
    } finally {
      setBusy(false);
    }
  };

  const filteredCats = cats.filter((c) => c.kind === kind);

  return (
    <Modal open={open} onClose={onClose} title="Ghi nhanh" size="sm">
      <form onSubmit={submit} className="space-y-4">
        <Segmented<Tab>
          value={tab}
          onChange={setTab}
          options={[
            { value: 'idea', label: 'Ý tưởng' },
            { value: 'tx', label: 'Thu chi' },
            { value: 'task', label: 'Việc' },
            { value: 'pushup', label: 'Hít đất' },
          ]}
        />

        {tab === 'idea' && (
          <Field label="Ý tưởng của bạn">
            <input className="field" autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder="Ví dụ: Làm album ảnh cuối năm…" />
          </Field>
        )}

        {tab === 'task' && (
          <>
            <Field label="Công việc"><input className="field" autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder="Việc cần làm…" /></Field>
            <Field label="Hạn"><input type="date" className="field" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
          </>
        )}

        {tab === 'tx' && (
          <>
            <Segmented<TxKind> value={kind} onChange={(k) => { setKind(k); setCatId(''); }} options={[{ value: 'expense', label: 'Chi tiêu' }, { value: 'income', label: 'Thu nhập' }]} />
            <div className="grid grid-cols-2 gap-3">
              <Field label="Số tiền (đ)"><input type="number" inputMode="numeric" min={1} className="field" autoFocus value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
              <Field label="Ngày"><input type="date" className="field" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
            </div>
            <Field label="Nội dung"><input className="field" value={text} onChange={(e) => setText(e.target.value)} placeholder="Ăn trưa, tiền xăng…" /></Field>
            <Field label="Danh mục" hint={filteredCats.length ? undefined : 'Chưa có danh mục — tạo ở module Tài chính.'}>
              <select className="field" value={catId} onChange={(e) => setCatId(e.target.value)}>
                <option value="">Chưa phân loại</option>
                {filteredCats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </Field>
          </>
        )}

        {tab === 'pushup' && (
          <Field label="Số cái hít đất vừa tập (cộng vào hôm nay)">
            <input type="number" min={1} className="field" autoFocus value={count} onChange={(e) => setCount(e.target.value)} />
          </Field>
        )}

        <div className="flex justify-end gap-2">
          <button type="button" className="btn-soft" onClick={onClose}>Hủy</button>
          <button type="submit" className="btn-primary" disabled={busy}>{busy && <Spinner />} Lưu</button>
        </div>
      </form>
    </Modal>
  );
}
