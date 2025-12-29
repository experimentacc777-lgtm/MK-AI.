
import React, { useState, useEffect } from 'react';
import { User, ChatSession } from '../types';
import { storageService } from '../services/storageService';

interface HistoryTabProps {
  user: User;
  onSelectSession: (id: string) => void;
}

const HistoryTab: React.FC<HistoryTabProps> = ({ user, onSelectSession }) => {
  const [sessions, setSessions] = useState<ChatSession[]>([]);

  useEffect(() => {
    setSessions(storageService.getSessions(user));
  }, [user]);

  const clearHistory = () => {
    if (confirm("Are you sure you want to delete all chat history?")) {
      storageService.clearHistory(user);
      setSessions([]);
    }
  };

  return (
    <div className="p-4 flex flex-col gap-4 animate-fade-in">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">Chat History</h2>
        {sessions.length > 0 && (
          <button onClick={clearHistory} className="text-xs text-red-500 hover:text-red-400 font-medium">Clear All</button>
        )}
      </div>

      <div className="space-y-3">
        {sessions.map((session) => (
          <button
            key={session.id}
            onClick={() => onSelectSession(session.id)}
            className="w-full text-left bg-zinc-900 hover:bg-zinc-800 p-4 rounded-2xl border border-zinc-800 transition-all active:scale-[0.98] group"
          >
            <div className="flex justify-between items-start mb-1">
              <h3 className="font-semibold text-zinc-200 line-clamp-1 group-hover:text-indigo-400 transition-colors">{session.title}</h3>
              <span className="text-[10px] text-zinc-500 whitespace-nowrap">{new Date(session.lastUpdated).toLocaleDateString()}</span>
            </div>
            <p className="text-xs text-zinc-500 line-clamp-2">{session.messages[session.messages.length - 1]?.content}</p>
          </button>
        ))}

        {sessions.length === 0 && (
          <div className="py-20 flex flex-col items-center justify-center text-zinc-600 gap-4">
             <svg className="w-12 h-12 opacity-20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
             <p className="text-sm">No previous conversations found.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default HistoryTab;
