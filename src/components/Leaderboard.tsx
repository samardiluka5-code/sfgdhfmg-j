import React, { useEffect, useState } from 'react';
import { collection, query, orderBy, limit, getDocs } from 'firebase/firestore';
import { Trophy, Medal, Crown } from 'lucide-react';
import { db } from '../firebase';
import { handleFirestoreError, OperationType } from '../lib/utils';
import { useAuth } from './AuthProvider';

export const Leaderboard: React.FC = () => {
  const [leaders, setLeaders] = useState<any[]>([]);
  const { user } = useAuth();
  
  useEffect(() => {
    const fetchLeaderboard = async () => {
      try {
        const q = query(
          collection(db, 'users'),
          orderBy('bestScore', 'desc'),
          limit(50)
        );
        const snapshot = await getDocs(q);
        const data = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        setLeaders(data);
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, 'users');
      }
    };
    
    fetchLeaderboard();
  }, []);

  return (
    <div className="space-y-6">
      <div className="bg-blue-600 rounded-3xl p-6 text-white shadow-xl shadow-blue-900/20">
        <h2 className="text-sm font-bold uppercase tracking-widest opacity-80 mb-5">Global Leaderboard</h2>

        {leaders.length === 0 ? (
          <div className="py-8 text-center text-blue-200">Loading leaderboard...</div>
        ) : (
          <div className="space-y-4">
            {leaders.map((leader, index) => (
              <div 
                key={leader.id} 
                className={`flex items-center justify-between ${leader.id === user?.uid ? 'bg-white/20 p-3 rounded-xl -mx-3' : 'px-1'}`}
              >
                <div className="flex items-center gap-3">
                  <span className="text-xs font-bold w-4 text-center opacity-80">{index + 1}</span>
                  <div className="flex flex-col">
                    <span className={`text-sm ${leader.id === user?.uid ? 'font-bold' : 'font-medium'}`}>
                      {leader.displayName || 'Anonymous'}
                      {leader.id === user?.uid && <span className="ml-2 text-[10px] uppercase font-bold text-white bg-white/20 px-1.5 py-0.5 rounded">You</span>}
                    </span>
                    {leader.isPremium && <span className="text-[10px] text-amber-300 font-bold tracking-wider uppercase">Premium</span>}
                  </div>
                </div>
                <span className="text-sm font-black">{leader.bestScore}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
