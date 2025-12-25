'use client';

import React, { createContext, useContext, useEffect, useState, useCallback, ReactNode } from 'react';
import type { IDataLayer, IUnitOfWork } from '../repositories/interfaces';
import { IndexedDBDataLayer } from './indexeddb';

interface DataLayerContextType {
  dataLayer: IDataLayer | null;
  unitOfWork: IUnitOfWork | null;
  isLoading: boolean;
  error: Error | null;
  reinitialize: () => Promise<void>;
}

const DataLayerContext = createContext<DataLayerContextType | null>(null);

interface DataLayerProviderProps {
  children: ReactNode;
}

export function DataLayerProvider({ children }: DataLayerProviderProps) {
  const [dataLayer, setDataLayer] = useState<IDataLayer | null>(null);
  const [unitOfWork, setUnitOfWork] = useState<IUnitOfWork | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const initialize = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const dl = new IndexedDBDataLayer();
      await dl.initialize();
      setDataLayer(dl);
      setUnitOfWork(dl.getUnitOfWork());
    } catch (err) {
      console.error('Failed to initialize data layer:', err);
      setError(err instanceof Error ? err : new Error('Failed to initialize database'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  const reinitialize = useCallback(async () => {
    if (dataLayer) {
      await dataLayer.close();
    }
    await initialize();
  }, [dataLayer, initialize]);

  useEffect(() => {
    initialize();

    return () => {
      if (dataLayer) {
        dataLayer.close();
      }
    };
  }, []);

  return (
    <DataLayerContext.Provider value={{ dataLayer, unitOfWork, isLoading, error, reinitialize }}>
      {children}
    </DataLayerContext.Provider>
  );
}

export function useDataLayer(): DataLayerContextType {
  const context = useContext(DataLayerContext);
  if (!context) {
    throw new Error('useDataLayer must be used within a DataLayerProvider');
  }
  return context;
}

export function useUnitOfWork(): IUnitOfWork {
  const { unitOfWork, isLoading, error } = useDataLayer();
  if (isLoading) {
    throw new Error('Data layer is still loading');
  }
  if (error) {
    throw error;
  }
  if (!unitOfWork) {
    throw new Error('Unit of work is not available');
  }
  return unitOfWork;
}
