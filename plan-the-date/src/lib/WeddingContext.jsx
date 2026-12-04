import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { base44, setWorkspaceOwner } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { queryClientInstance } from '@/lib/query-client';

const WeddingContext = createContext();

/**
 * Which weddings can I open? The database (row-level security) only returns
 * weddings I own or was added to as a planning-team member — no filtering in
 * the browser is needed (or trusted).
 */
async function resolveAccessibleWeddings() {
  return base44.entities.WeddingSettings.list('-created_date', 100);
}

export function WeddingProvider({ children }) {
  const { user, isAuthenticated } = useAuth();
  const [accessibleWeddings, setAccessibleWeddings] = useState([]);
  const [activeWedding, setActiveWedding] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  // 'loading' | 'select' (show picker) | 'setup' (no wedding yet) | 'ready'
  const [weddingState, setWeddingState] = useState('loading');

  const activate = useCallback((wedding) => {
    const ownerId = wedding?.owner_id || user?.id || null;
    setWorkspaceOwner(ownerId);
    setActiveWedding(wedding || null);
    queryClientInstance.invalidateQueries();
  }, [user]);

  const resolve = useCallback(async () => {
    if (!user) {
      setIsLoading(false);
      setWeddingState('setup');
      return;
    }
    setIsLoading(true);
    try {
      const weddings = await resolveAccessibleWeddings();
      setAccessibleWeddings(weddings);
      const own = weddings.find(w => w.owner_id === user.id);

      if (weddings.length === 0) {
        activate(null);
        setWeddingState('setup');
      } else if (weddings.length === 1) {
        activate(weddings[0]);
        setWeddingState('ready');
      } else {
        const stored = sessionStorage.getItem('activeWeddingId');
        const found = stored ? weddings.find(w => w.id === stored) : null;
        if (found) {
          activate(found);
          setWeddingState('ready');
        } else {
          // until a choice is made, default to my own wedding (if any)
          activate(own || null);
          setWeddingState('select');
        }
      }
    } catch (e) {
      console.error('Failed to load weddings', e);
      activate(null);
      setWeddingState('setup');
    } finally {
      setIsLoading(false);
    }
  }, [user, activate]);

  useEffect(() => {
    if (isAuthenticated) {
      resolve();
    } else {
      setWorkspaceOwner(null);
      setIsLoading(false);
      setWeddingState('setup');
    }
  }, [isAuthenticated, resolve]);

  const selectWedding = (wedding) => {
    sessionStorage.setItem('activeWeddingId', wedding.id);
    activate(wedding);
    setWeddingState('ready');
  };

  const refreshWedding = async () => {
    await resolve();
  };

  const canAccessWedding = (wedding) => !!wedding && accessibleWeddings.some(w => w.id === wedding.id);

  const isOwner = !!(activeWedding && user && activeWedding.owner_id === user.id);

  return (
    <WeddingContext.Provider value={{
      activeWedding,
      accessibleWeddings,
      weddingState,
      isLoading,
      selectWedding,
      refreshWedding,
      canAccessWedding,
      isOwner,
      resolve,
    }}>
      {children}
    </WeddingContext.Provider>
  );
}

export function useWedding() {
  const ctx = useContext(WeddingContext);
  if (!ctx) throw new Error('useWedding must be used within WeddingProvider');
  return ctx;
}
