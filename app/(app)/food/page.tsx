'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Dices, ExternalLink, Heart, MapPin, Pencil, Plus, Trash2, Utensils } from 'lucide-react';
import { useTable } from '@/hooks/useTable';
import { useAction } from '@/hooks/useAction';
import { useInitialQuery } from '@/hooks/useInitialQuery';
import { useUi } from '@/components/providers/UiProvider';
import { Modal } from '@/components/ui/Modal';
import { Badge, Card, Chip, EmptyState, ErrorBanner, Field, LoadingBlock, PageHeader, SearchBox, Spinner, Stars } from '@/components/ui';
import { formatVnd, numOrNull, safeUrl } from '@/lib/utils';
import { FOOD_STATUS_LABELS, MEAL_LABELS, type FoodPlace, type FoodStatus, type MealPeriod } from '@/lib/types';

const EMPTY = {
  name: '', address: '', maps_url: '', meal_period: 'any' as MealPeriod, cuisine: '', price_min: '', price_max: '',
  rating: 0, status: 'want_to_try' as FoodStatus, notes: '',
};
type FormState = typeof EMPTY;

function mealNow(): MealPeriod {
  const h = new Date().getHours();
  if (h >= 5 && h < 10) return 'morning';
  if (h >= 10 && h < 15) return 'lunch';
  if (h >= 15 && h < 22) return 'evening';
  return 'late_night';
}

