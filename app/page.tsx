'use client';

import { useMemo, useState } from 'react';
import {
  Activity, ArrowDownRight, ArrowUpRight, BookOpen, CalendarDays, Check, ChevronDown,
  ChevronLeft, ChevronRight, CircleHelp, Command, CreditCard, FolderOpen, Heart,
  Home, Lightbulb, MapPin, Menu, MoreHorizontal, Plus, Search, Settings2, Sparkles,
  Utensils, Wallet, X, Zap, Bell, Clock3, Target, Dumbbell, NotebookPen
} from 'lucide-react';

type Module = { name: string; label: string; icon: any; description: string };
const modules: Module[] = [
  { name: 'Overview', label: 'Tổng quan', icon: Home, description: 'Bức tranh tổng thể về cuộc sống của bạn.' },
  { name: 'Food Map', label: 'Quán ăn', icon: Utensils, description: 'Lưu những địa điểm ăn uống đáng thử.' },
  { name: 'Idea Vault', label: 'Ý tưởng', icon: Lightbulb, description: 'Thu thập và phát triển những ý tưởng mới.' },
  { name: 'Health', label: 'Sức khỏe', icon: Activity, description: 'Theo dõi vận động và các chỉ số cá nhân.' },
  { name: 'Knowledge Base', label: 'Kho ghi chú', icon: BookOpen, description: 'Sắp xếp kiến thức theo chủ đề và ghi chú.' },
  { name: 'Finance', label: 'Tài chính', icon: Wallet, description: 'Theo dõi thu nhập, chi tiêu và ngân sách.' },
  { name: 'Calendar & Tasks', label: 'Lịch & Công việc', icon: CalendarDays, description: 'Quản lý lịch trình và những việc cần làm.' },
];
const money = (n: number) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(n);

