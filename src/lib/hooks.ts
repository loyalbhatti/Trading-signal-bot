import { useState, useEffect } from 'react';
import { 
  collection, 
  query, 
  onSnapshot, 
  addDoc, 
  updateDoc, 
  deleteDoc,
  doc, 
  serverTimestamp, 
  orderBy, 
  setDoc,
  getDoc,
  writeBatch,
  getDocs
} from 'firebase/firestore';
import { 
  signInWithPopup, 
  GoogleAuthProvider, 
  onAuthStateChanged, 
  User 
} from 'firebase/auth';
import { db, auth } from './firebase';
import { MarketSignal, Trade, SignalDirection } from '../types';

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export const useTradingLogic = () => {
  const [user, setUser] = useState<User | null>(null);
  const [signals, setSignals] = useState<MarketSignal[]>([]);
  const [trades, setTrades] = useState<Trade[]>([]);
  const [balance, setBalance] = useState(10000);
  const [riskPercent, setRiskPercent] = useState(1);
  const [isAutoExecute, setIsAutoExecute] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        // Load or create profile
        const userDocRef = doc(db, 'users', currentUser.uid);
        try {
          const userDoc = await getDoc(userDocRef);
          if (!userDoc.exists()) {
            await setDoc(userDocRef, {
              userId: currentUser.uid,
              balance: 10000,
              riskPerTrade: 1,
              isAutoExecute: false,
            });
          } else {
            const data = userDoc.data();
            setBalance(data.balance);
            setRiskPercent(data.riskPerTrade || 1);
            setIsAutoExecute(data.isAutoExecute || false);
          }
        } catch (error) {
          console.error("Error loading user profile:", error);
          // Don't throw here to avoid sticking in loading state
        }
      }
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  // Listen for changes to balance specifically to stay in sync
  useEffect(() => {
    if (!user) return;
    const userDocRef = doc(db, 'users', user.uid);
    const unsubscribe = onSnapshot(userDocRef, (doc) => {
      if (doc.exists()) {
        const data = doc.data();
        setBalance(data.balance);
      }
    });
    return unsubscribe;
  }, [user]);

  // Sync settings to Firestore
  useEffect(() => {
    if (!user) return;
    const userDocRef = doc(db, 'users', user.uid);
    updateDoc(userDocRef, {
      riskPerTrade: riskPercent,
      isAutoExecute: isAutoExecute
    }).catch(err => console.error("Failed to sync settings:", err));
  }, [user, riskPercent, isAutoExecute]);

  // Listen to Global Signals
  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'signals'), orderBy('timestamp', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const signalData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        timestamp: doc.data().timestamp?.toDate() || new Date(),
      } as MarketSignal));
      setSignals(signalData);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'signals');
    });
    return unsubscribe;
  }, [user]);

  // Listen to User Trades
  useEffect(() => {
    if (!user) return;
    const q = query(
      collection(db, 'users', user.uid, 'trades'), 
      orderBy('timestamp', 'desc')
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const tradeData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        timestamp: doc.data().timestamp?.toDate() || new Date(),
      } as Trade));
      setTrades(tradeData);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `users/${user.uid}/trades`);
    });
    return unsubscribe;
  }, [user]);

  const login = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error("Login failed", error);
    }
  };

  const logout = () => auth.signOut();

  const executeTrade = async (signal: MarketSignal) => {
    if (!user) return;
    
    const riskAmount = balance * (riskPercent / 100);
    const slPips = Math.abs(signal.entry - signal.sl);
    const positionSize = slPips === 0 ? 1 : riskAmount / slPips;

    const tradePath = `users/${user.uid}/trades`;
    try {
      await addDoc(collection(db, 'users', user.uid, 'trades'), {
        userId: user.uid,
        symbol: signal.symbol,
        type: signal.direction,
        entryPrice: signal.entry,
        size: positionSize,
        leverage: signal.leverage || '1x',
        status: 'OPEN',
        pnl: 0,
        timestamp: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, tradePath);
    }
  };

  const closeTrade = async (tradeId: string, exitPrice: number) => {
    if (!user) return;
    const trade = trades.find(t => t.id === tradeId);
    if (!trade) return;

    const pnl = trade.type === SignalDirection.BUY 
      ? (exitPrice - trade.entryPrice) * trade.size
      : (trade.entryPrice - exitPrice) * trade.size;
    
    const tradeRef = doc(db, 'users', user.uid, 'trades', tradeId);
    const userRef = doc(db, 'users', user.uid);

    try {
      await updateDoc(tradeRef, {
        status: 'CLOSED',
        exitPrice,
        pnl,
      });
      await updateDoc(userRef, {
        balance: balance + pnl
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, tradeRef.path);
    }
  };

  const saveSignal = async (signal: MarketSignal) => {
    try {
      await addDoc(collection(db, 'signals'), {
        ...signal,
        timestamp: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'signals');
    }
  };

  const deleteSignal = async (signalId: string) => {
    try {
      await deleteDoc(doc(db, 'signals', signalId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `signals/${signalId}`);
    }
  };

  const clearAllSignals = async () => {
    try {
      const q = query(collection(db, 'signals'));
      const snapshot = await getDocs(q);
      const batch = writeBatch(db);
      snapshot.docs.forEach((doc) => {
        batch.delete(doc.ref);
      });
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, 'signals');
    }
  };

  return {
    user,
    loading,
    login,
    logout,
    signals,
    trades,
    balance,
    riskPercent,
    setRiskPercent,
    isAutoExecute,
    setIsAutoExecute,
    executeTrade,
    closeTrade,
    saveSignal,
    deleteSignal,
    clearAllSignals
  };
};
