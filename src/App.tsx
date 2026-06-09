import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Home, Camera, Trophy, User as UserIcon, LogOut, Sun, Moon, RefreshCw, Lock } from 'lucide-react';
import { AuthProvider, useAuth } from './components/AuthProvider';
import { Dashboard } from './components/Dashboard';
import { Scanner } from './components/Scanner';
import { Leaderboard } from './components/Leaderboard';
import { Profile } from './components/Profile';
import { Button } from './components/ui/Button';
import { doc, collection, addDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';
import { handleFirestoreError, OperationType } from './lib/utils';
import { FootScanResult } from './types';

const TabBar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  
  const tabs = [
    { id: '/', icon: Home, label: 'Home' },
    { id: '/scan', icon: Camera, label: 'Scan' },
    { id: '/leaderboard', icon: Trophy, label: 'Leaders' },
    { id: '/profile', icon: UserIcon, label: 'Profile' },
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-slate-900/80 backdrop-blur-md border-t border-slate-800 pb-safe">
      <div className="flex justify-around items-center h-16 max-w-md mx-auto">
        {tabs.map((tab) => {
          const isActive = location.pathname === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => navigate(tab.id)}
              className={`flex flex-col items-center justify-center w-full h-full space-y-1 transition-colors ${isActive ? 'text-blue-400' : 'text-slate-400 hover:text-slate-100'}`}
            >
              <Icon className={`w-6 h-6 ${isActive ? 'stroke-[2.5px]' : 'stroke-2'}`} />
              <span className="text-[10px] font-medium">{tab.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

const Header = () => {
  const { logOut, userProfile } = useAuth();
  
  return (
    <header className="flex items-center justify-between px-6 py-4 bg-slate-900/30 backdrop-blur-md sticky top-0 z-10 border-b border-slate-800 transition-colors h-20">
      <div className="flex items-center space-x-3">
        <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white font-bold">
          F
        </div>
        <span className="font-bold text-xl tracking-tight text-blue-500">FootScan</span>
      </div>
      <div className="flex items-center space-x-4">
        {userProfile?.isPremium && (
          <span className="text-xs font-bold text-amber-500 bg-amber-500/10 border border-amber-500/20 px-2 py-1 rounded-md uppercase tracking-wide">Pro</span>
        )}
        <button onClick={logOut} className="text-slate-400 hover:text-slate-100 transition-colors">
          <LogOut className="w-5 h-5" />
        </button>
      </div>
    </header>
  );
};

const ScanResultOverlay = ({ result, onClose }: { result: FootScanResult | null, onClose: () => void }) => {
  const { userProfile } = useAuth();
  const isPremium = userProfile?.isPremium;

  if (!result) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-slate-950/80 backdrop-blur-md overflow-y-auto">
      <motion.div 
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="bg-slate-900 border border-slate-800 rounded-3xl p-6 w-full max-w-sm shadow-2xl overflow-hidden my-auto mx-auto relative max-h-[90vh] overflow-y-auto"
      >
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-blue-600/10 text-blue-500 border-2 border-blue-600/30 mb-4 relative">
             <div className="absolute inset-0 bg-blue-500/20 rounded-full blur-xl"></div>
            <span className="text-3xl font-black z-10">{result.score}</span>
          </div>
          <h2 className="text-2xl font-bold text-slate-100">{result.archType} Arch</h2>
          <p className="text-slate-400 text-sm mt-2">{result.details}</p>
        </div>

        <div className="mb-6 flex justify-center">
          <div className="relative w-32 h-64 opacity-80 mix-blend-screen">
             {/* Simple Footprint SVG representation */}
             <svg viewBox="0 0 100 200" className="w-full h-full drop-shadow-[0_0_15px_rgba(59,130,246,0.3)]">
               <defs>
                 <linearGradient id="heat" x1="0%" y1="0%" x2="0%" y2="100%">
                   <stop offset="0%" stopColor="#ef4444" stopOpacity="0.8" />
                   <stop offset="20%" stopColor="#f59e0b" stopOpacity="0.6" />
                   <stop offset="80%" stopColor="#3b82f6" stopOpacity="0.4" />
                   <stop offset="100%" stopColor="#ef4444" stopOpacity="0.8" />
                 </linearGradient>
                 <linearGradient id="heat-heel" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.3" />
                    <stop offset="100%" stopColor="#ef4444" stopOpacity="0.9" />
                 </linearGradient>
               </defs>
               {/* Toes */}
               <circle cx="50" cy="20" r="12" fill="url(#heat)" />
               <circle cx="30" cy="30" r="8" fill="url(#heat)" />
               <circle cx="70" cy="30" r="8" fill="url(#heat)" />
               <circle cx="15" cy="45" r="6" fill="url(#heat)" />
               <circle cx="85" cy="45" r="6" fill="url(#heat)" />
               
               {/* Ball of foot */}
               <path d="M 20,70 C 20,50 80,50 80,70 C 80,90 65,110 50,110 C 35,110 20,90 20,70 Z" fill="url(#heat)" />
               
               {/* Arch connection based on archType */}
               {result.archType.toLowerCase().includes('flat') && (
                  <path d="M 25,100 C 25,120 75,120 75,100 C 75,150 65,160 50,160 C 35,160 25,150 25,100 Z" fill="#3b82f6" opacity="0.4" />
               )}
               {result.archType.toLowerCase().includes('normal') && (
                  <path d="M 25,100 C 25,120 60,110 65,100 C 65,150 60,160 50,160 C 35,160 25,150 25,100 Z" fill="#3b82f6" opacity="0.3" />
               )}
               {(result.archType.toLowerCase().includes('high') || (!result.archType.toLowerCase().includes('flat') && !result.archType.toLowerCase().includes('normal'))) && (
                  <path d="M 25,100 C 25,120 40,110 45,100 C 45,150 50,160 50,160 C 35,160 25,150 25,100 Z" fill="#3b82f6" opacity="0.2" />
               )}

               {/* Heel */}
               <path d="M 30,160 C 30,145 70,145 70,160 C 70,190 60,195 50,195 C 40,195 30,190 30,160 Z" fill="url(#heat-heel)" />
             </svg>
             
             {/* Analysis overlay tags */}
             <div className="absolute top-1/4 -right-12 bg-slate-800/80 backdrop-blur-sm border border-slate-700 p-1.5 rounded-lg">
                <p className="text-[9px] uppercase tracking-wider text-slate-300 font-bold">Forefoot</p>
                <p className="text-[10px] text-red-400 font-black">High</p>
             </div>
             <div className="absolute top-1/2 -left-12 bg-slate-800/80 backdrop-blur-sm border border-slate-700 p-1.5 rounded-lg">
                <p className="text-[9px] uppercase tracking-wider text-slate-300 font-bold">Arch</p>
                <p className="text-[10px] text-blue-400 font-black">{result.archType}</p>
             </div>
             <div className="absolute bottom-4 -right-8 bg-slate-800/80 backdrop-blur-sm border border-slate-700 p-1.5 rounded-lg">
                <p className="text-[9px] uppercase tracking-wider text-slate-300 font-bold">Heel</p>
                <p className="text-[10px] text-red-400 font-black">Peak</p>
             </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 mb-6">
          <div className="bg-slate-800/50 p-3 rounded-xl border border-slate-700/50">
            <p className="text-[10px] text-slate-400 uppercase tracking-widest font-bold mb-1">Pronation</p>
            <p className="text-sm font-medium text-slate-200">{result.pronationType}</p>
            <div className="w-full bg-slate-700 h-1.5 rounded-full mt-2 overflow-hidden">
               <div 
                 className="bg-blue-500 h-full rounded-full transition-all" 
                 style={{ width: `${((result.pronationScale + 10) / 20) * 100}%` }}
               />
            </div>
          </div>
          <div className="bg-slate-800/50 p-3 rounded-xl border border-slate-700/50 relative overflow-hidden group">
            <p className="text-[10px] text-slate-400 uppercase tracking-widest font-bold mb-1">Stability</p>
            {!isPremium ? (
               <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-[2px] flex items-center justify-center z-10">
                 <Lock className="w-4 h-4 text-amber-500" />
               </div>
            ) : null}
            <p className="text-sm font-medium text-slate-200">{result.stabilityScore}/100</p>
             <div className="w-full bg-slate-700 h-1.5 rounded-full mt-2 overflow-hidden">
               <div className="bg-emerald-500 h-full rounded-full transition-all" style={{ width: `${result.stabilityScore}%` }} />
            </div>
          </div>
        </div>

        <div className="space-y-4 mb-6">
          <h3 className="font-semibold text-slate-200 text-sm uppercase tracking-wider">Recommendations</h3>
          <ul className="space-y-2">
             {result.recommendations?.map((rec, i) => (
                <li key={i} className="text-sm text-slate-300 bg-slate-800/50 p-3 rounded-xl border border-slate-700/50">
                  {rec}
                </li>
             ))}
          </ul>
        </div>

        <div className="space-y-4 mb-8">
          <div className="flex justify-between items-center">
            <h3 className="font-semibold text-slate-200 text-sm uppercase tracking-wider">Pro Insights</h3>
            {!isPremium && <span className="text-[10px] font-bold text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded uppercase tracking-wide">Upgrade</span>}
          </div>
          
          <div className="relative rounded-xl overflow-hidden">
            {(!isPremium) ? (
              <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-sm z-10 flex flex-col items-center justify-center p-4 text-center border border-slate-700/50 rounded-xl">
                 <Lock className="w-6 h-6 text-amber-500 mb-2" />
                 <p className="text-sm font-bold text-slate-200 mb-1">Premium Feature</p>
                 <p className="text-xs text-slate-400">Unlock advanced biomechanical data and pressure mapping.</p>
              </div>
            ) : null}
            <ul className="space-y-2">
               {result.premiumInsights?.map((insight, i) => (
                  <li key={i} className="text-sm text-slate-300 bg-slate-800/50 p-3 rounded-xl border border-slate-700/50">
                    {insight}
                  </li>
               )) || (
                 // Fallback visual if premium but no insights loaded (shouldn't happen) or if free and just showing skeleton
                 Array(3).fill(0).map((_, i) => (
                    <li key={i} className="text-sm text-slate-600 bg-slate-800/20 p-3 rounded-xl border border-slate-700/30 blur-[2px]">
                      Advanced insight placeholder for biomechanical data analysis.
                    </li>
                 ))
               )}
            </ul>
          </div>
        </div>

        <Button onClick={onClose} className="w-full bg-blue-600 hover:bg-blue-500 text-white rounded-xl h-12 text-base font-bold transition-colors">
          Save & Continue
        </Button>
      </motion.div>
    </div>
  );
};

const AppContent = () => {
  const { user, userProfile, signIn, loading } = useAuth();
  const [scanResult, setScanResult] = useState<FootScanResult | null>(null);
  const navigate = useNavigate();

  const handleScanComplete = async (result: FootScanResult) => {
    if (!user) return;
    setScanResult(result);
    
    try {
      // Save scan
      await addDoc(collection(db, 'users', user.uid, 'scans'), {
        score: result.score,
        archType: result.archType,
        details: result.details,
        recommendations: result.recommendations,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });

      // Update best score if applicable
      if (!userProfile || result.score > (userProfile.bestScore || 0)) {
        await updateDoc(doc(db, 'users', user.uid), {
          bestScore: result.score,
          updatedAt: serverTimestamp()
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}/scans`);
    }
  };

  const closeResult = () => {
    setScanResult(null);
    navigate('/');
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center text-blue-600"><RefreshCw className="w-8 h-8 animate-spin" /></div>;
  }

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-slate-950 font-sans text-slate-100">
        <div className="w-16 h-16 bg-blue-600 rounded-xl mb-8 flex items-center justify-center text-white font-bold text-3xl shadow-lg border border-blue-500">
          F
        </div>
        <h1 className="text-3xl font-bold mb-2 tracking-tight text-center">FootScan Pro</h1>
        <p className="text-slate-400 text-center mb-10 max-w-xs">Analyze your arch, track foot health, and get custom footwear recommendations.</p>
        <Button onClick={signIn} className="w-full max-w-sm h-14 bg-slate-900 hover:bg-slate-800 text-slate-100 shadow-md rounded-xl text-sm font-bold border border-slate-800 transition-colors uppercase tracking-wider">
          <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="G" className="w-5 h-5 mr-3" />
          Continue with Google
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 font-sans pb-24 text-slate-100">
      <Header />
      
      <main className="px-6 py-4 max-w-md mx-auto">
        <AnimatePresence mode="wait">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/scan" element={<Scanner onScanComplete={handleScanComplete} />} />
            <Route path="/leaderboard" element={<Leaderboard />} />
            <Route path="/profile" element={<Profile />} />
          </Routes>
        </AnimatePresence>
      </main>

      <TabBar />

      <AnimatePresence>
        {scanResult && <ScanResultOverlay result={scanResult} onClose={closeResult} />}
      </AnimatePresence>
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppContent />
      </BrowserRouter>
    </AuthProvider>
  );
}