export default function FoodPage() {
  const { rows, loading, error, reload, add, update, remove } = useTable<FoodPlace>('food_places', { order: { column: 'created_at' } });
  const { confirm, toast } = useUi();
  const { busy, run } = useAction();
  const initialQ = useInitialQuery();

  const [q, setQ] = useState('');
  const [meal, setMeal] = useState<'all' | MealPeriod>('all');
  const [status, setStatus] = useState<'all' | FoodStatus>('all');
  const [cuisine, setCuisine] = useState('all');
  const [sort, setSort] = useState<'new' | 'rating' | 'name' | 'price'>('new');
  const [editing, setEditing] = useState<FoodPlace | 'new' | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [mapFor, setMapFor] = useState<FoodPlace | null>(null);
  const [pick, setPick] = useState<FoodPlace | null>(null);
  const [pickOpen, setPickOpen] = useState(false);

  useEffect(() => { if (initialQ) setQ(initialQ); }, [initialQ]);

  const cuisines = useMemo(() => Array.from(new Set(rows.map((r) => r.cuisine?.trim()).filter(Boolean) as string[])).sort(), [rows]);

  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    const out = rows.filter((r) =>
      (meal === 'all' || r.meal_period === meal || r.meal_period === 'any') &&
      (status === 'all' || r.status === status) &&
      (cuisine === 'all' || r.cuisine === cuisine) &&
      (!t || [r.name, r.address, r.cuisine, r.notes].some((x) => x?.toLowerCase().includes(t)))
    );
    const cmp: Record<typeof sort, (a: FoodPlace, b: FoodPlace) => number> = {
      new: (a, b) => b.created_at.localeCompare(a.created_at),
      rating: (a, b) => (b.rating || 0) - (a.rating || 0),
      name: (a, b) => a.name.localeCompare(b.name, 'vi'),
      price: (a, b) => (a.price_min ?? a.price_max ?? 0) - (b.price_min ?? b.price_max ?? 0),
    };
    return [...out].sort(cmp[sort]);
  }, [rows, q, meal, status, cuisine, sort]);

  const openNew = () => { setForm(EMPTY); setEditing('new'); };
  const openEdit = (f: FoodPlace) => {
    setForm({
      name: f.name, address: f.address || '', maps_url: f.maps_url || '', meal_period: f.meal_period, cuisine: f.cuisine || '',
      price_min: f.price_min?.toString() ?? '', price_max: f.price_max?.toString() ?? '', rating: f.rating || 0, status: f.status, notes: f.notes || '',
    });
    setEditing(f);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const mapsUrl = form.maps_url.trim();
    if (mapsUrl && !safeUrl(mapsUrl)) return toast('Đường dẫn Google Maps không hợp lệ.', 'error');
    const pMin = numOrNull(form.price_min), pMax = numOrNull(form.price_max);
    if (pMin !== null && pMax !== null && pMin > pMax) return toast('Giá thấp nhất không được lớn hơn giá cao nhất.', 'error');
    const payload = {
      name: form.name.trim(), address: form.address.trim() || null, maps_url: mapsUrl ? safeUrl(mapsUrl) : null,
      meal_period: form.meal_period, cuisine: form.cuisine.trim() || null, price_min: pMin, price_max: pMax,
      rating: form.rating || null, status: form.status, notes: form.notes.trim() || null,
    };
    const ok = await run(async () => {
      if (editing === 'new') await add(payload as Partial<FoodPlace>);
      else if (editing) await update(editing.id, { ...payload, updated_at: new Date().toISOString() } as Partial<FoodPlace>);
      return true;
    }, editing === 'new' ? 'Đã lưu địa điểm.' : 'Đã cập nhật.');
    if (ok) setEditing(null);
  };

  const del = async (f: FoodPlace) => {
    if (await confirm({ title: 'Xóa địa điểm?', message: `“${f.name}” sẽ bị xóa vĩnh viễn.`, danger: true, confirmText: 'Xóa' })) {
      run(() => remove(f.id), 'Đã xóa.');
    }
  };

  const toggleFav = (f: FoodPlace) => run(() => update(f.id, { status: f.status === 'favorite' ? 'tried' : 'favorite' }));

  const roll = () => {
    const nowPool = rows.filter((r) => r.meal_period === mealNow() || r.meal_period === 'any');
    const pool = meal === 'all' ? nowPool : list;
    const src = pool.length ? pool : list.length ? list : rows;
    if (!src.length) return;
    setPick(src[Math.floor(Math.random() * src.length)]);
    setPickOpen(true);
  };

  const price = (f: FoodPlace) =>
    f.price_min && f.price_max ? `${formatVnd(f.price_min)} – ${formatVnd(f.price_max)}` : f.price_min ? `Từ ${formatVnd(f.price_min)}` : f.price_max ? `Đến ${formatVnd(f.price_max)}` : '';

  return (
    <div className="space-y-5">
      <PageHeader
        title="Quán ăn"
        subtitle="Lưu địa điểm muốn khám phá và những quán đã trải nghiệm"
        actions={
          <>
            <button className="btn-soft" onClick={roll} disabled={!rows.length}><Dices className="h-4 w-4" /> Hôm nay ăn gì?</button>
            <button className="btn-primary" onClick={openNew}><Plus className="h-4 w-4" /> Thêm quán</button>
          </>
        }
      />

      {error && <ErrorBanner message={error} onRetry={reload} />}

      <Card className="space-y-3 p-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <SearchBox value={q} onChange={setQ} placeholder="Tìm tên quán, địa chỉ, món…" />
          <select className="field sm:w-44" value={status} onChange={(e) => setStatus(e.target.value as 'all' | FoodStatus)} aria-label="Lọc theo trạng thái">
            <option value="all">Mọi trạng thái</option>
            {Object.entries(FOOD_STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <select className="field sm:w-44" value={cuisine} onChange={(e) => setCuisine(e.target.value)} aria-label="Lọc theo ẩm thực">
            <option value="all">Mọi phong cách</option>
            {cuisines.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <select className="field sm:w-40" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} aria-label="Sắp xếp">
            <option value="new">Mới nhất</option>
            <option value="rating">Đánh giá cao</option>
            <option value="price">Giá tăng dần</option>
            <option value="name">Tên A–Z</option>
          </select>
        </div>
        <div className="flex flex-wrap gap-2">
          <Chip active={meal === 'all'} onClick={() => setMeal('all')}>Tất cả</Chip>
          {(Object.keys(MEAL_LABELS) as MealPeriod[]).filter((k) => k !== 'any').map((k) => (
            <Chip key={k} active={meal === k} onClick={() => setMeal(k)}>{MEAL_LABELS[k]}</Chip>
          ))}
        </div>
      </Card>

      {loading ? <LoadingBlock /> : list.length === 0 ? (
        <EmptyState
          icon={<Utensils className="h-8 w-8" />}
          title={rows.length ? 'Không có quán phù hợp bộ lọc' : 'Chưa có địa điểm nào'}
          hint={rows.length ? 'Thử bỏ bớt bộ lọc hoặc đổi từ khóa.' : 'Lưu quán đầu tiên bạn muốn thử hoặc đã ăn và thấy ngon.'}
          action={!rows.length ? <button className="btn-primary" onClick={openNew}><Plus className="h-4 w-4" /> Thêm quán</button> : undefined}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {list.map((f) => {
            const url = safeUrl(f.maps_url);
            return (
              <Card key={f.id} hover className="flex flex-col justify-between gap-3 p-4">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      <Badge tone="jade">{MEAL_LABELS[f.meal_period]}</Badge>
                      <Badge tone={f.status === 'favorite' ? 'red' : f.status === 'tried' ? 'gold' : 'wood'}>{FOOD_STATUS_LABELS[f.status]}</Badge>
                    </div>
                    <div className="flex shrink-0">
                      <button className="icon-btn" onClick={() => toggleFav(f)} aria-label="Yêu thích" title="Yêu thích">
                        <Heart className={`h-4 w-4 ${f.status === 'favorite' ? 'fill-cinnabar text-cinnabar' : ''}`} />
                      </button>
                      <button className="icon-btn" onClick={() => openEdit(f)} aria-label="Sửa"><Pencil className="h-4 w-4" /></button>
                      <button className="icon-btn" onClick={() => del(f)} aria-label="Xóa"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </div>
                  <h3 className="heading-serif mt-2 text-xl leading-snug">{f.name}</h3>
                  {f.cuisine && <p className="text-xs font-semibold text-mountain-dark">{f.cuisine}</p>}
                  {f.rating ? <div className="mt-1"><Stars value={f.rating} size={14} /></div> : null}
                  {f.address && <p className="mt-2 flex gap-1.5 text-xs text-wood/80"><MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-mountain" />{f.address}</p>}
                  {price(f) && <p className="mt-1 text-xs text-wood/75">Giá: {price(f)}</p>}
                  {f.notes && <p className="mt-2 whitespace-pre-line rounded-lg bg-parchment/50 p-2 text-xs text-wood/80">{f.notes}</p>}
                </div>
                <div className="flex flex-wrap gap-3 text-xs font-semibold text-mountain-dark">
                  {(f.address || url) && <button className="hover:underline" onClick={() => setMapFor(f)}>Xem bản đồ</button>}
                  {url && <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:underline">Mở Google Maps <ExternalLink className="h-3 w-3" /></a>}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing === 'new' ? 'Thêm địa điểm' : 'Sửa địa điểm'} size="lg">
        <form onSubmit={save} className="grid gap-3 sm:grid-cols-2">
          <Field label="Tên quán *" className="sm:col-span-2"><input className="field" autoFocus required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label="Địa chỉ" className="sm:col-span-2"><input className="field" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></Field>
          <Field label="Đường dẫn Google Maps" className="sm:col-span-2"><input className="field" inputMode="url" placeholder="https://maps.app.goo.gl/…" value={form.maps_url} onChange={(e) => setForm({ ...form, maps_url: e.target.value })} /></Field>
          <Field label="Buổi">
            <select className="field" value={form.meal_period} onChange={(e) => setForm({ ...form, meal_period: e.target.value as MealPeriod })}>
              {Object.entries(MEAL_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </Field>
          <Field label="Phong cách / món">
            <input className="field" list="cuisine-list" placeholder="Bún, cà phê, lẩu…" value={form.cuisine} onChange={(e) => setForm({ ...form, cuisine: e.target.value })} />
            <datalist id="cuisine-list">{cuisines.map((c) => <option key={c} value={c} />)}</datalist>
          </Field>
          <Field label="Giá thấp nhất (đ)"><input type="number" min={0} inputMode="numeric" className="field" value={form.price_min} onChange={(e) => setForm({ ...form, price_min: e.target.value })} /></Field>
          <Field label="Giá cao nhất (đ)"><input type="number" min={0} inputMode="numeric" className="field" value={form.price_max} onChange={(e) => setForm({ ...form, price_max: e.target.value })} /></Field>
          <Field label="Trạng thái">
            <select className="field" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as FoodStatus })}>
              {Object.entries(FOOD_STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </Field>
          <Field label="Đánh giá"><div className="py-1.5"><Stars value={form.rating} onChange={(v) => setForm({ ...form, rating: v })} size={22} /></div></Field>
          <Field label="Ghi chú trải nghiệm" className="sm:col-span-2"><textarea rows={3} className="field" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Món nên gọi, không gian, lần ghé…" /></Field>
          <div className="flex justify-end gap-2 sm:col-span-2">
            <button type="button" className="btn-soft" onClick={() => setEditing(null)}>Hủy</button>
            <button type="submit" className="btn-primary" disabled={busy}>{busy && <Spinner />} Lưu</button>
          </div>
        </form>
      </Modal>

      <Modal open={!!mapFor} onClose={() => setMapFor(null)} title={mapFor?.name || 'Bản đồ'} size="lg">
        {mapFor && (
          <div className="space-y-3">
            <iframe
              title={`Bản đồ ${mapFor.name}`}
              className="h-[380px] w-full rounded-xl border border-gold/50"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              src={`https://www.google.com/maps?q=${encodeURIComponent([mapFor.name, mapFor.address].filter(Boolean).join(' '))}&output=embed`}
            />
            <p className="text-xs text-wood/65">Bản đồ được tìm theo tên và địa chỉ. Nếu vị trí chưa đúng, hãy dùng liên kết Google Maps của quán.</p>
          </div>
        )}
      </Modal>

      <Modal open={pickOpen} onClose={() => setPickOpen(false)} title="Hôm nay ăn gì?" size="sm">
        {pick && (
          <div className="space-y-3 text-center">
            <p className="text-xs text-wood/65">Gợi ý ngẫu nhiên theo khung giờ</p>
            <h3 className="heading-serif text-3xl">{pick.name}</h3>
            {pick.cuisine && <p className="text-sm font-semibold text-mountain-dark">{pick.cuisine}</p>}
            {pick.address && <p className="text-sm text-wood/80">{pick.address}</p>}
            <div className="flex justify-center gap-2 pt-2">
              <button className="btn-soft" onClick={roll}><Dices className="h-4 w-4" /> Chọn lại</button>
              {safeUrl(pick.maps_url) && <a className="btn-primary" href={safeUrl(pick.maps_url)!} target="_blank" rel="noopener noreferrer">Chỉ đường</a>}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
