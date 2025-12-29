
import React from 'react';
import { User } from '../types';

interface ProfileTabProps {
  user: User;
  onLogout: () => void;
}

const ProfileTab: React.FC<ProfileTabProps> = ({ user, onLogout }) => {
  return (
    <div className="p-6 flex flex-col items-center text-center animate-fade-in gap-8">
      <div className="space-y-4">
        <div className="relative inline-block">
          {user.photoURL ? (
            <img src={user.photoURL} className="w-32 h-32 rounded-full border-4 border-zinc-900 shadow-2xl" alt="Profile" />
          ) : (
            <div className="w-32 h-32 rounded-full bg-indigo-600 flex items-center justify-center text-5xl font-bold shadow-2xl">
              {user.name[0]}
            </div>
          )}
          {user.isGuest && (
            <span className="absolute bottom-0 right-0 bg-zinc-800 text-zinc-300 px-3 py-1 rounded-full text-[10px] font-bold border border-zinc-700">Guest</span>
          )}
        </div>
        <div>
          <h2 className="text-2xl font-bold">{user.name}</h2>
          <p className="text-zinc-500 text-sm">{user.email}</p>
        </div>
      </div>

      <div className="w-full max-w-sm space-y-3">
        <div className="bg-zinc-900 rounded-2xl p-6 text-left border border-zinc-800">
          <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-4">Account Info</h3>
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-sm text-zinc-400">Account Type</span>
              <span className="text-sm font-semibold">{user.isGuest ? 'Free (Local)' : 'Cloud'}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-zinc-400">Status</span>
              <span className="text-sm text-green-500 flex items-center gap-1 font-semibold">
                <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                Active
              </span>
            </div>
          </div>
        </div>

        <button
          onClick={onLogout}
          className="w-full bg-zinc-900 hover:bg-red-500/10 hover:text-red-500 text-zinc-400 font-semibold py-4 rounded-2xl border border-zinc-800 transition-all active:scale-[0.98]"
        >
          Sign Out
        </button>
      </div>

      <div className="pt-8 opacity-20">
        <h1 className="text-2xl font-black tracking-tighter">MK AI</h1>
        <p className="text-[10px]">Version 2.0.0-production</p>
      </div>
    </div>
  );
};

export default ProfileTab;
