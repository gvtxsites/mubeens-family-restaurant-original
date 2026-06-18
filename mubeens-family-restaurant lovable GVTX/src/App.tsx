import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Language, User, Booking, MenuItem } from './types';
import { translations } from './translation';
import { playCinematicSwell, playSoftChime } from './audio';
import MubeensLogo from './components/MubeensLogo';
import AudioButton from './components/AudioButton';
import BookPage from './components/BookPage';
import AdminPanel from './components/AdminPanel';
import { 
  Languages, LogOut, Calendar, BookOpen, Trophy, UserCircle, 
  Clock, ShieldAlert, ListFilter, Play, Camera, Image, CheckCircle, 
  XCircle, ChevronRight, Users, PartyPopper 
} from 'lucide-react';

export default function App() {
  const [lang, setLang] = useState<Language>('uz');
  const [activeUser, setActiveUser] = useState<User | null>(() => {
    try {
      const raw = typeof window !== 'undefined' ? localStorage.getItem('mubeens_active_user') : null;
      return raw ? (JSON.parse(raw) as User) : null;
    } catch { return null; }
  });
  const [blocked, setBlocked] = useState(false);
  const [loading, setLoading] = useState(false);

  // App sequence state
  const [showIntro, setShowIntro] = useState(true);
  const [isRegistered, setIsRegistered] = useState<boolean>(!!activeUser);

  // Registration form state
  const [fName, setFName] = useState('');
  const [lName, setLName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [telegram, setTelegram] = useState('');
  const [regErrors, setRegErrors] = useState<string[]>([]);
  const [attempts, setAttempts] = useState(3);

  // Secret 3-click + password gate for Admin entry.
  // Code: "S4kQ3md" — never displayed in UI.
  const [adminClicks, setAdminClicks] = useState(0);
  const [lastClickTime, setLastClickTime] = useState(0);

  const handleBrandClick = () => {
    playSoftChime();
    const now = Date.now();
    // Allow up to 1200ms between clicks (intentional 3-tap, not a fast double-tap)
    const fresh = now - lastClickTime > 1200;
    const nextClicks = fresh ? 1 : adminClicks + 1;
    setLastClickTime(now);
    if (nextClicks >= 3) {
      setAdminClicks(0);
      const code = window.prompt('');
      if (code === 'S4kQ3md') {
        setCurrentTab('admin' as any);
      }
    } else {
      setAdminClicks(nextClicks);
    }
  };


  // Dashboard active view state. 'home' = landing with selection buttons.
  const [currentTab, setCurrentTab] = useState<'home' | 'cabins' | 'menu' | 'leaderboard' | 'profile'>('home');

  // Real-time server state
  const [rooms, setRooms] = useState<any[]>([]);
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);

  // Cabin detail modal state (price/capacity/schedule/photos preview)
  const [detailRoom, setDetailRoom] = useState<any | null>(null);
  const [detailImgIdx, setDetailImgIdx] = useState(0);

  // Selected Booking form state — admin/user can freely type any HH:MM range
  const [selectedRoom, setSelectedRoom] = useState<any | null>(null);
  const [bookDate, setBookDate] = useState(new Date().toISOString().split('T')[0]);
  const [bookStart, setBookStart] = useState('18:00');
  const [bookEnd, setBookEnd] = useState('20:00');
  const [bookGuests, setBookGuests] = useState(2);
  const [hasBirthday, setHasBirthday] = useState(false);
  const [bdayMusic, setBdayMusic] = useState('Classic Welcome Waltz');
  const [bdayInstruct, setBdayInstruct] = useState('');
  const [facePhoto, setFacePhoto] = useState<string | null>(null);
  const [showSuccessCard, setShowSuccessCard] = useState<string | null>(null); // holds generated booking code

  // Persist active user to localStorage so the device "remembers" the account forever.
  useEffect(() => {
    try {
      if (activeUser) {
        localStorage.setItem('mubeens_active_user', JSON.stringify(activeUser));
      }
    } catch {}
  }, [activeUser]);


  // Live Camera states
  const [isCameraActive, setIsCameraActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const t = translations[lang];

  // Fast interval synchronization for real-time occupancy updates
  useEffect(() => {
    // Initial fetch
    syncState();
    checkBlockedIP();

    const interval = setInterval(() => {
      syncState();
    }, 5500);

    return () => clearInterval(interval);
  }, []);

  const checkBlockedIP = async () => {
    try {
      const res = await fetch('/api/auth/check-ip');
      const data = await res.json();
      if (data.blocked) {
        setBlocked(true);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const syncState = async () => {
    try {
      const res = await fetch('/api/db-state');
      if (res.ok) {
        const data = await res.json();
        setRooms(data.rooms || []);
        setMenu(data.menu || []);
        setBookings(data.bookings || []);
      }

      // Live verification of block state with server
      if (activeUser) {
        const statusRes = await fetch(`/api/auth/check-status?userId=${activeUser.id}`);
        if (statusRes.ok) {
          const statusData = await statusRes.json();
          if (statusData.isBlocked) {
            setBlocked(true);
            setActiveUser(prev => prev ? { ...prev, isBlocked: true } : null);
          } else if (statusData.isDeleted) {
            setActiveUser(null);
            setIsRegistered(false);
          } else {
            setActiveUser(statusData.user);
          }
        }
      }
    } catch (e) {
      console.error('State sync failed:', e);
    }
  };

  // Intro welcome fade controller
  const handleEnterPlatform = () => {
    playCinematicSwell();
    setShowIntro(false);
  };

  // Register Guest
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setRegErrors([]);

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName: fName,
          lastName: lName,
          phone,
          email,
          telegram
        })
      });

      const data = await res.json();

      if (res.ok) {
        setActiveUser(data.user);
        setIsRegistered(true);
      } else {
        if (data.blocked) {
          setBlocked(true);
        } else {
          setRegErrors(data.errors || []);
          setAttempts(data.remainingAttempts ?? 3);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Edit / update details
  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeUser) return;
    try {
      const res = await fetch('/api/auth/edit-profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: activeUser.id,
          firstName: activeUser.firstName,
          lastName: activeUser.lastName,
          email: activeUser.email,
          telegram: activeUser.telegram
        })
      });
      if (res.ok) {
        const data = await res.json();
        setActiveUser(data.user);
        alert(t.successSave);
      } else {
        const errData = await res.json();
        if (errData.error === 'invalidTelegram') {
          alert(t.invalidTelegram);
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Soft accounts removal
  const handleDeleteAccount = async () => {
    if (!activeUser) return;
    if (!window.confirm(t.deleteAsk)) return;

    try {
      const res = await fetch('/api/auth/delete-account', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: activeUser.id })
      });
      if (res.ok) {
        setActiveUser(null);
        setIsRegistered(false);
        // Clear inputs
        setFName('');
        setLName('');
        setPhone('');
        setEmail('');
        setTelegram('');
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Submit Reservation
  const handleAddBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeUser || !selectedRoom) return;

    setLoading(true);
    try {
      const payload = {
        userId: activeUser.id,
        firstName: activeUser.firstName,
        lastName: activeUser.lastName,
        phone: activeUser.phone,
        email: activeUser.email,
        telegram: activeUser.telegram,
        roomId: selectedRoom.id,
        date: bookDate,
        timeRange: `${bookStart} - ${bookEnd}`,
        guests: bookGuests,
        hasBirthday,
        birthdayMusic: hasBirthday ? bdayMusic : undefined,
        birthdayCelebration: hasBirthday ? bdayInstruct : undefined,
        facePhoto: facePhoto || undefined
      };

      const res = await fetch('/api/bookings/book', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        const data = await res.json();
        setShowSuccessCard(data.booking.code);
        setSelectedRoom(null);
        setFacePhoto(null);
        setHasBirthday(false);
        setBdayInstruct('');
        syncState();
      } else {
        const errorData = await res.json();
        alert(errorData.error || "Overlap conflict.");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCancelBooking = async (bookingId: string) => {
    if (!activeUser) return;
    try {
      const res = await fetch('/api/bookings/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: bookingId, userId: activeUser.id })
      });
      if (res.ok) {
        syncState();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Web Camera Control logic
  const startCamera = async () => {
    playSoftChime();
    setIsCameraActive(true);
    setFacePhoto(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { width: 320, height: 240, facingMode: 'user' } 
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error('Camera permissions denied:', err);
      setIsCameraActive(false);
      alert("Camera authorization failed. Please allow device permissions.");
    }
  };

  const captureFrame = () => {
    playSoftChime();
    if (videoRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = 300;
      canvas.height = 225;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
        const url = canvas.toDataURL('image/jpeg');
        setFacePhoto(url);
      }
      stopCamera();
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setIsCameraActive(false);
  };

  const handleGalleryUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    playSoftChime();
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFacePhoto(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Filter schedules belongs to other users
  const isSlotBooked = (roomId: string, date: string, slot: string) => {
    return bookings.some(b => 
      b.roomId === roomId && 
      b.date === date && 
      b.timeRange === slot && 
      b.status !== 'cancelled' &&
      b.status !== 'expired'
    );
  };

  // 1. BLOCKED SCREEN - strict access block
  if (blocked || (activeUser && activeUser.isBlocked)) {
    return (
      <div className="min-h-screen bg-gradient-to-tr from-[#2D060B] via-[#420911] to-[#2D060B] flex items-center justify-center p-6 text-center select-none relative overflow-hidden">
        {/* Immersive Theme Accent Wireframes */}
        <div className="absolute inset-0 pointer-events-none opacity-[0.04]">
          <div className="absolute top-10 left-10 w-40 h-40 border border-[#D4A017] rotate-45"></div>
          <div className="absolute bottom-20 right-20 w-64 h-64 rounded-full border-2 border-[#D4A017]"></div>
          
        </div>

        <div className="bg-[#1A0306]/90 border border-red-500/20 rounded-3xl p-8 max-w-md w-full shadow-[0_10px_40px_rgba(0,0,0,0.8)] relative space-y-6 z-10">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-red-950 p-4 rounded-full border border-red-500 shadow-xl">
            <XCircle className="w-12 h-12 text-white" />
          </div>
          
          <div className="pt-6 space-y-2">
            <h1 className="text-white font-serif font-bold text-2xl tracking-wide uppercase">Access Prohibited</h1>
            <p className="text-red-400 font-sans text-sm font-semibold">{t.blockedMessage}</p>
          </div>

          <p className="text-white/60 text-xs italic leading-relaxed">
            {t.blockedInstruction}
          </p>

          <div className="pt-2">
            <span className="text-[10px] font-mono text-white/30 tracking-widest uppercase">Mubeen&apos;s Royal Security Guard</span>
          </div>
        </div>
      </div>
    );
  }

  // 2. WELCOMING SLIDE INTRO
  if (showIntro) {
    return (
      <div className="min-h-screen bg-gradient-to-tr from-[#2D060B] via-[#420911] to-[#2D060B] flex flex-col items-center justify-center p-6 select-none relative overflow-hidden">
        {/* Immersive Theme Accent Wireframes */}
        <div className="absolute inset-0 pointer-events-none opacity-[0.04]">
          <div className="absolute top-10 left-10 w-40 h-40 border border-[#D4A017] rotate-45"></div>
          <div className="absolute bottom-20 right-20 w-64 h-64 rounded-full border-2 border-[#D4A017]"></div>
          
        </div>

        {/* Soft, beautiful floating branding visual loops in background */}
        <div className="absolute top-[15%] left-[10%] opacity-5 bg-floating-logo-1 pointer-events-none">
          <MubeensLogo size="lg" showText={false} />
        </div>
        <div className="absolute bottom-[15%] right-[10%] opacity-5 bg-floating-logo-2 pointer-events-none">
          <MubeensLogo size="lg" showText={false} />
        </div>

        <div className="relative text-center space-y-8 z-20 max-w-lg">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1.2 }}
          >
            <MubeensLogo size="xl" />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6, duration: 1 }}
            className="space-y-6"
          >
            <div className="h-0.5 bg-gradient-to-r from-transparent via-[#D4A017] to-transparent w-48 mx-auto opacity-60"></div>
            
            <AudioButton 
              variant="gold" 
              onClick={handleEnterPlatform} 
              className="px-8 py-3.5 rounded-full font-serif font-bold text-base shadow-2xl tracking-widest uppercase group flex items-center space-x-2 mx-auto"
            >
              <span>Enter Platform</span>
              <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </AudioButton>
          </motion.div>
        </div>
      </div>
    );
  }

  // 3. SECURE GATED REGISTRATION FORM
  if (!activeUser) {
    return (
      <div className="min-h-screen bg-gradient-to-tr from-[#2D060B] via-[#420911] to-[#2D060B] flex flex-col items-center justify-center p-6 relative overflow-hidden">
        {/* Immersive Theme Accent Wireframes */}
        <div className="absolute inset-0 pointer-events-none opacity-[0.04]">
          <div className="absolute top-10 left-10 w-40 h-40 border border-[#D4A017] rotate-45"></div>
          <div className="absolute bottom-20 right-20 w-64 h-64 rounded-full border-2 border-[#D4A017]"></div>
          
        </div>

        <div className="absolute top-[20%] left-[5%] opacity-[0.03] bg-floating-logo-1 pointer-events-none">
          <MubeensLogo size="lg" showText={false} />
        </div>

        {/* Language changer top head */}
        <div className="absolute top-4 right-4 flex items-center space-x-2 bg-black/40 px-3 py-1.5 rounded-lg border border-white/10 z-30">
          <Languages className="w-4 h-4 text-[#D4A017]" />
          {['uz', 'ru', 'en'].map(l => (
            <button
              key={l}
              onClick={() => { playSoftChime(); setLang(l as Language); }}
              className={`text-xs px-2 py-0.5 rounded font-bold uppercase transition-all shrink-0 cursor-pointer ${
                lang === l ? 'bg-[#D4A017] text-[#6D0F1B]' : 'text-white/60 hover:text-white'
              }`}
            >
              {l}
            </button>
          ))}
        </div>

        <div className="w-full max-w-xl bg-[#1A0306]/90 border border-[#D4A017]/30 rounded-3xl p-6 md:p-10 shadow-[0_15px_50px_rgba(0,0,0,0.8)] space-y-6 z-20">
          <div className="flex flex-col items-center space-y-2">
            <MubeensLogo size="md" showText={false} />
            <h2 className="text-[#D4A017] font-serif font-bold text-xl md:text-2xl mt-2">{t.loginRegisterTitle}</h2>
            <p className="text-white/60 text-xs text-center max-w-md">{t.introText}</p>
          </div>

          <form onSubmit={handleRegister} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-serif text-[#D4A017] mb-1">{t.firstName} *</label>
                <input 
                  type="text" 
                  value={fName}
                  onChange={e => setFName(e.target.value)}
                  className={`w-full bg-[#2D060B]/70 border rounded-xl px-4 py-2.5 text-white placeholder-white/30 focus:outline-none focus:border-[#D4A017] text-sm ${regErrors.includes('name') ? 'border-red-500' : 'border-[#D4A017]/25'}`}
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-serif text-[#D4A017] mb-1">{t.lastName} *</label>
                <input 
                  type="text" 
                  value={lName}
                  onChange={e => setLName(e.target.value)}
                  className={`w-full bg-[#2D060B]/70 border rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-[#D4A017] text-sm ${regErrors.includes('name') ? 'border-red-500' : 'border-[#D4A017]/25'}`}
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-serif text-[#D4A017] mb-1">{t.phone} *</label>
              <input 
                type="text" 
                value={phone}
                onChange={e => setPhone(e.target.value)}
                placeholder="+998901234567"
                className={`w-full bg-[#2D060B]/70 border rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-[#D4A017] text-sm font-mono ${regErrors.includes('phone') ? 'border-red-500' : 'border-[#D4A017]/25'}`}
                required
              />
              {regErrors.includes('phone') && (
                <span className="text-[11px] text-red-400 mt-1 block">{t.invalidPhone}</span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-serif text-[#D4A017] mb-1">{t.email}</label>
                <input 
                  type="email" 
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="name@domain.com"
                  className={`w-full bg-[#2D060B]/70 border rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-[#D4A017] text-sm ${regErrors.includes('email') ? 'border-red-500' : 'border-[#D4A017]/25'}`}
                />
                {regErrors.includes('email') && (
                  <span className="text-[11px] text-red-400 mt-1 block">{t.invalidEmail}</span>
                )}
              </div>

              <div>
                <label className="block text-xs font-serif text-[#D4A017] mb-1">{t.telegram}</label>
                <input 
                  type="text" 
                  value={telegram}
                  onChange={e => setTelegram(e.target.value)}
                  placeholder="username_here"
                  className={`w-full bg-[#2D060B]/70 border rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-[#D4A017] text-sm ${regErrors.includes('telegram') ? 'border-red-500' : 'border-[#D4A017]/25'}`}
                />
                {regErrors.includes('telegram') && (
                  <span className="text-[11px] text-red-400 mt-1 block">{t.invalidTelegram}</span>
                )}
              </div>
            </div>

            {attempts < 3 && attempts > 0 && (
              <div className="bg-red-950/20 border border-red-500/20 p-2.5 rounded-xl text-xs flex items-center space-x-1.5 text-red-400 font-sans justify-center">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>Security Block warning: {attempts} attempts left before auto system lockout.</span>
              </div>
            )}

            <div className="pt-2">
              <AudioButton 
                type="submit" 
                variant="gold"
                disabled={loading}
                className="w-full font-serif font-bold text-center py-3 rounded-xl tracking-wider text-sm mt-2"
              >
                {loading ? t.submitting : t.registerBtn}
              </AudioButton>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // 4. MAIN USER ACCESS PORTAL
  const myActivities = bookings.filter(b => b.userId === activeUser.id);

  return (
    <div className="min-h-screen bg-gradient-to-tr from-[#2D060B] via-[#420911] to-[#2D060B] flex flex-col justify-between text-white relative overflow-hidden">
      
      {/* Immersive animated brand background: floating Mubeen's logo (replaces the old "M" letter) */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-[0.06]">
          <MubeensLogo size="xl" showText={false} animated />
        </div>
        <div className="absolute top-[10%] left-[5%] opacity-[0.04]">
          <MubeensLogo size="lg" showText={false} animated />
        </div>
        <div className="absolute bottom-[8%] right-[6%] opacity-[0.04]">
          <MubeensLogo size="lg" showText={false} animated />
        </div>
      </div>


      
      {/* Upper Navigation bar */}
      <header className="bg-[#6D0F1B] border-b border-[#D4A017]/30 sticky top-0 z-40 backdrop-blur-md shadow-2xl">
        <div className="max-w-7xl mx-auto px-4 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-3">
          
          {/* Brand header (Double/Click tracking for secure admin panels) */}
          <div className="flex items-center space-x-3 cursor-pointer" onClick={handleBrandClick}>
            <MubeensLogo size="sm" showText={false} />
            <div>
              <h1 className="font-serif font-bold text-base md:text-lg text-[#D4A017] uppercase tracking-wider">{t.appName}</h1>
              <span className="text-[10px] uppercase tracking-[0.15em] text-white/70">{t.appSubtitle}</span>
            </div>
          </div>

          {/* Interactive Navigation menu */}
          <nav className="flex flex-wrap items-center justify-center gap-1.5">
            {[
              { id: 'home', icon: PartyPopper, label: 'Bosh sahifa' },
              { id: 'cabins', icon: Calendar, label: t.roomTitle },
              { id: 'menu', icon: BookOpen, label: t.menuTitle },
              { id: 'leaderboard', icon: Trophy, label: t.leaderboardTitle },
              { id: 'profile', icon: UserCircle, label: t.profileTitle }
            ].map(tab => {
              const Icon = tab.icon;
              const isActive = currentTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => { playSoftChime(); setCurrentTab(tab.id as any); }}
                  className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition-all shrink-0 cursor-pointer ${
                    isActive 
                      ? 'bg-[#D4A017] text-[#2D060B] border border-[#D4A017]/80 shadow-[0_0_10px_rgba(212,160,23,0.3)]' 
                      : 'text-white/80 hover:text-[#D4A017] hover:bg-[#6D0F1B]/50'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-[#2D060B]' : 'text-[#D4A017]'}`} />
                  <span className="hidden md:inline">{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Languages and profile commands */}
          <div className="flex items-center space-x-2 bg-black/40 p-1 px-2 rounded-lg border border-white/5 text-xs">
            {['uz', 'ru', 'en'].map(l => (
              <button
                key={l}
                onClick={() => { playSoftChime(); setLang(l as Language); }}
                className={`px-2 py-0.5 rounded font-bold uppercase transition-all cursor-pointer ${
                  lang === l ? 'bg-[#D4A017] text-[#6D0F1B]' : 'text-white/60 hover:text-white'
                }`}
              >
                {l}
              </button>
            ))}
            <div className="h-4 w-[1px] bg-white/15 mx-1"></div>
            <span className="text-[#D4A017] text-[11px] font-semibold ml-1 hidden sm:inline">{activeUser.firstName}</span>
          </div>
        </div>
      </header>

      {/* Primary body view content */}
      <main className="max-w-7xl mx-auto px-4 py-8 flex-1 w-full z-10">
        
        {/* Reservation Success Card Modal popup */}
        {showSuccessCard && (
          <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50 animate-fade-in backdrop-blur-sm">
            <div className="bg-[#1c0306] border-4 border-[#D4A017] rounded-3xl p-6 md:p-8 max-w-md w-full text-center space-y-6 shadow-2xl relative">
              <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-[#D4A017] p-3 rounded-full border border-white/15">
                <CheckCircle className="w-10 h-10 text-[#6D0F1B]" />
              </div>

              <div className="pt-4 space-y-1.5">
                <h3 className="text-white font-serif font-bold text-xl">{t.bookSuccess}</h3>
                <p className="text-[#D4A017] text-xs font-mono tracking-widest uppercase">{t.appName}</p>
              </div>

              <div className="bg-black/40 border border-[#D4A017]/25 p-4 rounded-2xl space-y-1">
                <span className="text-[10px] text-white/50 block font-sans">{t.yourCode}</span>
                <span className="text-2xl font-mono font-bold tracking-[0.2em] text-[#D4A017] block select-all">{showSuccessCard}</span>
              </div>

              <p className="text-white/60 text-[11px] italic leading-relaxed">
                {t.codeWarning}
              </p>

              <AudioButton variant="gold" onClick={() => { playSoftChime(); setShowSuccessCard(null); }} className="w-full font-serif font-bold py-2 shadow-lg">
                Done / Yopish
              </AudioButton>
            </div>
          </div>
        )}

        {/* 0. HOME LANDING — quiet, no auto-show cabins. User picks where to go. */}
        {currentTab === 'home' && (
          <div className="min-h-[60vh] flex flex-col items-center justify-center text-center space-y-10 py-10">
            <MubeensLogo size="xl" showText={false} animated />
            <div className="space-y-2">
              <h1 className="text-[#D4A017] font-serif font-bold text-3xl md:text-4xl tracking-wider uppercase">{t.appName}</h1>
              <p className="text-white/60 text-sm italic">{t.appSubtitle}</p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 max-w-3xl w-full">
              {[
                { id: 'cabins', icon: Calendar, label: t.roomTitle },
                { id: 'menu', icon: BookOpen, label: t.menuTitle },
                { id: 'leaderboard', icon: Trophy, label: t.leaderboardTitle },
                { id: 'profile', icon: UserCircle, label: t.profileTitle }
              ].map(card => {
                const Icon = card.icon;
                return (
                  <button
                    key={card.id}
                    onClick={() => { playSoftChime(); setCurrentTab(card.id as any); }}
                    className="group flex flex-col items-center justify-center gap-3 bg-[#1A0306]/80 hover:bg-[#6D0F1B]/60 border border-[#D4A017]/30 hover:border-[#D4A017] rounded-2xl p-6 transition-all hover:-translate-y-1 shadow-xl"
                  >
                    <Icon className="w-9 h-9 text-[#D4A017] group-hover:scale-110 transition-transform" />
                    <span className="text-white font-serif font-semibold text-sm">{card.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 1. ROOMS / CABINS TAB OVERVIEW */}
        {currentTab === 'cabins' && (
          <div className="space-y-8">
            <div className="text-center space-y-2">
              <h2 className="text-[#D4A017] font-serif font-bold text-2xl md:text-3xl uppercase tracking-wider">{t.roomTitle}</h2>
              <div className="h-0.5 bg-gradient-to-r from-transparent via-[#D4A017] to-transparent w-36 mx-auto opacity-70"></div>
            </div>

            {/* Cabins bento cards grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {rooms.map(room => {
                const todays = bookings.filter(b =>
                  b.roomId === room.id && b.date === bookDate &&
                  b.status !== 'cancelled' && b.status !== 'expired'
                );
                const images: string[] = Array.isArray(room.images) && room.images.length
                  ? room.images
                  : (room.bgImage ? [room.bgImage] : []);
                const isVip = room.id === 'vipCabin';
                return (
                  <div
                    key={room.id}
                    onClick={() => { playSoftChime(); setDetailRoom({ ...room, images }); setDetailImgIdx(0); }}
                    className={`bg-[#1A0306]/95 border p-5 shadow-2xl flex flex-col justify-between min-h-[260px] transition-all group overflow-hidden relative cursor-pointer hover:-translate-y-1 ${
                      isVip
                        ? 'border-2 border-[#D4A017] rounded-2xl bg-gradient-to-r from-[#6D0F1B] to-[#1A0306]'
                        : 'border-[#D4A017]/25 hover:border-[#D4A017] rounded-2xl'
                    }`}
                  >
                    {images[0] && (
                      <img src={images[0]} alt={room.name} className="absolute inset-0 w-full h-full object-cover opacity-30 pointer-events-none" />
                    )}
                    <span className="absolute -top-6 -right-6 text-9xl font-serif text-white/[0.03] select-none pointer-events-none">
                      {room.id === 'vipCabin' ? 'VIP' : room.id.replace('cabin', '')}
                    </span>

                    <div className="space-y-2 z-10">
                      <div className="flex items-center gap-2">
                        <h3 className="font-serif font-bold text-white text-lg group-hover:text-[#D4A017] transition-colors">{room.name}</h3>
                        {isVip && (
                          <span className="text-[9px] bg-[#D4A017] text-[#2D060B] font-bold px-2 py-0.5 rounded tracking-wider">PREMIUM</span>
                        )}
                      </div>
                      <div className="flex items-center space-x-3 text-xs font-sans text-white/80">
                        <span className="bg-black/50 border border-[#D4A017]/20 px-2 py-0.5 rounded flex items-center space-x-1">
                          <Users className="w-3.5 h-3.5 text-[#D4A017]" />
                          <span>{room.capacity}</span>
                        </span>
                        <span className="bg-[#D4A017]/25 text-[#D4A017] border border-[#D4A017]/30 px-2 py-0.5 rounded font-bold font-mono">
                          {room.price.toLocaleString()} UZS / soat
                        </span>
                      </div>
                    </div>

                    <div className="space-y-3 z-10">
                      <div className="text-[11px] text-white/60 flex flex-wrap gap-1 max-h-16 overflow-hidden">
                        <span className="text-white/40 mr-1">Bugun band:</span>
                        {todays.length === 0 && <span className="text-emerald-400">— bo'sh</span>}
                        {todays.slice(0, 4).map(b => (
                          <span key={b.id} className="bg-black/40 px-1.5 py-0.5 rounded font-mono text-[10px] text-[#D4A017] border border-[#D4A017]/20">
                            {b.timeRange}
                          </span>
                        ))}
                        {todays.length > 4 && <span className="text-white/40">+{todays.length - 4}</span>}
                      </div>

                      <AudioButton
                        variant="gold"
                        onClick={(e: any) => { e.stopPropagation(); playSoftChime(); setSelectedRoom(room); }}
                        className="w-full tracking-wider font-serif font-bold text-xs"
                      >
                        {t.bookNow}
                      </AudioButton>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Cabin detail modal: photos slider + schedule */}
            {detailRoom && (
              <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in" onClick={() => setDetailRoom(null)}>
                <div className="bg-[#1A0306] border-2 border-[#D4A017] rounded-3xl p-5 max-w-2xl w-full space-y-4 shadow-2xl" onClick={e => e.stopPropagation()}>
                  <div className="flex justify-between items-center border-b border-[#D4A017]/20 pb-2">
                    <h3 className="font-serif font-bold text-[#D4A017] text-lg">{detailRoom.name}</h3>
                    <button onClick={() => setDetailRoom(null)} className="text-white/60 hover:text-white">
                      <XCircle className="w-6 h-6" />
                    </button>
                  </div>
                  {detailRoom.images?.length > 0 && (
                    <div className="relative">
                      <img src={detailRoom.images[detailImgIdx]} alt="" className="w-full h-72 object-cover rounded-xl" />
                      {detailRoom.images.length > 1 && (
                        <>
                          <button onClick={() => setDetailImgIdx((detailImgIdx - 1 + detailRoom.images.length) % detailRoom.images.length)} className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/60 p-2 rounded-full text-white hover:bg-black/80">
                            <ChevronRight className="w-5 h-5 rotate-180" />
                          </button>
                          <button onClick={() => setDetailImgIdx((detailImgIdx + 1) % detailRoom.images.length)} className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/60 p-2 rounded-full text-white hover:bg-black/80">
                            <ChevronRight className="w-5 h-5" />
                          </button>
                          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1">
                            {detailRoom.images.map((_: any, i: number) => (
                              <span key={i} className={`h-1.5 w-4 rounded-full ${i === detailImgIdx ? 'bg-[#D4A017]' : 'bg-white/30'}`} />
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  )}
                  <div className="flex flex-wrap gap-3 text-xs">
                    <span className="bg-black/40 border border-[#D4A017]/25 px-3 py-1.5 rounded-lg text-white">
                      <span className="text-white/50">Sig'imi:</span> <b>{detailRoom.capacity}</b>
                    </span>
                    <span className="bg-[#D4A017]/20 border border-[#D4A017]/40 px-3 py-1.5 rounded-lg text-[#D4A017] font-mono font-bold">
                      {detailRoom.price.toLocaleString()} UZS / soat
                    </span>
                  </div>
                  {detailRoom.description && (
                    <p className="text-white/75 text-sm leading-relaxed italic border-l-2 border-[#D4A017]/40 pl-3">
                      {detailRoom.description}
                    </p>
                  )}
                  <div>
                    <span className="block text-[#D4A017] text-xs uppercase tracking-widest font-bold mb-1">Band qilingan vaqtlar ({bookDate})</span>
                    <div className="flex flex-wrap gap-2">
                      {bookings.filter(b => b.roomId === detailRoom.id && b.date === bookDate && b.status !== 'cancelled' && b.status !== 'expired').length === 0 && (
                        <span className="text-emerald-400 text-xs">Bu kunda hech qanday band yo'q — hammasi bo'sh.</span>
                      )}
                      {bookings.filter(b => b.roomId === detailRoom.id && b.date === bookDate && b.status !== 'cancelled' && b.status !== 'expired').map(b => (
                        <span key={b.id} className="bg-red-950/40 border border-red-500/30 text-rose-300 font-mono text-xs px-2 py-1 rounded">
                          {b.timeRange}
                        </span>
                      ))}
                    </div>
                  </div>
                  <AudioButton variant="gold" onClick={() => { setSelectedRoom(detailRoom); setDetailRoom(null); }} className="w-full font-serif font-bold py-2">
                    {t.bookNow}
                  </AudioButton>
                </div>
              </div>
            )}


            {/* Selected booking form slide modal inside page */}
            {selectedRoom && (
              <div className="bg-[#1A0306]/95 border-2 border-[#D4A017]/40 rounded-2xl p-6 md:p-8 space-y-6 shadow-[0_15px_45px_rgba(0,0,0,0.8)]">
                <div className="border-b border-[#D4A017]/20 pb-3 flex justify-between items-center">
                  <div>
                    <h3 className="font-serif font-bold text-[#D4A017] text-lg">Booking Form: {selectedRoom.name}</h3>
                    <span className="text-white/50 text-xs">Standard price: {selectedRoom.price.toLocaleString()} UZS per slot</span>
                  </div>
                  <AudioButton variant="none" onClick={() => setSelectedRoom(null)} className="p-1 px-3 bg-red-950 text-red-100 hover:bg-red-900 text-xs rounded-xl font-bold border border-red-500/20 cursor-pointer">
                    Cancel
                  </AudioButton>
                </div>

                <form onSubmit={handleAddBooking} className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs md:text-sm">
                  {/* Left Column: parameters */}
                  <div className="space-y-4">
                    <div>
                      <label className="block text-white/50 mb-1 font-serif">{t.selectDate}</label>
                      <input 
                        type="date"
                        value={bookDate}
                        onChange={e => setBookDate(e.target.value)}
                        className="w-full bg-[#2D060B]/80 border border-[#D4A017]/25 rounded-lg p-2.5 text-white outline-none focus:border-[#D4A017]"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-white/50 mb-1 font-serif">{t.selectTime} (HH:MM)</label>
                      <div className="flex gap-2 items-center">
                        <input
                          type="time"
                          step={60}
                          value={bookStart}
                          onChange={e => setBookStart(e.target.value)}
                          className="flex-1 bg-[#2D060B]/80 border border-[#D4A017]/25 rounded-lg p-2.5 text-white outline-none focus:border-[#D4A017] font-mono"
                          required
                        />
                        <span className="text-white/40 text-xs">—</span>
                        <input
                          type="time"
                          step={60}
                          value={bookEnd}
                          onChange={e => setBookEnd(e.target.value)}
                          className="flex-1 bg-[#2D060B]/80 border border-[#D4A017]/25 rounded-lg p-2.5 text-white outline-none focus:border-[#D4A017] font-mono"
                          required
                        />
                      </div>
                      <p className="text-[10px] text-white/40 mt-1">Daqiqalargacha aniq vaqt kiriting. Masalan 15:02 — 16:48.</p>
                    </div>


                    <div>
                      <label className="block text-white/50 mb-1 font-serif">{t.guestsCount}</label>
                      <input 
                        type="number"
                        min={1}
                        max={selectedRoom.id === 'vipCabin' ? 15 : 4}
                        value={bookGuests}
                        onChange={e => setBookGuests(Number(e.target.value))}
                        className="w-full bg-[#2D060B]/80 border border-[#D4A017]/25 rounded-lg p-2.5 text-white outline-none focus:border-[#D4A017]"
                        required
                      />
                    </div>

                    {/* Birthday spec toggler */}
                    <div className="bg-[#2D060B]/40 border border-[#D4A017]/15 p-4 rounded-xl space-y-3">
                      <div className="flex items-center space-x-2">
                        <input 
                          type="checkbox" 
                          id="bday"
                          checked={hasBirthday}
                          onChange={e => setHasBirthday(e.target.checked)}
                          className="rounded text-[#D4A017] focus:ring-[#D4A017]"
                        />
                        <label htmlFor="bday" className="font-serif font-bold text-[#D4A017] flex items-center space-x-1 cursor-pointer">
                          <PartyPopper className="w-4 h-4" />
                          <span>{t.birthdayToggle}</span>
                        </label>
                      </div>

                      {hasBirthday && (
                        <div className="space-y-3 animate-fade-in text-xs">
                          <div>
                            <label className="block text-white/40 mb-1">Select Greeting Song Track</label>
                            <select 
                              value={bdayMusic}
                              onChange={e => setBdayMusic(e.target.value)}
                              className="w-full bg-[#1A0306] border border-[#D4A017]/20 rounded-lg p-2 text-white"
                            >
                              <option value="Classic Welcome Waltz">Royal Classical Waltz Theme (Mubeen&apos;s Signature)</option>
                              <option value="Upbeat Birthday Jazz">Lively Upbeat Birthday Jazz</option>
                              <option value="National Uzbek Surnay">Surnay Navolari (Milliy Tantana)</option>
                              <option value="Soft Acoustic Guitar">Sunset Soft Acoustic Solo</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-white/40 mb-1">{t.instructions} (Max 1000 chars)</label>
                            <textarea 
                              maxLength={1000}
                              value={bdayInstruct}
                              onChange={e => setBdayInstruct(e.target.value)}
                              rows={3}
                              placeholder="Please present the candle cake after main dish is cleared..."
                              className="w-full bg-[#1A0306] border border-[#D4A017]/20 rounded-lg p-2 text-white"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right Column: Identification Photo */}
                  <div className="space-y-4 flex flex-col justify-between">
                    <div>
                      <span className="block text-white/50 mb-1.5 font-serif">{t.photoMethod}</span>
                      
                      <div className="grid grid-cols-2 gap-2">
                        {/* Live Camera Button */}
                        <AudioButton 
                          type="button" 
                          variant="none" 
                          onClick={startCamera}
                          className="flex flex-col items-center justify-center p-3 border border-[#D4A017]/25 rounded-xl bg-[#2D060B]/70 text-white hover:border-[#D4A017] cursor-pointer"
                        >
                          <Camera className="w-5 h-5 text-[#D4A017] mb-1" />
                          <span className="text-[10px] text-center font-serif leading-tight">{t.cameraLive}</span>
                        </AudioButton>

                        {/* Gallery Upload Button */}
                        <div className="relative">
                          <input 
                            type="file" 
                            accept="image/*" 
                            onChange={handleGalleryUpload}
                            className="absolute inset-0 opacity-0 cursor-pointer z-10"
                          />
                          <div className="flex flex-col items-center justify-center p-3 border border-[#D4A017]/25 rounded-xl bg-[#2D060B]/70 text-white hover:border-[#D4A017] h-full">
                            <Image className="w-5 h-5 text-[#D4A017] mb-1" />
                            <span className="text-[10px] text-center font-serif leading-tight">{t.uploadGallery}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Camera Capture Stream view */}
                    {isCameraActive && (
                      <div className="bg-black/80 rounded-xl overflow-hidden border border-[#D4A017]/30 p-2 space-y-2 flex flex-col items-center relative">
                        <video 
                          ref={videoRef} 
                          autoPlay 
                          playsInline 
                          className="w-full max-w-[240px] aspect-[4/3] rounded-lg object-cover" 
                        />
                        <div className="flex gap-2">
                          <AudioButton type="button" variant="gold" onClick={captureFrame} className="py-1 px-3.5 text-xs">
                            Take Snaps
                          </AudioButton>
                          <AudioButton type="button" variant="secondary" onClick={stopCamera} className="py-1 px-3 text-xs">
                            Close
                          </AudioButton>
                        </div>
                      </div>
                    )}

                    {/* File Upload / snapshot Preview */}
                    {facePhoto && (
                      <div className="bg-black/40 border border-emerald-500/30 rounded-xl p-3 flex items-center space-x-3.5">
                        <img 
                          src={facePhoto} 
                          alt="Face uploaded preview" 
                          className="w-16 h-16 object-cover rounded-lg border border-[#D4A017]/30 shadow-lg shrink-0" 
                          referrerPolicy="no-referrer"
                        />
                        <div>
                          <span className="text-emerald-400 font-bold block text-[11px] leading-tight flex items-center gap-1">
                            <CheckCircle className="w-3.5 h-3.5" />
                            {t.uploadSuccess}
                          </span>
                          <span className="text-white/40 text-[9px] block">Stored for identification check</span>
                          <AudioButton variant="none" onClick={() => setFacePhoto(null)} className="text-[10px] text-rose-500 hover:underline leading-none p-0 mt-1">
                            Remove
                          </AudioButton>
                        </div>
                      </div>
                    )}

                    <div className="pt-2">
                      <AudioButton 
                        type="submit" 
                        variant="gold" 
                        disabled={loading}
                        className="w-full py-2.5 font-serif font-bold text-center text-sm shadow-xl"
                      >
                        {loading ? 'Validating details...' : 'Submit Cabin Block'}
                      </AudioButton>
                    </div>
                  </div>
                </form>
              </div>
            )}
          </div>
        )}

        {/* 2. DIGITAL MENU BOOK TAB */}
        {currentTab === 'menu' && (
          <div className="space-y-6">
            <BookPage language={lang} menuItems={menu} />
          </div>
        )}

        {/* 3. DYNAMIC AUTOMATED LEADERBOARD TAB */}
        {currentTab === 'leaderboard' && (
          <div className="space-y-6 max-w-2xl mx-auto">
            <div className="text-center space-y-2 mb-4">
              <h2 className="text-[#D4A017] font-serif font-bold text-2xl uppercase tracking-wider">{t.leaderboardTitle}</h2>
              <p className="text-white/50 text-xs italic">Automatically updated top visitors ranking across Mubeen&apos;s</p>
            </div>

            <div className="bg-[#1A0306]/95 border-2 border-[#D4A017]/20 rounded-2xl overflow-hidden p-6 space-y-4 shadow-xl">
              {/* Leaderboard content populated directly */}
              <div className="space-y-2.5">
                {/* Seed statistics layout */}
                {[
                  { rank: 1, name: "Jasur Alimov", score: 14, class: "border-amber-400 bg-amber-500/10 text-amber-300" },
                  { rank: 2, name: "Dilnoza Shermatova", score: 11, class: "border-slate-300 bg-slate-300/10 text-slate-300" },
                  { rank: 3, name: "Saidmurod Karimov", score: 9, class: "border-[#D4A017]/40 bg-[#D4A017]/5 text-[#D4A017]" },
                  { rank: 4, name: `${activeUser.firstName} ${activeUser.lastName} (Yoo)`, score: myActivities.filter(b => b.status === 'confirmed').length, class: "border-[#D4A017]/20 bg-[#6D0F1B]/15 text-[#D4A017]", isMe: true },
                  { rank: 5, name: "Alisher Umarov", score: 7, class: "border-white/5 bg-white/5 text-white/70" },
                  { rank: 6, name: "Zilola Sodikova", score: 6, class: "border-white/5 bg-white/5 text-white/70" }
                ].sort((a,b) => b.score - a.score).map((customer, idx) => (
                  <div key={idx} className={`border p-3.5 rounded-xl flex items-center justify-between text-xs md:text-sm transition-all hover:scale-[1.01] ${customer.class}`}>
                    <div className="flex items-center space-x-3.5">
                      <span className="font-mono font-black text-base w-6 text-center">{idx + 1}</span>
                      <div>
                        <p className={`font-serif font-bold ${customer.isMe ? 'text-[#D4A017]' : 'text-white'}`}>{customer.name}</p>
                        <span className="text-[9px] font-mono select-none tracking-widest text-white/30 block">ROYAL LEVEL DINER</span>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2 shrink-0">
                      <Clock className="w-4 h-4 opacity-50" />
                      <span className="font-mono font-bold">{customer.score} Visits</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 5. GUEST PROFILE AND RESERVATIONS HISTORY TAB */}
        {currentTab === 'profile' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            
            {/* Left Col: Read-only account info (editing disabled per policy) */}
            <div className="space-y-6 lg:col-span-1">
              <div className="bg-[#1A0306]/95 border border-[#D4A017]/20 rounded-2xl p-6 space-y-4 shadow-xl">
                <h3 className="font-serif font-bold text-[#D4A017] text-base border-b border-[#D4A017]/10 pb-2">{t.profileTitle}</h3>
                <div className="flex flex-col items-center pt-2">
                  <MubeensLogo size="md" showText={false} />
                  <p className="text-white font-serif font-bold text-base mt-3">{activeUser.firstName} {activeUser.lastName}</p>
                  <p className="text-[#D4A017] font-mono text-xs mt-0.5">ID: {activeUser.id.slice(-8).toUpperCase()}</p>
                </div>
                <div className="space-y-2 text-xs">
                  <div className="bg-[#2D060B]/50 border border-[#D4A017]/15 rounded-lg p-2.5">
                    <span className="block text-white/40 text-[10px] uppercase tracking-wider">{t.phone}</span>
                    <span className="text-white font-mono">{activeUser.phone}</span>
                  </div>
                  {activeUser.email && (
                    <div className="bg-[#2D060B]/50 border border-[#D4A017]/15 rounded-lg p-2.5">
                      <span className="block text-white/40 text-[10px] uppercase tracking-wider">{t.email}</span>
                      <span className="text-white">{activeUser.email}</span>
                    </div>
                  )}
                  {activeUser.telegram && (
                    <div className="bg-[#2D060B]/50 border border-[#D4A017]/15 rounded-lg p-2.5">
                      <span className="block text-white/40 text-[10px] uppercase tracking-wider">{t.telegram}</span>
                      <span className="text-indigo-300">@{activeUser.telegram}</span>
                    </div>
                  )}
                </div>
                <p className="text-[10px] text-white/40 italic text-center leading-relaxed border-t border-white/5 pt-3">
                  Akkaunt ma'lumotlari shu qurilmaga doimiy biriktirilgan. O'zgartirish va chiqish imkoni mavjud emas.
                </p>
              </div>
            </div>


            {/* Right Col: active/historic reservations */}
            <div className="space-y-6 lg:col-span-2">
              <div className="bg-[#1A0306]/95 border border-[#D4A017]/20 rounded-2xl p-6 space-y-4 min-h-[350px] shadow-xl">
                <h3 className="font-serif font-bold text-[#D4A017] text-base border-b border-[#D4A017]/20 pb-2">{t.historyTitle}</h3>

                {myActivities.length === 0 ? (
                  <div className="h-48 flex items-center justify-center text-center text-white/40 italic text-xs">
                    {t.noHistory}
                  </div>
                ) : (
                  <div className="space-y-3.5">
                    {myActivities.map(b => (
                      <div key={b.id} className="p-4 bg-[#2D060B]/40 rounded-xl border border-[#D4A017]/20 flex flex-col sm:flex-row justify-between items-start sm:items-center text-xs gap-4 shadow">
                        <div className="space-y-1.5">
                          <div className="flex items-center space-x-2">
                            <span className="font-mono font-bold px-2 py-0.5 bg-[#6D0F1B] rounded text-[#D4A017] tracking-widest text-[11px] uppercase border border-[#D4A017]/25 select-all">
                              {b.code}
                            </span>
                            <span className="text-white/40 font-mono text-[9px]">YOUR CODE</span>
                          </div>

                          <p className="font-serif font-bold text-sm text-white">
                            {b.roomId === 'vipCabin' ? 'VIP Cabin' : `Cabin ${b.roomId.replace('cabin', '')}`}
                          </p>

                          <div className="text-[11px] text-white/50 space-x-3">
                            <span className="font-mono">{b.date}</span>
                            <span>|</span>
                            <span className="font-mono font-semibold bg-white/5 px-1.5 py-0.5 rounded text-white/80">{b.timeRange}</span>
                            <span>|</span>
                            <span>{b.guests} Geusts</span>
                          </div>
                        </div>

                        <div className="flex flex-col sm:items-end justify-center gap-2">
                          <span className={`px-2 py-0.5 text-[9px] font-mono font-bold rounded uppercase inline-block text-center ${
                            b.status === 'confirmed' ? 'bg-emerald-950 text-emerald-400 border border-emerald-500/20' :
                            b.status === 'pending' ? 'bg-amber-950 text-[#D4A017] border border-[#D4A017]/20 animate-pulse' :
                            b.status === 'expired' ? 'bg-red-950 text-red-400 border border-red-500/10' :
                            'bg-zinc-850 text-zinc-400'
                          }`}>
                            {b.status}
                          </span>

                          {(b.status === 'pending' || b.status === 'confirmed') && (
                            <AudioButton 
                              variant="danger" 
                              onClick={() => handleCancelBooking(b.id)}
                              className="text-[10px] py-1 font-sans rounded-lg"
                            >
                              {t.cancelBooking}
                            </AudioButton>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Footer detailing access linkages for administrators */}
      <footer className="bg-[#1A0306]/95 border-t border-[#D4A017]/25 py-6 mt-16 text-center z-10 text-[11px] text-white/50">
        <div className="max-w-7xl mx-auto px-4 flex flex-col md:flex-row items-center justify-between gap-4">
          <p>© 2026 Mubeen&apos;s Family Restaurant. All rights reserved.</p>
          
          <div className="flex items-center space-x-4">
            <span className="font-mono text-[10px] text-white/30">PORTAL v2.5 FULLSTREAM</span>
          </div>
        </div>
      </footer>

      {/* 5. GATED ADMINISTRATIVE INTERFACE TAB */}
      {currentTab === ('admin' as any) && (
        <div className="fixed inset-0 bg-black/95 overflow-y-auto p-4 z-50 flex items-center justify-center animate-fade-in backdrop-blur-md">
          <div className="w-full max-w-6xl relative bg-gradient-to-tr from-[#2D060B] via-[#420911] to-[#2D060B] rounded-3xl border-2 border-[#D4A017] p-4 flex flex-col space-y-4 shadow-3xl">
            <div className="flex justify-between items-center border-b border-[#D4A017]/30 pb-3 p-2">
              <div className="flex items-center space-x-2">
                <MubeensLogo size="sm" showText={false} />
                <h2 className="text-[#D4A017] font-serif font-bold text-base uppercase tracking-wider">{t.adminAccess}</h2>
              </div>
              <AudioButton 
                variant="none" 
                onClick={() => { playSoftChime(); setCurrentTab('cabins'); }}
                className="bg-red-950 font-bold text-red-100 border border-red-500/20 rounded-xl px-4 py-1.5 text-xs cursor-pointer hover:bg-red-900"
              >
                O&apos;tish / Chiqish
              </AudioButton>
            </div>
            <div className="p-1">
              <AdminPanel language={lang} onStateChange={syncState} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
