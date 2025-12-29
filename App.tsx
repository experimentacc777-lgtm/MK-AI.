
import React, { useState, useEffect, useRef } from 'react';
import { AppTab, User, ChatSession } from './types';
import { authService } from './services/authService';
import ChatTab from './components/ChatTab';
import HistoryTab from './components/HistoryTab';
import ProfileTab from './components/ProfileTab';
import LiveVoiceOverlay from './components/LiveVoiceOverlay';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<AppTab>(AppTab.CHAT);
  const [user, setUser] = useState<User | null>(null);
  const [showLiveVoice, setShowLiveVoice] = useState(false);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);

  useEffect(() => {
    const loggedUser = authService.getCurrentUser();
    if (loggedUser) setUser(loggedUser);
  }, []);

  const handleAuth = async (isGuest: boolean) => {
    if (isGuest) {
      setUser(authService.continueAsGuest());
    } else {
      const newUser = await authService.loginWithGoogle();
      setUser(newUser);
    }
  };

  const handleLogout = () => {
    authService.logout();
    setUser(null);
    setActiveTab(AppTab.CHAT);
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center p-6">
        <div className="w-full max-w-md space-y-8 text-center animate-fade-in">
          <div className="space-y-2">
            <h1 className="text-5xl font-extrabold tracking-tighter text-white">MK AI</h1>
            <p className="text-zinc-400">Experience the future of intelligence.</p>
          </div>
          <div className="flex flex-col gap-4">
            <button
              onClick={() => handleAuth(false)}
              className="bg-white text-zinc-950 px-6 py-3 rounded-xl font-semibold flex items-center justify-center gap-2 hover:bg-zinc-200 transition-all active:scale-95"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path fill="currentColor" d="M21.35 11.1h-9.17v2.73h6.51c-.33 1.56-1.56 2.73-3.21 2.73-2.13 0-3.86-1.73-3.86-3.86s1.73-3.86 3.86-3.86c.94 0 1.8.34 2.46.9l2.05-2.05C18.89 3.55 16.58 3 14.13 3 8.54 3 4 7.54 4 13.13S8.54 23.26 14.13 23.26c5.59 0 9.13-3.82 9.13-9.13 0-.75-.07-1.3-.21-1.95z" />
              </svg>
              Continue with Google
            </button>
            <button
              onClick={() => handleAuth(true)}
              className="bg-zinc-900 text-zinc-300 px-6 py-3 rounded-xl font-medium border border-zinc-800 hover:border-zinc-700 transition-all active:scale-95"
            >
              Continue as Guest
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen max-h-screen overflow-hidden bg-zinc-950 text-zinc-100 font-sans">
      <header className="flex items-center justify-between px-6 py-4 border-b border-zinc-900 bg-zinc-950/80 backdrop-blur-md sticky top-0 z-40">
        <h1 className="text-xl font-bold tracking-tight">MK AI</h1>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setShowLiveVoice(true)}
            className="p-2 bg-indigo-600 hover:bg-indigo-500 rounded-full transition-colors active:scale-90"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"/></svg>
          </button>
          {user.photoURL && <img src={user.photoURL} className="w-8 h-8 rounded-full border border-zinc-800" />}
        </div>
      </header>

      <main className="flex-1 overflow-hidden relative">
        <div className="h-full custom-scrollbar overflow-y-auto">
          {activeTab === AppTab.CHAT && <ChatTab user={user} sessionId={currentSessionId} setSessionId={setCurrentSessionId} />}
          {activeTab === AppTab.HISTORY && <HistoryTab user={user} onSelectSession={(id) => { setCurrentSessionId(id); setActiveTab(AppTab.CHAT); }} />}
          {activeTab === AppTab.PROFILE && <ProfileTab user={user} onLogout={handleLogout} />}
        </div>
      </main>

      <nav className="flex justify-around items-center bg-zinc-950/90 backdrop-blur-lg border-t border-zinc-900 py-3 pb-6 md:pb-4 sticky bottom-0 z-40">
        <TabButton icon="chat" label="Chat" active={activeTab === AppTab.CHAT} onClick={() => setActiveTab(AppTab.CHAT)} />
        <TabButton icon="history" label="History" active={activeTab === AppTab.HISTORY} onClick={() => setActiveTab(AppTab.HISTORY)} />
        <TabButton icon="profile" label="Me" active={activeTab === AppTab.PROFILE} onClick={() => setActiveTab(AppTab.PROFILE)} />
      </nav>

      {showLiveVoice && <LiveVoiceOverlay onClose={() => setShowLiveVoice(false)} />}
      
      <footer className="hidden md:block text-center py-2 text-[10px] text-zinc-600 border-t border-zinc-900">
        Powered by Mohtashim Khan
      </footer>
    </div>
  );
};

interface TabButtonProps {
  icon: string;
  label: string;
  active: boolean;
  onClick: () => void;
}

const TabButton: React.FC<TabButtonProps> = ({ icon, label, active, onClick }) => {
  const getIcon = () => {
    switch(icon) {
      case 'chat': return <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"/></svg>;
      case 'history': return <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>;
      case 'profile': return <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>;
      default: return null;
    }
  };
  return (
    <button onClick={onClick} className={`flex flex-col items-center gap-1 transition-all ${active ? 'text-indigo-400 scale-110' : 'text-zinc-500 hover:text-zinc-300'}`}>
      {getIcon()}
      <span className="text-[10px] font-medium">{label}</span>
    </button>
  );
};

export default App;
