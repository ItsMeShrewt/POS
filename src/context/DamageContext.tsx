import React, { createContext, useContext, useState, useEffect } from 'react';
import { Damage } from '../types';

interface DamageContextType {
  damages: Damage[];
  addDamage: (damage: Omit<Damage, 'id' | 'createdAt'>) => void;
  updateDamage: (id: number, updates: Partial<Damage>) => void;
  deleteDamage: (id: number) => void;
  approveDamage: (id: number) => void;
  rejectDamage: (id: number) => void;
}

const DamageContext = createContext<DamageContextType | undefined>(undefined);

export const DamageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [damages, setDamages] = useState<Damage[]>(() => {
    const saved = localStorage.getItem('damages');
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    localStorage.setItem('damages', JSON.stringify(damages));
  }, [damages]);

  const addDamage = (damage: Omit<Damage, 'id' | 'createdAt'>) => {
    const newDamage: Damage = {
      ...damage,
      id: Date.now(),
      createdAt: new Date(),
    };
    setDamages([...damages, newDamage]);
  };

  const updateDamage = (id: number, updates: Partial<Damage>) => {
    setDamages(damages.map(damage =>
      damage.id === id ? { ...damage, ...updates } : damage
    ));
  };

  const deleteDamage = (id: number) => {
    setDamages(damages.filter(damage => damage.id !== id));
  };

  const approveDamage = (id: number) => {
    setDamages(damages.map(damage =>
      damage.id === id
        ? { ...damage, status: 'approved', approvedAt: new Date() }
        : damage
    ));
  };

  const rejectDamage = (id: number) => {
    setDamages(damages.map(damage =>
      damage.id === id
        ? { ...damage, status: 'rejected', approvedAt: new Date() }
        : damage
    ));
  };

  return (
    <DamageContext.Provider
      value={{
        damages,
        addDamage,
        updateDamage,
        deleteDamage,
        approveDamage,
        rejectDamage,
      }}
    >
      {children}
    </DamageContext.Provider>
  );
};

export const useDamages = () => {
  const context = useContext(DamageContext);
  if (context === undefined) {
    throw new Error('useDamages must be used within a DamageProvider');
  }
  return context;
};
