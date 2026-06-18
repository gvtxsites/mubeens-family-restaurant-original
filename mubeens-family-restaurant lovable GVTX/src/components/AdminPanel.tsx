import React, { useState, useEffect } from 'react';
import { Booking, User, MenuItem, SystemLog, AdminConfig } from '../types';
import AudioButton from './AudioButton';
import MubeensLogo from './MubeensLogo';
import { 
  Lock, DollarSign, Calendar, Users, FileText, Settings, Sliders, Check, 
  X, Search, ShieldCheck, AlertCircle, RefreshCw, Layers, PlusCircle, Trash2 
} from 'lucide-react';

interface AdminPanelProps {
  language: 'uz' | 'ru' | 'en';
  onStateChange: () => void;
}

export default function AdminPanel({ language, onStateChange }: AdminPanelProps) {
  const [isAdmin, setIsAdmin] = useState(false);
  const [passInput, setPassInput] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [activeTab, setActiveTab] = useState<'overview' | 'bookings' | 'users' | 'rooms' | 'menu' | 'settings'>('overview');
  
  // Admin Data states
  const [users, setUsers] = useState<User[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [logs, setLogs] = useState<SystemLog[]>([]);
  const [roomsList, setRoomsList] = useState<any[]>([]);
  const [promosList, setPromosList] = useState<any[]>([]);
  const [config, setConfig] = useState<AdminConfig>({ aiInstructions: '', telegramToken: '', telegramChatId: '', roomPricing: {}, animationsEnabled: true, themeIntensity: 'radiant', bMusicEnabled: true, notificationsEnabled: true, seasonalPricing: 'normal' });
  const [stats, setStats] = useState({ totalRevenue: 0, activeReservations: 0, usersCount: 0 });
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // Search filter
  const [searchCode, setSearchCode] = useState('');

  // Quick Ban search identity
  const [quickBanInput, setQuickBanInput] = useState('');

  // Manual Booking form state — free HH:MM time + per-hour price + phone lookup
  const [manualRoom, setManualRoom] = useState('cabin1');
  const [manualDate, setManualDate] = useState(new Date().toISOString().split('T')[0]);
  const [manualStart, setManualStart] = useState('18:30');
  const [manualEnd, setManualEnd] = useState('20:30');
  const [manualPricePerHour, setManualPricePerHour] = useState<number>(50000);
  const [manualGuests, setManualGuests] = useState(4);
  const [manualWithDetails, setManualWithDetails] = useState(false);
  const [mFirst, setMFirst] = useState('');
  const [mLast, setMLast] = useState('');
  const [mPhone, setMPhone] = useState('');
  const [phoneSearch, setPhoneSearch] = useState('');
  const [phoneMatches, setPhoneMatches] = useState<User[]>([]);

  // pricing edit slot state
  const [targetRoom, setTargetRoom] = useState('cabin1');
  const [roomPriceInput, setRoomPriceInput] = useState(50000);

  // Room Creator Form state
  const [newRoomId, setNewRoomId] = useState('');
  const [newRoomName, setNewRoomName] = useState('');
  const [newRoomCapacity, setNewRoomCapacity] = useState('4');
  const [newRoomPrice, setNewRoomPrice] = useState(50000);
  const [newRoomBg, setNewRoomBg] = useState('');

  // Coupon Creator Form state
  const [newPromoCode, setNewPromoCode] = useState('');
  const [newPromoDiscount, setNewPromoDiscount] = useState(10);

  // Telegram bot configurations
  const [tgTokenInput, setTgTokenInput] = useState('');
  const [tgChatInput, setTgChatInput] = useState('');

  // Menu Creation item state
  const [menuItemsList, setMenuItemsList] = useState<MenuItem[]>([]);
  const [newCat, setNewCat] = useState('Main');
  const [newItemNameUZ, setNewItemNameUZ] = useState('');
  const [newItemNameRU, setNewItemNameRU] = useState('');
  const [newItemNameEN, setNewItemNameEN] = useState('');
  const [newItemPrice, setNewItemPrice] = useState(25000);
  const [newItemDescUZ, setNewItemDescUZ] = useState('');
  const [newItemDescRU, setNewItemDescRU] = useState('');
  const [newItemDescEN, setNewItemDescEN] = useState('');

  // Food Item Editing states
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editItemNameUZ, setEditItemNameUZ] = useState('');
  const [editItemNameRU, setEditItemNameRU] = useState('');
  const [editItemNameEN, setEditItemNameEN] = useState('');
  const [editItemPrice, setEditItemPrice] = useState(0);
  const [editItemDescUZ, setEditItemDescUZ] = useState('');
  const [editItemDescRU, setEditItemDescRU] = useState('');
  const [editItemDescEN, setEditItemDescEN] = useState('');
  const [editItemCat, setEditItemCat] = useState('');
  const [editItemImage, setEditItemImage] = useState('');
  const [editItemVisible, setEditItemVisible] = useState(true);

  // Try checking existing admin session on mount
  useEffect(() => {
    const saved = localStorage.getItem('mubeens_admin_auth');
    if (saved === 'S4kQ3md') {
      setIsAdmin(true);
      fetchAdminData();
    }
  }, []);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (passInput === 'S4kQ3md') {
      setIsAdmin(true);
      localStorage.setItem('mubeens_admin_auth', 'S4kQ3md');
      setErrorMessage('');
      fetchAdminData();
    } else {
      setErrorMessage('Xato parol kiritildi! Iltimos qaytadan urunib ko\'ring.');
    }
  };

  const handleLogout = () => {
    setIsAdmin(false);
    localStorage.removeItem('mubeens_admin_auth');
  };

  const fetchAdminData = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/all-data?adminKey=S4kQ3md`);
      if (res.ok) {
        const data = await res.json();
        setUsers(data.users || []);
        setBookings(data.bookings || []);
        setLogs(data.logs || []);
        setRoomsList(data.rooms || []);
        setPromosList(data.promos || []);
        setConfig(data.adminConfig || { aiInstructions: '', telegramToken: '', telegramChatId: '', roomPricing: {}, animationsEnabled: true, themeIntensity: 'radiant', bMusicEnabled: true, notificationsEnabled: true, seasonalPricing: 'normal' });
        setMenuItemsList(data.menu || []);
        setStats(data.analytics || { totalRevenue: 0, activeReservations: 0, usersCount: 0 });
        setLeaderboard(data.leaderboard || []);
        
        // Populate form defaults if loaded
        if (data.adminConfig) {
          setTgTokenInput(data.adminConfig.telegramToken || '');
          setTgChatInput(data.adminConfig.telegramChatId || '');
          if (data.adminConfig.roomPricing) {
            setRoomPriceInput(data.adminConfig.roomPricing[targetRoom] || 50000);
          }
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handlePricingUpdate = async () => {
    const updatedPricing = { ...config.roomPricing, [targetRoom]: Number(roomPriceInput) };
    try {
      const res = await fetch('/api/admin/pricing?adminKey=S4kQ3md', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-admin-key': 'S4kQ3md' },
        body: JSON.stringify({ roomPricing: updatedPricing })
      });
      if (res.ok) {
        fetchAdminData();
        onStateChange();
        alert('Kabina narxi muvaffaqiyatli yangilandi!');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSettingsUpdate = async () => {
    try {
      const res = await fetch('/api/admin/ai-instructions?adminKey=S4kQ3md', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-admin-key': 'S4kQ3md' },
        body: JSON.stringify({
          aiInstructions: config.aiInstructions || '',
          telegramToken: tgTokenInput,
          telegramChatId: tgChatInput
        })
      });
      if (res.ok) {
        fetchAdminData();
        alert('Telegram bot sozlamalari muvaffaqiyatli saqlandi!');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleBlock = async (uId: string, currentlyBlocked: boolean) => {
    try {
      const res = await fetch('/api/admin/block-user?adminKey=S4kQ3md', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-admin-key': 'S4kQ3md' },
        body: JSON.stringify({ userId: uId, blocked: !currentlyBlocked })
      });
      if (res.ok) {
        fetchAdminData();
        onStateChange();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleIdentityBan = async (block: boolean) => {
    if (!quickBanInput.trim()) return;
    try {
      const res = await fetch('/api/admin/ban-by-identity?adminKey=S4kQ3md', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-admin-key': 'S4kQ3md' },
        body: JSON.stringify({ identity: quickBanInput, block })
      });
      if (res.ok) {
        const d = await res.json();
        alert(`Mijoz ${d.user.firstName} ${d.user.lastName} muvaffaqiyatli ${block ? 'Bloklandi' : 'Blokdan ochildi'}!`);
        setQuickBanInput('');
        fetchAdminData();
        onStateChange();
      } else {
        const errData = await res.json();
        alert(errData.error || 'Qidiruv bo\'yicha foydalanuvchi topilmadi');
      }
    } catch (err) {
      console.error(err);
      alert('Ushbu ma\'lumotga ega bo\'lgan foydalanuvchi topilmadi.');
    }
  };

  const handleSaveRooms = async (updatedList: any[]) => {
    try {
      const res = await fetch('/api/admin/rooms?adminKey=S4kQ3md', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-admin-key': 'S4kQ3md' },
        body: JSON.stringify({ rooms: updatedList })
      });
      if (res.ok) {
        fetchAdminData();
        onStateChange();
        alert('Xonalar muvaffaqiyatli tahrirlandi!');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSavePromos = async (updatedPromos: any[], selectedSeason?: string) => {
    try {
      const res = await fetch('/api/admin/promos?adminKey=S4kQ3md', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-admin-key': 'S4kQ3md' },
        body: JSON.stringify({ promos: updatedPromos, seasonalPricing: selectedSeason || config.seasonalPricing || 'normal' })
      });
      if (res.ok) {
        fetchAdminData();
        onStateChange();
        alert('Chegirma va aksiyalar muvaffaqiyatli saqlandi!');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaveSystemSettings = async (options: { animationsEnabled?: boolean, themeIntensity?: string, bMusicEnabled?: boolean, notificationsEnabled?: boolean }) => {
    try {
      const res = await fetch('/api/admin/settings?adminKey=S4kQ3md', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-admin-key': 'S4kQ3md' },
        body: JSON.stringify(options)
      });
      if (res.ok) {
        fetchAdminData();
        onStateChange();
        alert('Tizim sozlamalari saqlandi!');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleArrival = async (bId: string) => {
    try {
      const res = await fetch('/api/admin/confirm-arrival?adminKey=S4kQ3md', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-admin-key': 'S4kQ3md' },
        body: JSON.stringify({ bookingId: bId })
      });
      if (res.ok) {
        fetchAdminData();
        onStateChange();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleCancelReservation = async (bId: string) => {
    if (!confirm('Ushbu bandlovni bekor qilishga ishonchingiz komilmi?')) return;
    try {
      const res = await fetch('/api/admin/cancel-booking?adminKey=S4kQ3md', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-admin-key': 'S4kQ3md' },
        body: JSON.stringify({ bookingId: bId })
      });
      if (res.ok) {
        fetchAdminData();
        onStateChange();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateManualBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        roomId: manualRoom,
        date: manualDate,
        timeRange: `${manualStart} - ${manualEnd}`,
        pricePerHour: Number(manualPricePerHour) || 0,
        guests: Number(manualGuests),
        firstName: manualWithDetails ? mFirst : 'Zaxiralangan',
        lastName: manualWithDetails ? mLast : 'Ma\'muriyat',
        phone: manualWithDetails ? mPhone : 'ADMIN',
      };

      const res = await fetch('/api/admin/create-booking?adminKey=S4kQ3md', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-admin-key': 'S4kQ3md' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        setMFirst('');
        setMLast('');
        setMPhone('');
        fetchAdminData();
        onStateChange();
        alert('Ma\'muriy zaxira bandlovi muvaffaqiyatli yaratildi!');
      } else {
        const data = await res.json();
        alert(data.error || 'Xatolik: ushbu vaqt oralig\'i band bo\'lishi mumkin.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddNewMenuItem = async () => {
    if (!newItemNameUZ || !newItemNameEN) {
      alert('Iltimos, o\'zbekcha va inglizcha taom nomlarini kiriting.');
      return;
    }

    const newItem: MenuItem = {
      id: 'm_' + Math.random().toString(36).substring(2, 9),
      name: { uz: newItemNameUZ, ru: newItemNameRU || newItemNameUZ, en: newItemNameEN },
      description: { uz: newItemDescUZ, ru: newItemDescRU || newItemDescUZ, en: newItemDescEN },
      price: Number(newItemPrice),
      category: newCat
    };

    const updatedMenu = [...menuItemsList, newItem];

    try {
      const res = await fetch('/api/admin/menu?adminKey=S4kQ3md', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-admin-key': 'S4kQ3md' },
        body: JSON.stringify({ menuItems: updatedMenu })
      });

      if (res.ok) {
        setNewItemNameUZ('');
        setNewItemNameRU('');
        setNewItemNameEN('');
        setNewItemDescUZ('');
        setNewItemDescRU('');
        setNewItemDescEN('');
        fetchAdminData();
        onStateChange();
        alert('Yangi taom menyuga muvaffaqiyatli qo\'shildi!');
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleUpdateMenuItem = async (updatedItem: MenuItem) => {
    const updatedMenu = menuItemsList.map(item => item.id === updatedItem.id ? updatedItem : item);
    try {
      const res = await fetch('/api/admin/menu?adminKey=S4kQ3md', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-admin-key': 'S4kQ3md' },
        body: JSON.stringify({ menuItems: updatedMenu })
      });
      if (res.ok) {
        setEditingItemId(null);
        fetchAdminData();
        onStateChange();
        alert('Taom muvaffaqiyatli saqlandi!');
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteMenuItem = async (id: string) => {
    if (!confirm('Ushbu taomni menyudan o\'chirishga ishonchingiz komilmi?')) return;
    const updatedMenu = menuItemsList.filter(m => m.id !== id);

    try {
      const res = await fetch('/api/admin/menu?adminKey=S4kQ3md', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-admin-key': 'S4kQ3md' },
        body: JSON.stringify({ menuItems: updatedMenu })
      });

      if (res.ok) {
        fetchAdminData();
        onStateChange();
      }
    } catch (error) {
      console.error(error);
    }
  };

  // Render Lock screen if unauthorized
  if (!isAdmin) {
    return (
      <div className="w-full max-w-md mx-auto bg-[#1A0306]/95 border-2 border-[#D4A017]/30 rounded-2xl p-8 shadow-2xl relative">
        <div className="flex flex-col items-center mb-6">
          <div className="p-4 bg-[#6D0F1B] rounded-full border border-[#D4A017] mb-3">
            <Lock className="w-8 h-8 text-[#D4A017] animate-pulse" />
          </div>
          <h2 className="text-xl font-serif text-white font-bold tracking-wide text-center">Boshqaruv Terminali</h2>
          <span className="text-white/40 text-[10px] uppercase font-mono tracking-widest mt-1">Xavfsiz Kirish</span>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-serif text-[#D4A017] mb-1">Ma&apos;mur Parolini Kiriting</label>
            <input 
              type="password"
              placeholder="••••••••"
              value={passInput}
              onChange={e => setPassInput(e.target.value)}
              className="w-full bg-[#2D060B]/70 border border-[#D4A017]/25 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-[#D4A017] text-center font-mono placeholder-white/20 text-sm"
              required
            />
          </div>

          {errorMessage && (
            <div className="text-red-400 text-xs flex items-center justify-center space-x-1 font-sans">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div className="flex space-x-2 pt-2">
            <AudioButton type="submit" variant="gold" className="w-full font-serif font-bold py-2.5 shadow-lg cursor-pointer">
              Terminalni Ochish
            </AudioButton>
          </div>
        </form>
      </div>
    );
  }

  // Active admin layout panel
  const filteredBookings = bookings.filter(b => {
    if (!searchCode) return true;
    return b.code.toLowerCase().includes(searchCode.trim().toLowerCase());
  });

  return (
    <div className="w-full max-w-6xl mx-auto bg-[#1A0306]/95 border-2 border-[#D4A017]/30 rounded-2xl overflow-hidden shadow-2xl flex flex-col md:flex-row min-h-[600px]">
      
      {/* Left Administration Navigation Rail */}
      <div className="w-full md:w-64 bg-[#140205] border-r border-[#D4A017]/10 p-5 flex flex-col justify-between">
        <div className="space-y-6">
          <div className="flex items-center space-x-2.5 pb-4 border-b border-white/5">
            <div className="w-9 h-9 rounded-full bg-[#6D0F1B] border border-[#D4A017]/30 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5 text-[#D4A017]" />
            </div>
            <div>
              <h3 className="text-white text-xs font-serif font-bold">Mubeen&apos;s Boshqaruv</h3>
              <span className="text-[9px] text-emerald-400 font-mono tracking-widest block uppercase font-bold">Boshqaruv Terminali Faol</span>
            </div>
          </div>

          <nav className="flex flex-col space-y-1.5">
            <AudioButton 
              variant="none"
              onClick={() => setActiveTab('overview')}
              className={`w-full text-left px-3,5 py-2.5 rounded-xl text-xs font-serif flex items-center space-x-3 transition-colors cursor-pointer ${
                activeTab === 'overview' ? 'bg-[#6D0F1B] text-white border-l-2 border-[#D4A017]' : 'text-white/60 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Layers className="w-4 h-4 shrink-0" />
              <span>Boshqaruv Ko&apos;rsatkichlari</span>
            </AudioButton>

            <AudioButton 
              variant="none"
              onClick={() => setActiveTab('bookings')}
              className={`w-full text-left px-3,5 py-2.5 rounded-xl text-xs font-serif flex items-center space-x-3 transition-colors cursor-pointer ${
                activeTab === 'bookings' ? 'bg-[#6D0F1B] text-white border-l-2 border-[#D4A017]' : 'text-white/60 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Calendar className="w-4 h-4 shrink-0" />
              <span>Bandlovlarni Boshqarish</span>
            </AudioButton>

            <AudioButton 
              variant="none"
              onClick={() => setActiveTab('users')}
              className={`w-full text-left px-3,5 py-2.5 rounded-xl text-xs font-serif flex items-center space-x-3 transition-colors cursor-pointer ${
                activeTab === 'users' ? 'bg-[#6D0F1B] text-white border-l-2 border-[#D4A017]' : 'text-white/60 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Users className="w-4 h-4 shrink-0" />
              <span>Mijozlar Ro&apos;yxati</span>
            </AudioButton>

            <AudioButton 
              variant="none"
              onClick={() => setActiveTab('rooms')}
              className={`w-full text-left px-3,5 py-2.5 rounded-xl text-xs font-serif flex items-center space-x-3 transition-colors cursor-pointer ${
                activeTab === 'rooms' ? 'bg-[#6D0F1B] text-white border-l-2 border-[#D4A017]' : 'text-white/60 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Sliders className="w-4 h-4 shrink-0" />
              <span>Xona va Tarif Sozlamalari</span>
            </AudioButton>

            <AudioButton 
              variant="none"
              onClick={() => setActiveTab('menu')}
              className={`w-full text-left px-3,5 py-2.5 rounded-xl text-xs font-serif flex items-center space-x-3 transition-colors cursor-pointer ${
                activeTab === 'menu' ? 'bg-[#6D0F1B] text-white border-l-2 border-[#D4A017]' : 'text-white/60 hover:bg-white/5 hover:text-white'
              }`}
            >
              <FileText className="w-4 h-4 shrink-0" />
              <span>Raqamli Menyu Sozlamalari</span>
            </AudioButton>


            <AudioButton 
              variant="none"
              onClick={() => setActiveTab('settings')}
              className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-serif flex items-center space-x-3 transition-colors cursor-pointer ${
                activeTab === 'settings' ? 'bg-[#6D0F1B] text-white border-l-2 border-[#D4A017]' : 'text-white/60 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Sliders className="w-4 h-4 shrink-0" />
              <span>Tizim & Promokodlar</span>
            </AudioButton>
          </nav>
        </div>

        <div className="space-y-3 border-t border-white/5 pt-4">
          <AudioButton variant="none" onClick={fetchAdminData} className="w-full flex items-center justify-center space-x-1.5 text-white/50 hover:text-white text-[10px] uppercase font-mono py-1 cursor-pointer">
            <RefreshCw className="w-3 h-3 animate-spin duration-3000" />
            <span>Ma&apos;lumotlarni Yangilash</span>
          </AudioButton>
          <AudioButton variant="danger" onClick={handleLogout} className="w-full text-xs font-serif py-1.5 cursor-pointer">
            Terminalni Yopish
          </AudioButton>
        </div>
      </div>

      {/* Main Content Workspace */}
      <div className="flex-1 p-6 overflow-x-hidden min-h-[500px]">
        {loading && (
          <div className="flex items-center space-x-1.5 text-white text-xs mb-4">
            <RefreshCw className="w-4 h-4 animate-spin text-[#D4A017]" />
            <span>Yangilanmoqda...</span>
          </div>
        )}

        {/* 1. OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <div className="space-y-6 animate-fade-in">
            <h2 className="text-xl font-serif text-white font-bold border-b border-[#D4A017]/20 pb-2">Asosiy Boshqaruv Ko&apos;rsatkichlari</h2>
            
            {/* Bento statistics grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-[#2D060B]/75 border border-[#D4A017]/20 rounded-xl p-4 flex items-center space-x-4">
                <div className="p-3 bg-[#D4A017]/10 text-[#D4A017] rounded-lg border border-[#D4A017]/20">
                  <DollarSign className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] uppercase text-white/40 block font-mono">Tasdiqlangan Umumiy Tushum</span>
                  <p className="text-base font-serif font-bold text-white">{(stats.totalRevenue || 0).toLocaleString()} UZS</p>
                </div>
              </div>

              <div className="bg-[#2D060B]/75 border border-[#D4A017]/20 rounded-xl p-4 flex items-center space-x-4">
                <div className="p-3 bg-red-950/20 text-rose-400 rounded-lg border border-red-500/20">
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] uppercase text-white/40 block font-mono">Faol Bandlovlar Soni</span>
                  <p className="text-base font-serif font-bold text-white">{stats.activeReservations || 0} ta slot</p>
                </div>
              </div>

              <div className="bg-[#2D060B]/75 border border-[#D4A017]/20 rounded-xl p-4 flex items-center space-x-4">
                <div className="p-3 bg-indigo-500/10 text-indigo-400 rounded-lg border border-indigo-500/20">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] uppercase text-white/40 block font-mono">Ro&apos;yxatdan O&apos;tgan Mijozlar</span>
                  <p className="text-base font-serif font-bold text-white">{stats.usersCount || 0} nafar</p>
                </div>
              </div>
            </div>

            {/* Leaderboard and Recent system activity logs */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              
              {/* Leaderboard */}
              <div className="bg-[#2D060B]/50 border border-[#D4A017]/15 rounded-xl p-4 space-y-4">
                <div className="border-b border-white/5 pb-2">
                  <h3 className="text-[#D4A017] font-serif font-bold text-sm">Top 10 Eng Faol Mijozlar (Avtomatik saralash)</h3>
                  <span className="text-[9px] text-white/40 font-mono block">Muvaffaqiyatli bandlovlar soni bo&apos;yicha</span>
                </div>
                
                <div className="space-y-2">
                  {leaderboard.map((item, index) => (
                    <div key={index} className="flex justify-between items-center text-xs p-2.5 bg-black/30 rounded-lg border border-white/5">
                      <div className="flex items-center space-x-2">
                        <span className="font-mono text-[#D4A017] w-4 font-bold">{index + 1}.</span>
                        <div>
                          <p className="font-serif text-white font-bold">{item.fullName}</p>
                          <span className="text-[10px] text-white/40 block">{item.email || 'E-pochta kiritilmagan'}</span>
                        </div>
                      </div>
                      <span className="font-mono px-2 py-0.5 bg-[#6D0F1B] rounded text-[#D4A017] text-[10px] font-bold">
                        {item.bookingCount} Ta bandlov
                      </span>
                    </div>
                  ))}
                  {leaderboard.length === 0 && (
                    <p className="text-xs text-white/40 italic">Hozircha faol mijozlar mavjud emas.</p>
                  )}
                </div>
              </div>

              {/* Activity history logs */}
              <div className="bg-[#2D060B]/50 border border-[#D4A017]/15 rounded-xl p-4 space-y-4 flex flex-col h-[350px]">
                <div className="border-b border-white/5 pb-2">
                  <h3 className="text-white font-serif font-bold text-sm">Tizimli Amallar Tarixi (Loglar)</h3>
                  <span className="text-[9px] text-white/40 font-mono block uppercase">Real vaqt rejimidagi log tizimi</span>
                </div>

                <div className="flex-1 overflow-y-auto space-y-2 pr-1 text-[11px]">
                  {logs.slice(0, 40).map((l, idx) => (
                    <div key={l.id || idx} className="p-2.5 bg-black/40 rounded border border-white/5 space-y-1">
                      <div className="flex justify-between text-[10px] font-mono text-[#D4A017]">
                        <span>{l.action}</span>
                        <span>{new Date(l.timestamp).toLocaleTimeString() || l.timestamp}</span>
                      </div>
                      <p className="text-white/80 font-sans italic">{l.description}</p>
                    </div>
                  ))}
                  {logs.length === 0 && (
                    <p className="text-xs text-white/40 italic">Log fayllari bo&apos;sh.</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 2. BOOKINGS TAB */}
        {activeTab === 'bookings' && (
          <div className="space-y-6 animate-fade-in">
            <h2 className="text-xl font-serif text-white font-bold border-b border-[#D4A017]/20 pb-2">Faol Bandlovlar Ma&apos;lumotlar Bazasi</h2>
            
            {/* Code Look-up engine */}
            <div className="space-y-3">
              <div className="flex bg-[#2D060B]/70 rounded-xl border border-[#D4A017]/20 px-4 py-2.5 items-center w-full max-w-md">
                <Search className="w-4 h-4 text-[#D4A017] mr-2 shrink-0" />
                <input 
                  type="text"
                  placeholder="6-xonali kod bo&apos;yicha bandlovni qidirish..."
                  value={searchCode}
                  onChange={e => setSearchCode(e.target.value)}
                  className="bg-transparent border-none text-white focus:outline-none w-full text-xs font-mono placeholder-white/30"
                />
              </div>

              <div className="overflow-x-auto border border-white/10 rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#140205] text-white font-serif tracking-wider border-b border-white/10">
                    <tr>
                      <th className="p-3">Kod</th>
                      <th className="p-3">Mijoz va Aloqa</th>
                      <th className="p-3">Kabina / Vaqt</th>
                      <th className="p-3">Tug&apos;ilgan kun nishonlash</th>
                      <th className="p-3">Yuz Rasmi</th>
                      <th className="p-3">Holati</th>
                      <th className="p-3 text-center">Amallar</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {filteredBookings.map(b => (
                      <tr key={b.id} className="hover:bg-white/5 bg-black/20 text-white/90">
                        <td className="p-3 font-mono font-bold text-[#D4A017] text-sm">{b.code}</td>
                        <td className="p-3 space-y-1">
                          <p className="font-serif font-bold text-white">{b.firstName} {b.lastName}</p>
                          <p className="text-[10px] text-white/50">{b.phone}</p>
                          {b.telegram && <p className="text-[9px] text-indigo-400">@{b.telegram}</p>}
                        </td>
                        <td className="p-3 space-y-0.5">
                          <p className="font-bold text-rose-300">{b.roomId === 'vipCabin' ? 'VIP Kabina' : `KABINA ${b.roomId.replace('cabin', '')}`}</p>
                          <p className="text-[10px] text-white/50">{b.date}</p>
                          <p className="text-[9px] px-1 py-0.5 bg-[#6D0F1B]/40 inline-block font-mono rounded text-[#D4A017]">{b.timeRange}</p>
                        </td>
                        <td className="p-3 font-serif">
                          {b.hasBirthday ? (
                            <div className="text-[10px] max-w-[140px] text-[#D4A017] italic">
                              <span className="font-bold block border-b border-[#D4A017]/20 pb-0.5 mb-1 text-[9px] uppercase">TADBIR BOR</span>
                              {b.birthdayCelebration || 'Dekoratsiya va maxsus musiqa so\'ralgan'}
                            </div>
                          ) : (
                            <span className="text-white/30 text-[10px]">Tadbir Yo&apos;q</span>
                          )}
                        </td>
                        <td className="p-3">
                          {b.facePhoto ? (
                            <img 
                              src={b.facePhoto} 
                              alt="Face Setup" 
                              className="w-12 h-12 object-cover rounded-lg border border-[#D4A017]/30 shadow hover:scale-150 transition-transform" 
                              referrerPolicy="no-referrer"
                            />
                          ) : (
                            <span className="text-white/30 text-[10px]">Rasm Yo&apos;q</span>
                          )}
                        </td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 text-[9px] font-mono font-bold rounded uppercase ${
                            b.status === 'confirmed' ? 'bg-emerald-950/50 text-emerald-400 border border-emerald-500/30' :
                            b.status === 'pending' ? 'bg-amber-950/50 text-[#D4A017] border border-[#D4A017]/30 animate-pulse' :
                            b.status === 'expired' ? 'bg-red-950 text-red-400 border border-red-500/20' :
                            'bg-zinc-800 text-zinc-400'
                          }`}>
                            {b.status === 'confirmed' ? 'Tasdiqlangan' :
                             b.status === 'pending' ? 'Kutilmoqda' :
                             b.status === 'cancelled' ? 'Bekor qilingan' : 'Muddati o\'tgan'}
                          </span>
                        </td>
                        <td className="p-3">
                          <div className="flex flex-col gap-1 items-stretch justify-center">
                            {b.status === 'pending' && (
                              <AudioButton 
                                variant="gold" 
                                onClick={() => handleArrival(b.id)} 
                                className="text-[9px] py-1 font-sans rounded cursor-pointer"
                              >
                                Kelishni Tasdiqlash
                              </AudioButton>
                            )}
                            {b.status !== 'cancelled' && b.status !== 'expired' && (
                              <AudioButton 
                                variant="danger" 
                                onClick={() => handleCancelReservation(b.id)} 
                                className="text-[9px] py-1 font-sans rounded cursor-pointer"
                              >
                                Bekor Qilish
                              </AudioButton>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                    {filteredBookings.length === 0 && (
                      <tr>
                        <td colSpan={7} className="p-6 text-center text-white/40 italic">Mos keluvchi bandlov kodlari topilmadi.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Manual Cabin Reservation Panel */}
            <div className="bg-[#2D060B]/50 border border-[#D4A017]/25 rounded-xl p-5 space-y-4">
              <div className="border-b border-white/5 pb-2 flex items-center space-x-1.5">
                <PlusCircle className="text-[#D4A017] w-5 h-5 shrink-0" />
                <h3 className="text-white font-serif font-bold text-sm">Ma&apos;muriy Bandlov Yaratish (Zaxira band qilish)</h3>
              </div>

              <form onSubmit={handleCreateManualBooking} className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-xs">
                <div>
                  <label className="block text-white/40 mb-1 font-serif">Kabinani Tanlang</label>
                  <select 
                    value={manualRoom}
                    onChange={e => setManualRoom(e.target.value)}
                    className="w-full bg-[#140205] border border-[#D4A017]/20 rounded-lg p-2.5 text-white outline-none"
                  >
                    <option value="cabin1">Cabin 1 (Sigi&apos;m: 4 kishi)</option>
                    <option value="cabin2">Cabin 2 (Sigi&apos;m: 4 kishi)</option>
                    <option value="cabin3">Cabin 3 (Sigi&apos;m: 4 kishi)</option>
                    <option value="cabin4">Cabin 4 (Sigi&apos;m: 4 kishi)</option>
                    <option value="vipCabin">VIP Cabin (Sigi&apos;m: 10+ kishi)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-white/40 mb-1 font-serif">Sana</label>
                  <input 
                    type="date"
                    value={manualDate}
                    onChange={e => setManualDate(e.target.value)}
                    className="w-full bg-[#140205] border border-[#D4A017]/20 rounded-lg p-2.5 text-white outline-none"
                  />
                </div>

                <div>
                  <label className="block text-white/40 mb-1 font-serif">Boshlanish (HH:MM)</label>
                  <input
                    type="time"
                    step={60}
                    value={manualStart}
                    onChange={e => setManualStart(e.target.value)}
                    className="w-full bg-[#140205] border border-[#D4A017]/20 rounded-lg p-2.5 text-white outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="block text-white/40 mb-1 font-serif">Tugash (HH:MM)</label>
                  <input
                    type="time"
                    step={60}
                    value={manualEnd}
                    onChange={e => setManualEnd(e.target.value)}
                    className="w-full bg-[#140205] border border-[#D4A017]/20 rounded-lg p-2.5 text-white outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="block text-white/40 mb-1 font-serif">Mehmonlar soni</label>
                  <input
                    type="number"
                    value={manualGuests}
                    onChange={e => setManualGuests(Number(e.target.value))}
                    className="w-full bg-[#140205] border border-[#D4A017]/20 rounded-lg p-2.5 text-white outline-none"
                  />
                </div>

                <div>
                  <label className="block text-white/40 mb-1 font-serif">Soatiga narx (UZS)</label>
                  <input
                    type="number"
                    value={manualPricePerHour}
                    onChange={e => setManualPricePerHour(Number(e.target.value))}
                    className="w-full bg-[#140205] border border-[#D4A017]/20 rounded-lg p-2.5 text-[#D4A017] outline-none font-mono font-bold"
                  />
                </div>

                <div className="sm:col-span-2 md:col-span-4 bg-black/30 p-3 rounded-lg border border-[#D4A017]/15 space-y-2">
                  <label className="block text-white/60 text-xs font-serif">Mijozni telefon raqami bo'yicha qidirish</label>
                  <input
                    type="text"
                    value={phoneSearch}
                    onChange={async e => {
                      const v = e.target.value;
                      setPhoneSearch(v);
                      if (v.length < 2) { setPhoneMatches([]); return; }
                      try {
                        const r = await fetch(`/api/admin/find-user?adminKey=S4kQ3md&q=${encodeURIComponent(v)}`);
                        if (r.ok) {
                          const d = await r.json();
                          setPhoneMatches(d.users || []);
                        }
                      } catch {}
                    }}
                    placeholder="Telefon, ism, email..."
                    className="w-full bg-[#140205] border border-white/10 rounded-lg p-2 text-white font-mono text-xs"
                  />
                  {phoneMatches.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {phoneMatches.map(u => (
                        <button key={u.id} type="button" onClick={() => {
                          setMFirst(u.firstName); setMLast(u.lastName); setMPhone(u.phone);
                          setManualWithDetails(true); setPhoneMatches([]); setPhoneSearch('');
                        }} className="bg-[#6D0F1B] hover:bg-[#8b1525] text-white text-[11px] px-2 py-1 rounded border border-[#D4A017]/30">
                          {u.firstName} {u.lastName} <span className="text-[#D4A017] font-mono">· {u.phone}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Optional full details toggler */}
                <div className="sm:col-span-2 md:col-span-4 flex items-center space-x-2 pt-1">
                  <input
                    type="checkbox"
                    id="manualDetails"
                    checked={manualWithDetails}
                    onChange={e => setManualWithDetails(e.target.checked)}
                    className="rounded text-[#D4A017] focus:ring-[#D4A017] bg-black border-zinc-700"
                  />
                  <label htmlFor="manualDetails" className="text-white/80 font-serif font-bold cursor-pointer">
                    Mijozning to'liq ma'lumotlarini qo'lda kiritish
                  </label>
                </div>

                {manualWithDetails && (
                  <div className="sm:col-span-2 md:col-span-4 grid grid-cols-1 sm:grid-cols-3 gap-4 bg-black/40 p-4 border border-[#D4A017]/15 rounded-lg text-xs">
                    <div>
                      <label className="block text-white/40 mb-1 font-serif">Mijoz Ismi</label>
                      <input type="text" value={mFirst} onChange={e => setMFirst(e.target.value)} placeholder="Dilshod"
                        className="w-full bg-white/5 border border-white/10 rounded-lg p-2 text-white focus:outline-none" required />
                    </div>
                    <div>
                      <label className="block text-white/40 mb-1 font-serif">Familiya</label>
                      <input type="text" value={mLast} onChange={e => setMLast(e.target.value)} placeholder="Umarov"
                        className="w-full bg-white/5 border border-white/10 rounded-lg p-2 text-white focus:outline-none" required />
                    </div>
                    <div>
                      <label className="block text-white/40 mb-1 font-serif">Telefon</label>
                      <input type="text" value={mPhone} onChange={e => setMPhone(e.target.value)} placeholder="+998901234567"
                        className="w-full bg-white/5 border border-white/10 rounded-lg p-2 text-white focus:outline-none font-mono" required />
                    </div>
                  </div>
                )}


                <div className="sm:col-span-2 md:col-span-4 pt-2">
                  <AudioButton type="submit" variant="gold" className="px-5 py-2 cursor-pointer">
                    Kabinani Band Qilish
                  </AudioButton>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* 3. USERS TAB */}
        {activeTab === 'users' && (
          <div className="space-y-6 animate-fade-in">
            <h2 className="text-xl font-serif text-white font-bold border-b border-[#D4A017]/20 pb-2">Mijozlar Ro&apos;yxati va Profil Ma&apos;lumotlari</h2>

            <div className="overflow-x-auto border border-white/10 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#140205] text-white font-serif border-b border-white/10">
                  <tr>
                    <th className="p-3">Ism Familiya va ID</th>
                    <th className="p-3">Telefon</th>
                    <th className="p-3">Elektron Pochta</th>
                    <th className="p-3">Telegram Username</th>
                    <th className="p-3">Holati</th>
                    <th className="p-3 text-center">Tizim Amallari</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {users.map(u => (
                    <tr key={u.id} className="hover:bg-white/5 bg-black/20 text-white/90">
                      <td className="p-3 space-y-1">
                        <p className="font-serif font-bold text-white">{u.firstName} {u.lastName}</p>
                        <span className="text-[9px] text-[#D4A017] font-mono leading-none font-semibold uppercase">ID: {u.id}</span>
                        {u.isDeleted && <span className="text-[8px] bg-red-950 text-red-500 font-mono inline-block px-1 ml-2 rounded uppercase border border-red-500/20 font-bold">O&apos;chirilgan</span>}
                      </td>
                      <td className="p-3 font-mono font-bold text-white">{u.phone}</td>
                      <td className="p-3 text-white/60">{u.email || '-'}</td>
                      <td className="p-3 text-indigo-400 font-mono">@{u.telegram || '-'}</td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 text-[9px] font-mono font-bold rounded uppercase ${
                          u.isBlocked ? 'bg-red-950 text-red-400 border border-red-500/20' : 'bg-emerald-950 text-emerald-400 border border-emerald-500/20'
                        }`}>
                          {u.isBlocked ? 'Bloklangan' : 'Faol Mijoz'}
                        </span>
                      </td>
                      <td className="p-3 text-center">
                        <div className="flex flex-col gap-1 items-stretch">
                          <AudioButton
                            variant={u.isBlocked ? 'gold' : 'danger'}
                            onClick={() => handleToggleBlock(u.id, u.isBlocked)}
                            className="text-[10px] py-1 font-sans rounded cursor-pointer min-w-28"
                          >
                            {u.isBlocked ? 'Blokdan Chiqarish' : 'Bloklash'}
                          </AudioButton>
                          <AudioButton
                            variant="danger"
                            onClick={async () => {
                              if (!confirm(`${u.firstName} ${u.lastName}ni butunlay o'chirish? Faol bandlovlari bekor qilinadi.`)) return;
                              const r = await fetch('/api/admin/delete-user?adminKey=S4kQ3md', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json', 'x-admin-key': 'S4kQ3md' },
                                body: JSON.stringify({ userId: u.id })
                              });
                              if (r.ok) { fetchAdminData(); onStateChange(); }
                            }}
                            className="text-[10px] py-1 font-sans rounded cursor-pointer min-w-28 bg-red-900 hover:bg-red-800"
                          >
                            O'chirish
                          </AudioButton>
                        </div>
                      </td>

                    </tr>
                  ))}
                  {users.length === 0 && (
                    <tr>
                      <td colSpan={6} className="p-6 text-center text-white/40 italic">Hozircha tizimda mijozlar ro&apos;yxatdan o&apos;tmagan.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* IP Block and Quick User Ban panels */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Quick Ban Terminal */}
              <div className="bg-[#2D060B]/50 border border-red-500/20 rounded-xl p-4 space-y-2">
                <div className="border-b border-red-500/15 pb-2 flex items-center space-x-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#D4A017] shrink-0" />
                  <h3 className="text-white font-serif font-bold text-xs uppercase tracking-wider">Tezkor Bloklash / Blokdan Chiqarish Terminali</h3>
                </div>
                <p className="text-[11px] text-white/50 mt-1 mb-2 italic leading-relaxed">
                  Foydalanuvchi ID raqami, ro&apos;yxatdagi telefoni yoki emailini kiritib, uni darhol bloklashingiz yoki blokidan ochishingiz mumkin.
                </p>

                <div className="flex flex-col gap-2">
                  <input 
                    type="text" 
                    placeholder="ID, telefon yoki email kiriting..." 
                    value={quickBanInput}
                    onChange={(e) => setQuickBanInput(e.target.value)}
                    className="bg-[#140205] border border-[#D4A017]/25 rounded-lg px-3 py-1.5 text-xs text-white outline-none font-mono"
                  />
                  <div className="flex gap-2">
                    <AudioButton variant="danger" onClick={() => handleIdentityBan(true)} className="py-1 text-[11px] px-3 truncate shrink-0 cursor-pointer">
                      Ban Qilish (Bloklash)
                    </AudioButton>
                    <AudioButton variant="gold" onClick={() => handleIdentityBan(false)} className="py-1 text-[11px] px-3 truncate shrink-0 cursor-pointer">
                      Blokdan Ochish
                    </AudioButton>
                  </div>
                </div>
              </div>

              {/* IP Block connections restoration panel */}
              <div className="bg-[#2D060B]/50 border border-red-500/20 rounded-xl p-4 space-y-2">
                <div className="border-b border-red-500/20 pb-2 flex items-center space-x-1.5">
                  <AlertCircle className="w-4 h-4 text-rose-400 animate-pulse shrink-0" />
                  <h3 className="text-white font-serif font-bold text-xs uppercase tracking-wider">IP Blokni Yechish Terminali</h3>
                </div>
                <p className="text-[11px] text-white/50 mt-1 mb-3 italic leading-relaxed">
                  Ro&apos;yxatdan o&apos;tishda ketma-ket 3 marta xato kiritish natijasida bloklangan tarmoq IP manzillarini ozod qilish.
                </p>

                <div className="flex gap-2 max-w-sm mt-auto">
                  <input 
                    type="text" 
                    placeholder="Masalan: 127.0.0.1" 
                    className="bg-[#140205] border border-[#D4A017]/25 rounded-lg px-3 py-1.5 text-xs text-white outline-none w-full font-mono"
                    onKeyDown={async (e) => {
                      if (e.key === 'Enter') {
                        const ip = (e.target as HTMLInputElement).value.trim();
                        if (ip) {
                          const res = await fetch('/api/admin/unblock-ip?adminKey=S4kQ3md', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json', 'x-admin-key': 'S4kQ3md' },
                            body: JSON.stringify({ ip })
                          });
                          if (res.ok) {
                            alert(`IP ${ip} muvaffaqiyatli blokdan chiqarildi!`);
                            (e.target as HTMLInputElement).value = '';
                            fetchAdminData();
                          } else {
                            alert('IP manzil qora ro\'yxatdan topilmadi.');
                          }
                        }
                      }
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 4. ROOMS TAB */}
        {activeTab === 'rooms' && (
          <div className="space-y-6 animate-fade-in text-xs md:text-sm">
            <h2 className="text-xl font-serif text-white font-bold border-b border-[#D4A017]/20 pb-2">Kabinalar va Xonalar Sozlamalari (VIP)</h2>
            
            {/* Rooms editor grid */}
            <div className="space-y-4">
              <h3 className="text-[#D4A017] font-serif font-bold text-sm">Bor xonalarni tahrirlash</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {roomsList.map((room, idx) => (
                  <div key={room.id} className="bg-[#2D060B]/50 border border-[#D4A017]/25 rounded-2xl p-4.5 space-y-3 shadow-lg">
                    <div className="flex justify-between items-center border-b border-[#D4A017]/15 pb-2">
                      <span className="font-serif font-bold text-white text-sm">{room.name} (ID: {room.id})</span>
                      <div className="flex items-center space-x-2">
                        <input 
                          type="checkbox" 
                          id={`active-${room.id}`}
                          checked={room.isActive !== false} 
                          onChange={(e) => {
                            const copy = [...roomsList];
                            copy[idx].isActive = e.target.checked;
                            setRoomsList(copy);
                          }}
                          className="rounded text-[#D4A017] focus:ring-[#D4A017]"
                        />
                        <label htmlFor={`active-${room.id}`} className="text-white/60 text-xs font-serif cursor-pointer">Faol (Active)</label>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div>
                        <label className="block text-white/50 mb-1">Xona nomi</label>
                        <input 
                          type="text" 
                          value={room.name} 
                          onChange={(e) => {
                            const copy = [...roomsList];
                            copy[idx].name = e.target.value;
                            setRoomsList(copy);
                          }}
                          className="w-full bg-[#140205] border border-white/10 rounded-lg p-2 text-white font-serif"
                        />
                      </div>
                      <div>
                        <label className="block text-white/50 mb-1">Sig&apos;imi (Masalan: 4 yoki 10+)</label>
                        <input 
                          type="text" 
                          value={room.capacity} 
                          onChange={(e) => {
                            const copy = [...roomsList];
                            copy[idx].capacity = e.target.value;
                            setRoomsList(copy);
                          }}
                          className="w-full bg-[#140205] border border-white/10 rounded-lg p-2 text-white font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-white/50 mb-1">Narxi (Slot / soat uchun)</label>
                        <input 
                          type="number" 
                          value={room.price} 
                          onChange={(e) => {
                            const copy = [...roomsList];
                            copy[idx].price = Number(e.target.value);
                            setRoomsList(copy);
                          }}
                          className="w-full bg-[#140205] border border-white/10 rounded-lg p-2 text-white font-mono text-[#D4A017]"
                        />
                      </div>
                      <div>
                        <label className="block text-white/50 mb-1">Parallaks VIP Orqa Fon Rasmi (URL)</label>
                        <input 
                          type="text" 
                          value={room.bgImage || ''} 
                          onChange={(e) => {
                            const copy = [...roomsList];
                            copy[idx].bgImage = e.target.value;
                            setRoomsList(copy);
                          }}
                          className="w-full bg-[#140205] border border-white/10 rounded-lg p-1.5 text-white text-[10px]"
                        />
                      </div>
                    </div>

                    {room.bgImage && (
                      <div className="relative rounded-lg overflow-hidden h-14 border border-[#D4A017]/25 bg-black/40">
                        <img src={room.bgImage} className="w-full h-full object-cover opacity-60 pointer-events-none" alt="" referrerPolicy="no-referrer" />
                        <span className="absolute inset-0 flex items-center justify-center text-[10px] uppercase font-mono tracking-widest text-[#D4A017] font-semibold bg-black/30">Orqa fon namunasi</span>
                      </div>
                    )}

                    <div className="flex gap-2 justify-end pt-1">
                      <AudioButton variant="danger" onClick={() => {
                        if (confirm('Ushbu xonani o\'chirishga ishonchingiz komilmi?')) {
                          const filtered = roomsList.filter(r => r.id !== room.id);
                          handleSaveRooms(filtered);
                        }
                      }} className="py-1 px-3 text-xs cursor-pointer">
                        O&apos;chirish
                      </AudioButton>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex justify-end pt-2">
                <AudioButton variant="gold" onClick={() => handleSaveRooms(roomsList)} className="px-8 py-2.5 font-bold cursor-pointer shadow-lg font-serif uppercase tracking-wider text-xs">
                  Xona o&apos;zgarishlarini Saqlash
                </AudioButton>
              </div>
            </div>

            {/* Create dynamic room */}
            <div className="bg-[#2D060B]/50 border border-[#D4A017]/25 rounded-2xl p-5 space-y-4 shadow-xl">
              <h3 className="text-[#D4A017] font-serif font-bold text-sm">Yangi VIP Xona / Kabina Yaratish</h3>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-xs">
                <div>
                  <label className="block text-white/50 mb-1">Xona nomi *</label>
                  <input type="text" placeholder="Cabin 5 - Elegant"
                    value={newRoomName} onChange={e => setNewRoomName(e.target.value)}
                    className="w-full bg-[#140205] border border-white/10 rounded-lg p-2.5 text-white font-serif" />
                </div>
                <div>
                  <label className="block text-white/50 mb-1">Sig'imi (masalan: 6 yoki 12+)</label>
                  <input type="text" placeholder="6 kishilik"
                    value={newRoomCapacity} onChange={e => setNewRoomCapacity(e.target.value)}
                    className="w-full bg-[#140205] border border-white/10 rounded-lg p-2.5 text-white" />
                </div>
                <div>
                  <label className="block text-white/50 mb-1">Soatiga narx (UZS) *</label>
                  <input type="number" placeholder="60000"
                    value={newRoomPrice} onChange={e => setNewRoomPrice(Number(e.target.value))}
                    className="w-full bg-[#140205] border border-white/10 rounded-lg p-2.5 text-white font-mono text-[#D4A017] font-bold" />
                </div>
                <div className="sm:col-span-2 md:col-span-3">
                  <label className="block text-white/50 mb-1">Rasm galereyasi (galereyadan bir nechta tanlash mumkin)</label>
                  <input type="file" accept="image/*" multiple
                    onChange={e => {
                      const files = Array.from(e.target.files || []);
                      if (!files.length) return;
                      const readers = files.map(f => new Promise<string>(res => {
                        const r = new FileReader();
                        r.onloadend = () => res(r.result as string);
                        r.readAsDataURL(f);
                      }));
                      Promise.all(readers).then(arr => {
                        const existing = (newRoomBg ? newRoomBg.split('|||').filter(Boolean) : []);
                        setNewRoomBg([...existing, ...arr].join('|||'));
                      });
                    }}
                    className="w-full bg-[#140205] border border-white/10 rounded-lg p-2 text-white text-xs file:mr-3 file:py-1 file:px-3 file:rounded file:border-0 file:bg-[#D4A017] file:text-[#2D060B] file:font-bold" />
                  {newRoomBg && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {newRoomBg.split('|||').filter(Boolean).map((src, i) => (
                        <div key={i} className="relative">
                          <img src={src} className="h-14 w-14 object-cover rounded border border-[#D4A017]/40" />
                          <button type="button" onClick={() => {
                            const arr = newRoomBg.split('|||').filter(Boolean).filter((_, k) => k !== i);
                            setNewRoomBg(arr.join('|||'));
                          }} className="absolute -top-1 -right-1 bg-red-600 text-white text-[9px] rounded-full w-4 h-4 leading-none">×</button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex items-end md:col-span-3">
                  <AudioButton variant="gold" onClick={() => {
                    if (!newRoomName || !newRoomPrice) {
                      alert("Xona nomi va narxi shart!");
                      return;
                    }
                    const slug = 'cabin_' + Date.now().toString(36);
                    const imgs = (newRoomBg || '').split('|||').filter(Boolean);
                    const updated = [...roomsList, {
                      id: slug,
                      name: newRoomName.trim(),
                      capacity: newRoomCapacity,
                      price: Number(newRoomPrice),
                      bgImage: imgs[0] || 'https://images.unsplash.com/photo-1544025162-d76694265947?q=80&w=800&auto=format&fit=crop',
                      images: imgs,
                      isActive: true
                    }];
                    handleSaveRooms(updated);
                    setNewRoomName(''); setNewRoomCapacity('4'); setNewRoomPrice(50000); setNewRoomBg('');
                  }} className="w-full py-2.5 font-bold cursor-pointer font-serif">
                    Xonani Qo'shish
                  </AudioButton>
                </div>
              </div>

            </div>
          </div>
        )}

        {/* 5. MENU TAB */}
        {activeTab === 'menu' && (
          <div className="space-y-6 animate-fade-in">
            <h2 className="text-xl font-serif text-white font-bold border-b border-[#D4A017]/20 pb-2">Raqamli Menyu Tahrirlovchisi</h2>

            {/* List current compiled items and categories */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              <div className="bg-[#2D060B]/50 border border-[#D4A017]/15 rounded-xl p-4 md:col-span-2 space-y-4 h-[550px] flex flex-col">
                <h3 className="text-white font-serif font-bold text-sm">Restoran Faol Taomlar Ro&apos;yxati</h3>
                
                <div className="overflow-y-auto flex-1 space-y-2 pr-1">
                  {menuItemsList.map(item => (
                    <div key={item.id} className="p-3.5 bg-black/40 rounded-xl border border-white/5 space-y-2 text-xs">
                      {editingItemId === item.id ? (
                        <div className="space-y-2.5 p-2 bg-[#6D0F1B]/20 rounded-lg border border-[#D4A017]/25">
                          <h4 className="text-[#D4A017] font-bold font-serif">Taomni Tahrirlash</h4>
                          
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <div>
                              <label className="text-[10px] text-white/50 block">Nomi (UZ)</label>
                              <input 
                                type="text" 
                                value={editItemNameUZ} 
                                onChange={e => setEditItemNameUZ(e.target.value)}
                                className="w-full bg-[#140205] border border-white/10 rounded px-2 py-1 text-white font-serif"
                              />
                            </div>
                            <div>
                              <label className="text-[10px] text-white/50 block">Nomi (RU)</label>
                              <input 
                                type="text" 
                                value={editItemNameRU} 
                                onChange={e => setEditItemNameRU(e.target.value)}
                                className="w-full bg-[#140205] border border-white/10 rounded px-2 py-1 text-white"
                              />
                            </div>
                            <div>
                              <label className="text-[10px] text-white/50 block">Nomi (EN)</label>
                              <input 
                                type="text" 
                                value={editItemNameEN} 
                                onChange={e => setEditItemNameEN(e.target.value)}
                                className="w-full bg-[#140205] border border-white/10 rounded px-2 py-1 text-white"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <div>
                              <label className="text-[10px] text-white/50 block">Narxi (UZS)</label>
                              <input 
                                type="number" 
                                value={editItemPrice} 
                                onChange={e => setEditItemPrice(Number(e.target.value))}
                                className="w-full bg-[#140205] border border-white/10 rounded px-2 py-1 text-[#D4A017] font-mono font-bold"
                              />
                            </div>
                            <div>
                              <label className="text-[10px] text-white/50 block">Kategoriya</label>
                              <select 
                                value={editItemCat} 
                                onChange={e => setEditItemCat(e.target.value)}
                                className="w-full bg-[#140205] border border-white/10 rounded px-2 py-1 text-white"
                              >
                                <option value="Main">Asosiy Taomlar</option>
                                <option value="Salad">Salat va Gazaklar</option>
                                <option value="Drink">Ichimliklar</option>
                                <option value="Dessert">Desertlar</option>
                              </select>
                            </div>
                            <div>
                              <label className="text-[10px] text-white/50 block">Rasm manzili (URL)</label>
                              <input 
                                type="text" 
                                value={editItemImage} 
                                onChange={e => setEditItemImage(e.target.value)}
                                className="w-full bg-[#140205] border border-white/10 rounded px-2 py-1 text-white text-[10px]"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-1 gap-2">
                            <div>
                              <label className="text-[10px] text-white/50 block">Tavsifi (UZ)</label>
                              <input 
                                type="text" 
                                value={editItemDescUZ} 
                                onChange={e => setEditItemDescUZ(e.target.value)}
                                className="w-full bg-[#140205] border border-white/10 rounded px-2 py-1 text-white text-[10px]"
                              />
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <label className="text-[10px] text-white/50 block">Tavsifi (RU)</label>
                                <input 
                                  type="text" 
                                  value={editItemDescRU} 
                                  onChange={e => setEditItemDescRU(e.target.value)}
                                  className="w-full bg-[#140205] border border-white/10 rounded px-2 py-1 text-white text-[10px]"
                                />
                              </div>
                              <div>
                                <label className="text-[10px] text-white/50 block">Tavsifi (EN)</label>
                                <input 
                                  type="text" 
                                  value={editItemDescEN} 
                                  onChange={e => setEditItemDescEN(e.target.value)}
                                  className="w-full bg-[#140205] border border-white/10 rounded px-2 py-1 text-white text-[10px]"
                                />
                              </div>
                            </div>
                          </div>

                          <div className="flex justify-between items-center pt-1 border-t border-[#D4A017]/10">
                            <label className="flex items-center space-x-1.5 text-[10px] text-white/70">
                              <input 
                                type="checkbox" 
                                checked={editItemVisible !== false} 
                                onChange={e => setEditItemVisible(e.target.checked)}
                                className="rounded text-[#D4A017] focus:ring-[#D4A017]"
                              />
                              <span>Menyuda ko&apos;rsatilsin (Visible)</span>
                            </label>

                            <div className="flex space-x-1">
                              <AudioButton 
                                variant="gold" 
                                onClick={() => handleUpdateMenuItem({
                                  id: item.id,
                                  name: { uz: editItemNameUZ, ru: editItemNameRU, en: editItemNameEN },
                                  description: { uz: editItemDescUZ, ru: editItemDescRU, en: editItemDescEN },
                                  price: editItemPrice,
                                  category: editItemCat,
                                  image: editItemImage,
                                  visible: editItemVisible
                                })} 
                                className="px-2 py-1 text-[10px] cursor-pointer"
                              >
                                Saqlash
                              </AudioButton>
                              <AudioButton variant="danger" onClick={() => setEditingItemId(null)} className="px-2 py-1 text-[10px] cursor-pointer">
                                Bekor Qilish
                              </AudioButton>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="flex justify-between items-center">
                          <div className="space-y-1">
                            <div className="flex items-center space-x-2">
                              <span className="px-1.5 py-0.5 bg-[#6D0F1B] rounded text-[9px] text-[#D4A017] uppercase font-bold font-mono">{item.category}</span>
                              <span className="font-serif font-bold text-white text-sm">{item.name.uz}</span>
                              {item.visible === false && (
                                <span className="bg-red-950 text-red-500 text-[8px] font-mono px-1 rounded uppercase font-bold">Yashirilgan</span>
                              )}
                            </div>
                            <p className="text-white/50 text-[10px] leading-relaxed dark-italic">{item.description.uz}</p>
                            <p className="font-mono text-[#D4A017] font-semibold">{(item.price || 0).toLocaleString()} UZS</p>
                          </div>
                          
                          <div className="flex items-center space-x-1.5 shrink-0">
                            <AudioButton 
                              variant="none" 
                              onClick={() => {
                                setEditingItemId(item.id);
                                setEditItemNameUZ(item.name.uz);
                                setEditItemNameRU(item.name.ru || item.name.uz);
                                setEditItemNameEN(item.name.en || '');
                                setEditItemPrice(item.price || 0);
                                setEditItemDescUZ(item.description.uz || '');
                                setEditItemDescRU(item.description.ru || '');
                                setEditItemDescEN(item.description.en || '');
                                setEditItemCat(item.category || 'Main');
                                setEditItemImage(item.image || '');
                                setEditItemVisible(item.visible !== false);
                              }} 
                              className="bg-yellow-950/40 border border-[#D4A017]/30 text-[#D4A017] p-2 rounded-lg hover:bg-yellow-950/60 transition-colors cursor-pointer text-xs font-serif"
                            >
                              Tahrirlash
                            </AudioButton>
                            <AudioButton 
                              variant="none" 
                              onClick={() => handleDeleteMenuItem(item.id)} 
                              className="bg-red-950/40 border border-red-500/20 text-red-400 p-2 rounded-lg hover:bg-red-950 transition-colors cursor-pointer shrink-0"
                            >
                              <Trash2 className="w-4 h-4" />
                            </AudioButton>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                  {menuItemsList.length === 0 && (
                    <p className="text-xs text-white/40 italic">Menyuda taomlar mavjud emas.</p>
                  )}
                </div>
              </div>

              {/* Add menu item form */}
              <div className="bg-[#2D060B]/60 border border-[#D4A017]/25 rounded-xl p-4.5 space-y-4 text-xs h-[550px] overflow-y-auto">
                <h3 className="text-[#D4A017] font-serif font-bold text-sm">Yangi Taom Qo&apos;shish</h3>
                
                <div className="space-y-3">
                  <div>
                    <label className="block text-white/50 mb-1">Kategoriya</label>
                    <select 
                      value={newCat}
                      onChange={e => setNewCat(e.target.value)}
                      className="w-full bg-[#140205] border border-white/15 rounded-lg p-2 text-white outline-none"
                    >
                      <option value="Main">Asosiy Taomlar</option>
                      <option value="Salad">Salat va Gazaklar</option>
                      <option value="Drink">Ichimliklar</option>
                      <option value="Dessert">Desertlar</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-white/50 mb-1">Taom nomi (O&apos;zbekcha) *</label>
                    <input 
                      type="text"
                      value={newItemNameUZ}
                      onChange={e => setNewItemNameUZ(e.target.value)}
                      placeholder="To'y Oshi"
                      className="w-full bg-[#140205] border border-white/15 rounded-lg p-2 text-white outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-white/50 mb-1">Taom nomi (Ruscha)</label>
                    <input 
                      type="text"
                      value={newItemNameRU}
                      onChange={e => setNewItemNameRU(e.target.value)}
                      placeholder="Плов Свадебный"
                      className="w-full bg-[#140205] border border-white/15 rounded-lg p-2 text-white outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-white/50 mb-1">Taom nomi (Inglizcha) *</label>
                    <input 
                      type="text"
                      value={newItemNameEN}
                      onChange={e => setNewItemNameEN(e.target.value)}
                      placeholder="Wedding Plov"
                      className="w-full bg-[#140205] border border-white/15 rounded-lg p-2 text-white outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-white/50 mb-1">Narxi (UZS) *</label>
                    <input 
                      type="number"
                      value={newItemPrice}
                      onChange={e => setNewItemPrice(Number(e.target.value))}
                      className="w-full bg-[#140205] border border-white/15 rounded-lg p-2 text-white outline-none font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-white/50 mb-1">Tavsifi (O&apos;zbekcha)</label>
                    <textarea 
                      value={newItemDescUZ}
                      onChange={e => setNewItemDescUZ(e.target.value)}
                      placeholder="Lahm go'sht bilan tayyorlangan..."
                      className="w-full h-16 bg-[#140205] border border-white/15 rounded-lg p-2 text-white outline-none resize-none"
                    />
                  </div>

                  <div>
                    <label className="block text-white/50 mb-1">Tavsifi (Ru / En)</label>
                    <input 
                      type="text"
                      value={newItemDescRU}
                      onChange={e => setNewItemDescRU(e.target.value)}
                      placeholder="RUS Tavsifi..."
                      className="w-full bg-[#140205] border border-white/15 rounded-lg p-2 text-white outline-none mb-1"
                    />
                    <input 
                      type="text"
                      value={newItemDescEN}
                      onChange={e => setNewItemDescEN(e.target.value)}
                      placeholder="ENG Description..."
                      className="w-full bg-[#140205] border border-white/15 rounded-lg p-2 text-white outline-none"
                    />
                  </div>

                  <AudioButton variant="gold" onClick={handleAddNewMenuItem} className="w-full py-2 cursor-pointer font-serif font-bold">
                    Taomni Qo&apos;shish
                  </AudioButton>
                </div>
              </div>

            </div>
          </div>
        )}

        {/* Telegram tab removed per requirements */}


        {/* 7. SETTINGS & PROMOS TAB */}
        {activeTab === 'settings' && (
          <div className="space-y-6 animate-fade-in text-xs md:text-sm">
            <h2 className="text-xl font-serif text-white font-bold border-b border-[#D4A017]/20 pb-2">Tizim Sozlamalari & Promokodlar</h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* UI Options Panel */}
              <div className="bg-[#2D060B]/50 border border-[#D4A017]/25 rounded-2xl p-5 space-y-4">
                <h3 className="text-[#D4A017] font-serif font-bold text-sm">Visual & Audio Sozlamalar</h3>

                <div className="space-y-3.5 pt-1 text-xs">
                  <div className="flex justify-between items-center bg-black/30 p-2.5 rounded-lg border border-white/5">
                    <div>
                      <span className="text-white font-semibold font-serif block">Animatsiyalarni faollashtirish</span>
                      <span className="text-[10px] text-white/40">Saytdagi barcha oqim va animatsiyalarni yoqish</span>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input 
                        type="checkbox" 
                        checked={config.animationsEnabled !== false} 
                        onChange={e => handleSaveSystemSettings({ animationsEnabled: e.target.checked })}
                        className="rounded text-[#D4A017] focus:ring-[#D4A017]"
                      />
                    </label>
                  </div>

                  <div className="flex justify-between items-center bg-black/30 p-2.5 rounded-lg border border-white/5">
                    <div>
                      <span className="text-white font-semibold font-serif block">Musiqa va tovushlar</span>
                      <span className="text-[10px] text-white/40">Fonda muloyim asbob chalish va audio tugmalarni faollashtirish</span>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input 
                        type="checkbox" 
                        checked={config.bMusicEnabled !== false} 
                        onChange={e => handleSaveSystemSettings({ bMusicEnabled: e.target.checked })}
                        className="rounded text-[#D4A017] focus:ring-[#D4A017]"
                      />
                    </label>
                  </div>

                  <div className="flex justify-between items-center bg-black/30 p-2.5 rounded-lg border border-white/5">
                    <div>
                      <span className="text-white font-semibold font-serif block">Tezkor Push Bildirishnomalar</span>
                      <span className="text-[10px] text-white/40">Bron holati tahrirlanganda audio-vizual ogohlantirish berish</span>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input 
                        type="checkbox" 
                        checked={config.notificationsEnabled !== false} 
                        onChange={e => handleSaveSystemSettings({ notificationsEnabled: e.target.checked })}
                        className="rounded text-[#D4A017] focus:ring-[#D4A017]"
                      />
                    </label>
                  </div>

                  <div className="bg-black/30 p-2.5 rounded-lg border border-white/5 space-y-2">
                    <div>
                      <span className="text-white font-semibold font-serif block">Neon Glow Yorqinlik Intensivligi</span>
                      <span className="text-[10px] text-white/40">VIP dark luxury interfeys neonlarining taralish darajasi</span>
                    </div>
                    <select 
                      value={config.themeIntensity || 'radiant'}
                      onChange={e => handleSaveSystemSettings({ themeIntensity: e.target.value })}
                      className="w-full bg-[#140205] border border-[#D4A017]/20 rounded p-2 text-white outline-none"
                    >
                      <option value="soft">Yumshoq (Soft Glow)</option>
                      <option value="radiant">O&apos;rtacha (Radiant Neon)</option>
                      <option value="hyper">Maksimal (Hyper VIP Glow)</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Promo and Discount Settings */}
              <div className="bg-[#2D060B]/50 border border-[#D4A017]/25 rounded-2xl p-5 space-y-4">
                <h3 className="text-[#D4A017] font-serif font-bold text-sm">Aksiya va Mavsumiy Sozlamalar</h3>

                <div className="space-y-4 text-xs">
                  <div className="bg-black/30 p-2.5 rounded-lg border border-white/5 space-y-2">
                    <div>
                      <span className="text-white font-semibold font-serif block">Mavsumiy Bronlash Tarif Koeffitsiyentlari</span>
                      <span className="text-[10px] text-white/40">Mavsumga qarab narxlarning avtomatik o&apos;zgarishi (Summer: +15%, Ramadan: -20%)</span>
                    </div>
                    <select 
                      value={config.seasonalPricing || 'normal'}
                      onChange={e => handleSavePromos(promosList, e.target.value)}
                      className="w-full bg-[#140205] border border-[#D4A017]/20 rounded p-2 text-white outline-none"
                    >
                      <option value="normal">Standart (Koeffitsiyent x1.0)</option>
                      <option value="summer">Yozgi mavsum (Summer: +15% narxlanish)</option>
                      <option value="winter">Qishki mavsum (Winter: +10% maxsus isitish)</option>
                      <option value="ramadan">Ramazon oyi yorugliklari (Ramadan: -20% xayriya chegirmalari)</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <span className="text-white font-semibold font-serif block">Promokodlar va Chegirmalar Ro&apos;yxati</span>
                    
                    <div className="max-h-28 overflow-y-auto space-y-1.5 pr-1 bg-black/40 p-2 rounded-lg border border-white/5">
                      {promosList.map((promo, idx) => (
                        <div key={idx} className="flex justify-between items-center text-[11px] bg-white/5 px-2 py-1 rounded">
                          <span className="font-mono font-bold text-white uppercase">{promo.code} (-{promo.discount}%)</span>
                          <AudioButton variant="danger" onClick={() => {
                            const copy = promosList.filter((_, pIdx) => pIdx !== idx);
                            handleSavePromos(copy);
                          }} className="py-0.5 px-2 text-[9px] shrink-0 cursor-pointer">
                            O&apos;chirish
                          </AudioButton>
                        </div>
                      ))}
                      {promosList.length === 0 && (
                        <p className="text-[10px] text-white/40 italic">Hozirda hech qanday promokod kiritilmagan.</p>
                      )}
                    </div>

                    <div className="flex gap-2 pt-1">
                      <input 
                        type="text" 
                        placeholder="KOD: Masalan VIP30" 
                        value={newPromoCode}
                        onChange={e => setNewPromoCode(e.target.value)}
                        className="bg-[#140205] border border-white/10 rounded px-2 py-1.5 text-xs text-white uppercase font-mono w-full outline-none focus:border-[#D4A017]"
                      />
                      <input 
                        type="number" 
                        placeholder="%" 
                        value={newPromoDiscount}
                        onChange={e => setNewPromoDiscount(Number(e.target.value))}
                        className="bg-[#140205] border border-white/10 rounded px-2 py-1.5 text-xs text-[#D4A017] font-mono w-16 outline-none"
                        max="100"
                        min="1"
                      />
                      <AudioButton variant="gold" onClick={() => {
                        if (!newPromoCode.trim()) return;
                        const codeUpper = newPromoCode.trim().toUpperCase();
                        const updated = [...promosList, { code: codeUpper, discount: Math.min(100, Math.max(1, newPromoDiscount)), isActive: true }];
                        handleSavePromos(updated);
                        setNewPromoCode('');
                        setNewPromoDiscount(10);
                      }} className="py-1 px-3 text-[10px] shrink-0 font-bold font-serif cursor-pointer">
                        Qo&apos;shish
                      </AudioButton>
                    </div>
                  </div>
                </div>
              </div>

            </div>
          </div>
        )}

      </div>
    </div>
  );
}