export default function HomePage() {
  const [active, setActive] = useState('Overview');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [quickText, setQuickText] = useState('');
  const [quickItems, setQuickItems] = useState<string[]>([]);
  const [month, setMonth] = useState(new Date(2026, 11, 1));
  const activeModule = modules.find(m => m.name === active) ?? { name: 'Settings', label: 'Cài đặt', icon: Settings2, description: 'Tùy chỉnh không gian cá nhân và dữ liệu.' };
  const monthLabel = new Intl.DateTimeFormat('vi-VN', { month: 'long', year: 'numeric' }).format(month);
  const calendarDays = useMemo(() => {
    const first = new Date(month.getFullYear(), month.getMonth(), 1);
    const offset = (first.getDay() + 6) % 7;
    const total = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    return [...Array(offset).fill(null), ...Array.from({ length: total }, (_, i) => i + 1)];
  }, [month]);
  const nav = (m: Module) => { setActive(m.name); setMobileOpen(false); };

  return (
    <main className="app-shell">
      {mobileOpen && <button className="mobile-scrim" aria-label="Đóng menu" onClick={() => setMobileOpen(false)} />}
      <aside className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`}>
        <div className="brand-row">
          <div className="brand-mark"><Command size={20} strokeWidth={2.4} /></div>
          <div><div className="brand-name">PERSONAL<span>HUB</span></div><div className="brand-caption">LIFE MANAGEMENT SYSTEM</div></div>
          <button className="icon-button sidebar-close" onClick={() => setMobileOpen(false)} aria-label="Đóng"><X size={18}/></button>
        </div>
        <button className="workspace-switch"><div className="workspace-avatar">P</div><div className="workspace-copy"><strong>Không gian cá nhân</strong><span>Personal workspace</span></div><ChevronDown size={15}/></button>
        <div className="nav-label">WORKSPACE</div>
        <nav className="nav-list">
          {modules.map((m) => { const Icon = m.icon; return <button key={m.name} onClick={() => nav(m)} className={`nav-item ${active === m.name ? 'active' : ''}`}><Icon size={18}/><span>{m.label}</span>{m.name === 'Finance' && <span className="nav-dot"/>}</button>; })}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-tip"><div className="tip-icon"><Sparkles size={16}/></div><strong>Một nơi cho mọi thứ</strong><p>Gom những điều quan trọng vào cùng một không gian.</p></div>
          <button className={`nav-item ${active === 'Settings' ? 'active' : ''}`} onClick={() => setActive('Settings')}><Settings2 size={18}/><span>Cài đặt</span></button>
          <div className="profile-row"><div className="profile-avatar">N</div><div className="profile-copy"><strong>My Workspace</strong><span>Personal account</span></div><MoreHorizontal size={18}/></div>
        </div>
      </aside>

      <section className="main-area">
        <header className="topbar">
          <div className="topbar-left"><button className="icon-button mobile-menu" onClick={() => setMobileOpen(true)} aria-label="Mở menu"><Menu size={20}/></button><div className="breadcrumb">Workspace <ChevronRight size={14}/> <strong>{activeModule.label}</strong></div></div>
          <div className="topbar-actions"><label className="search-box"><Search size={16}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Tìm kiếm..."/><kbd>⌘ K</kbd></label><button className="icon-button notification-button" aria-label="Thông báo"><Bell size={18}/><i/></button><div className="top-avatar">N</div></div>
        </header>

        <div className="page-content">
          {active === 'Overview' ? <>
            <div className="welcome-row"><div><div className="eyebrow"><span className="status-pulse"/> YOUR PERSONAL SPACE</div><h1>Chào bạn, <span>chào mừng trở lại.</span></h1><p className="page-subtitle">Một ngày mới để sắp xếp suy nghĩ, chăm sóc bản thân và tiến về phía trước.</p></div><button className="primary-button" onClick={() => setShowQuickAdd(true)}><Plus size={17}/> Thêm nhanh</button></div>
            <div className="date-strip"><CalendarDays size={15}/><span>{new Intl.DateTimeFormat('vi-VN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date())}</span><span className="date-divider"/> <span className="muted">Everything in one place.</span></div>

            <div className="stats-grid">
              <StatCard icon={<Wallet size={18}/>} label="Chi tiêu tháng này" value="0 ₫" note="Chưa có giao dịch" tone="blue"/>
              <StatCard icon={<Activity size={18}/>} label="Hoạt động tuần này" value="0 buổi" note="Bắt đầu ghi nhận nhé" tone="green"/>
              <StatCard icon={<Lightbulb size={18}/>} label="Ý tưởng đã lưu" value={String(quickItems.length)} note="Ý tưởng trong không gian này" tone="purple"/>
              <StatCard icon={<Target size={18}/>} label="Mục tiêu đang theo dõi" value="0 mục tiêu" note="Sẽ sớm được cập nhật" tone="orange"/>
            </div>

            <div className="content-grid">
              <section className="panel focus-panel"><div className="panel-heading"><div><div className="section-kicker">QUICK ACCESS</div><h2>Không gian của bạn</h2><p>Mở nhanh phân hệ bạn muốn quản lý.</p></div><button className="text-button" onClick={() => setActive('Settings')}>Tùy chỉnh <ChevronRight size={14}/></button></div>
                <div className="module-grid">{modules.slice(1).map((m, i) => { const Icon = m.icon; return <button className="module-card" key={m.name} onClick={() => nav(m)}><div className={`module-icon icon-${i}`}><Icon size={19}/></div><div className="module-card-copy"><strong>{m.label}</strong><span>{m.description}</span></div><ChevronRight className="module-arrow" size={16}/></button>; })}</div>
              </section>
              <section className="panel calendar-panel"><div className="panel-heading compact"><div><div className="section-kicker">YOUR SCHEDULE</div><h2>Lịch cá nhân</h2></div><div className="calendar-controls"><button className="icon-button small" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth()-1, 1))}><ChevronLeft size={15}/></button><button className="icon-button small" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth()+1, 1))}><ChevronRight size={15}/></button></div></div><div className="month-title">{monthLabel}</div><div className="calendar-grid">{['T2','T3','T4','T5','T6','T7','CN'].map(d => <span className="weekday" key={d}>{d}</span>)}{calendarDays.map((d,i) => <span key={i} className={`calendar-day ${d === new Date().getDate() && month.getMonth() === new Date().getMonth() && month.getFullYear() === new Date().getFullYear() ? 'today' : ''} ${d ? '' : 'empty'}`}>{d}</span>)}</div><div className="calendar-foot"><span className="calendar-legend"><i/> Hôm nay</span><span className="muted tiny">Lịch sẽ đồng bộ khi kết nối dữ liệu</span></div></section>
            </div>

            <div className="bottom-grid"><section className="panel activity-panel"><div className="panel-heading"><div><div className="section-kicker">RECENT ACTIVITY</div><h2>Ghi chú gần đây</h2></div><button className="icon-button" aria-label="Thêm ghi chú" onClick={() => setShowQuickAdd(true)}><Plus size={17}/></button></div>{quickItems.length ? <div className="quick-list">{quickItems.map((item,i)=><div className="quick-list-item" key={i}><div className="quick-bullet"><NotebookPen size={15}/></div><span>{item}</span><Check size={15} className="check-muted"/></div>)}</div> : <EmptyState icon={<NotebookPen size={19}/>} title="Chưa có ghi chú nào" body="Những điều bạn lưu nhanh sẽ xuất hiện ở đây." action="Viết ghi chú đầu tiên" onClick={() => setShowQuickAdd(true)}/>}</section>
              <section className="panel insight-panel"><div className="insight-art"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="insight-core"><Zap size={25}/></div><span className="spark spark-a">✦</span><span className="spark spark-b">✧</span></div><div className="insight-copy"><div className="section-kicker">A SMALL REMINDER</div><h2>Tiến bộ bắt đầu từ những điều nhỏ.</h2><p>Ghi lại một việc bạn đã làm hôm nay. Những thay đổi lớn được tạo nên từ sự đều đặn.</p></div></section></div>
            <footer className="footer"><span>PERSONAL HUB <b>·</b> YOUR LIFE, ORGANIZED</span><span>Made for your everyday.</span></footer>
          </> : <ModulePlaceholder module={activeModule} onBack={() => setActive('Overview')} onQuick={() => setShowQuickAdd(true)}/>}
        </div>
      </section>

      {showQuickAdd && <div className="modal-backdrop" onMouseDown={e => { if(e.target === e.currentTarget) setShowQuickAdd(false); }}><div className="quick-modal"><div className="modal-head"><div><div className="section-kicker">QUICK CAPTURE</div><h2>Ghi lại điều gì đó</h2></div><button className="icon-button" onClick={() => setShowQuickAdd(false)}><X size={18}/></button></div><p className="modal-description">Lưu nhanh một ý tưởng hoặc ghi chú. Bạn có thể phân loại chi tiết sau.</p><textarea autoFocus value={quickText} onChange={e => setQuickText(e.target.value)} placeholder="Viết điều bạn muốn lưu lại..."/><div className="modal-actions"><span className="muted tiny">Bản demo: ghi chú tạm trong phiên làm việc</span><button className="primary-button" disabled={!quickText.trim()} onClick={() => {setQuickItems([quickText.trim(), ...quickItems]); setQuickText(''); setShowQuickAdd(false);}}><Plus size={16}/> Lưu ghi chú</button></div></div></div>}
    </main>
  );
}

function StatCard({icon,label,value,note,tone}:{icon:React.ReactNode,label:string,value:string,note:string,tone:string}) { return <div className="stat-card"><div className={`stat-icon ${tone}`}>{icon}</div><div className="stat-label">{label}</div><div className="stat-value">{value}</div><div className="stat-note">{note}</div></div>; }
function EmptyState({icon,title,body,action,onClick}:{icon:React.ReactNode,title:string,body:string,action:string,onClick:()=>void}) { return <div className="empty-state"><div className="empty-icon">{icon}</div><strong>{title}</strong><p>{body}</p><button className="text-button" onClick={onClick}>{action} <ChevronRight size={14}/></button></div>; }
function ModulePlaceholder({module,onBack,onQuick}:{module:Module,onBack:()=>void,onQuick:()=>void}) { const Icon = module.icon; return <div className="module-placeholder"><div className="eyebrow"><span className="status-pulse"/> PERSONAL WORKSPACE</div><div className="placeholder-icon"><Icon size={27}/></div><h1>{module.label}</h1><p className="page-subtitle">{module.description}</p><div className="coming-panel"><div className="coming-badge"><Sparkles size={14}/> MODULE BLUEPRINT</div><h2>Không gian này đang được chuẩn bị.</h2><p>Đây là khung chức năng ban đầu. Chúng ta sẽ xây dựng từng phần, kết nối cơ sở dữ liệu và bổ sung thao tác thực tế ở các bước tiếp theo.</p><div className="coming-actions"><button className="primary-button" onClick={onQuick}><Plus size={16}/> Ghi chú nhanh</button><button className="secondary-button" onClick={onBack}>Về tổng quan</button></div></div></div>; }
