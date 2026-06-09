import React, { useEffect, useState } from 'react';
import { collection, query, orderBy, onSnapshot, limit } from 'firebase/firestore';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { format } from 'date-fns';
import { Activity, Award, Calendar, ChevronRight } from 'lucide-react';
import { db } from '../firebase';
import { useAuth } from './AuthProvider';
import { handleFirestoreError, OperationType } from '../lib/utils';
import { FootScanResult } from '../types';

export const Dashboard: React.FC = () => {
  const { user, userProfile } = useAuth();
  const [scans, setScans] = useState<any[]>([]);

  useEffect(() => {
    if (!user) return;
    const q = query(
      collection(db, 'users', user.uid, 'scans'),
      orderBy('createdAt', 'desc'),
      limit(10)
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const scanData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })).reverse(); // reverse for chart (oldest to newest left to right)
      setScans(scanData);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `users/${user.uid}/scans`);
    });
    return unsubscribe;
  }, [user]);

  const chartData = scans.map(s => ({
    date: s.createdAt ? format(s.createdAt.toDate(), 'MMM d') : '',
    score: s.score
  }));

  const latestScan = scans.length > 0 ? scans[scans.length - 1] : null;

  return (
    <div className="space-y-6">
      <div className="bg-slate-900/50 rounded-3xl p-6 border border-slate-800 flex flex-col">
        <h2 className="text-lg font-bold mb-4">Active Analysis</h2>
        
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-slate-800/50 p-3 rounded-2xl">
            <p className="text-xs text-slate-400 mb-1 uppercase tracking-tighter">Best Score</p>
            <p className="text-sm font-bold text-blue-400">{userProfile?.bestScore || 0}</p>
          </div>
          <div className="bg-slate-800/50 p-3 rounded-2xl">
            <p className="text-xs text-slate-400 mb-1 uppercase tracking-tighter">Latest Arch</p>
            <p className="text-sm font-bold text-blue-400 truncate">{latestScan ? latestScan.archType : '--'}</p>
          </div>
        </div>
      </div>

      <div className="bg-slate-900/50 rounded-3xl p-6 border border-slate-800 flex flex-col">
        <h3 className="font-bold text-lg mb-4">Progress History</h3>
        
        {scans.length > 0 ? (
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1E293B" />
                <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748B' }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748B' }} />
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: '1px solid #1E293B', backgroundColor: '#020617', boxShadow: 'none' }}
                  labelStyle={{ color: '#94A3B8', fontWeight: 500, marginBottom: '4px' }}
                  itemStyle={{ color: '#3B82F6' }}
                />
                <Line 
                  type="monotone" 
                  dataKey="score" 
                  stroke="#2563EB" 
                  strokeWidth={3}
                  dot={{ r: 4, fill: '#2563EB', strokeWidth: 2, stroke: '#fff' }}
                  activeDot={{ r: 6, fill: '#2563EB', strokeWidth: 0 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="h-48 flex items-center justify-center text-slate-400 text-sm">
            No scans recorded yet.
          </div>
        )}
      </div>

      {latestScan && (
        <div className="bg-slate-900/50 rounded-3xl p-6 border border-slate-800 flex-1">
          <h2 className="text-lg font-bold mb-4">Latest Recommendations</h2>
          <div className="space-y-4">
            {latestScan.recommendations?.map((rec: string, i: number) => (
              <div key={i} className="group">
                <div className="w-full h-auto min-h-16 bg-slate-800 rounded-2xl mb-2 flex flex-col justify-center p-4 border border-slate-700/50">
                  <p className="text-sm font-medium leading-tight text-slate-100">{rec}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
