import React, { useState } from 'react';
import { useAuth } from './AuthProvider';
import { doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { Button } from './ui/Button';
import { User as UserIcon, Medal, Award, LogOut, Check } from 'lucide-react';
import { handleFirestoreError, OperationType } from '../lib/utils';

export const Profile: React.FC = () => {
  const { user, userProfile, logOut } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [displayName, setDisplayName] = useState(userProfile?.displayName || '');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!user || displayName.trim() === '') return;
    setSaving(true);
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        displayName: displayName.trim(),
        updatedAt: serverTimestamp()
      });
      setIsEditing(false);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="text-center mb-8">
        <div className="w-24 h-24 bg-blue-600/10 rounded-full flex items-center justify-center mx-auto mb-4 border-2 border-blue-600/30">
          <UserIcon className="w-10 h-10 text-blue-500" />
        </div>
        
        {isEditing ? (
          <div className="flex items-center justify-center gap-2 max-w-xs mx-auto">
            <input 
              type="text" 
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="bg-slate-900 border border-slate-700 rounded-xl px-4 py-2 text-white w-full text-center focus:outline-none focus:border-blue-500 transition-colors"
              placeholder="Display Name"
            />
            <Button 
              onClick={handleSave} 
              disabled={saving}
              className="bg-blue-600 hover:bg-blue-500 text-white rounded-xl h-10 w-10 p-0 flex-shrink-0"
            >
              <Check className="w-5 h-5" />
            </Button>
          </div>
        ) : (
          <div className="flex items-center justify-center gap-2">
            <h2 className="text-2xl font-bold text-slate-100">{userProfile?.displayName || 'Anonymous'}</h2>
            <button 
              onClick={() => setIsEditing(true)}
              className="text-xs text-blue-400 hover:text-blue-300 font-medium uppercase tracking-wider bg-blue-500/10 px-2 py-1 rounded"
            >
              Edit
            </button>
          </div>
        )}
        <p className="text-slate-500 mt-2">{user?.email}</p>
      </div>

      <div className="bg-slate-900/50 rounded-3xl p-6 border border-slate-800 flex flex-col gap-4">
        <h3 className="font-bold text-lg mb-2">Account Details</h3>
        
        <div className="flex items-center justify-between p-4 bg-slate-800/50 rounded-2xl">
          <div className="flex items-center gap-3">
            <Award className="w-6 h-6 text-blue-400" />
            <div>
              <p className="text-sm font-medium text-slate-200">Best Score</p>
              <p className="text-xs text-slate-500">Highest arch health assessment</p>
            </div>
          </div>
          <span className="text-2xl font-black text-blue-500">{userProfile?.bestScore || 0}</span>
        </div>

        <div className="flex items-center justify-between p-4 bg-slate-800/50 rounded-2xl">
          <div className="flex items-center gap-3">
            <Medal className="w-6 h-6 text-amber-500" />
            <div>
              <p className="text-sm font-medium text-slate-200">Membership</p>
              <p className="text-xs text-slate-500">Current plan status</p>
            </div>
          </div>
          <span className="text-sm font-bold uppercase tracking-wider text-amber-500 bg-amber-500/10 px-3 py-1 rounded-lg">
            {userProfile?.isPremium ? 'Premium' : 'Free Standard'}
          </span>
        </div>
      </div>

      <div className="pt-6">
        <Button 
          onClick={logOut} 
          className="w-full h-12 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-sm font-bold uppercase tracking-wider border border-slate-700 disabled:opacity-50 transition-colors"
        >
          <LogOut className="w-4 h-4 mr-2" />
          Sign Out
        </Button>
      </div>
    </div>
  );
};
