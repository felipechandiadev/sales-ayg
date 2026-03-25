'use client';

import { useState, useEffect } from 'react';

export interface CommuneOption {
  id: string;
  label: string;
}

// Mapping de nombres de región a enum keys del backend
const REGION_KEY_MAP: Record<string, string> = {
  'Región de Arica y Parinacota': 'ARICA_Y_PARINACOTA',
  'Región de Tarapacá': 'TARAPACA',
  'Región de Antofagasta': 'ANTOFAGASTA',
  'Región de Atacama': 'ATACAMA',
  'Región de Coquimbo': 'COQUIMBO',
  'Región de Valparaíso': 'VALPARAISO',
  'Región del Libertador General Bernardo O´Higgins': 'OHIGGINS',
  'Región del Maule': 'MAULE',
  'Región de Ñuble': 'ÑUBLE',
  'Región del Biobío': 'BIOBIO',
  'Región de La Araucanía': 'ARAUCANIA',
  'Región de Los Ríos': 'LOS_RIOS',
  'Región de Los Lagos': 'LOS_LAGOS',
  'Región de Aysén del General Carlos Ibáñez del Campo': 'AYSEN',
  'Región de Magallanes y de la Antártica Chilena': 'MAGALLANES',
  'Región Metropolitana de Santiago': 'METROPOLITANA',
};

export function useCommunes(regionName: string | null) {
  const [communes, setCommunes] = useState<CommuneOption[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!regionName) {
      setCommunes([]);
      return;
    }

    // Obtener el enum key del nombre de región
    const regionKey = REGION_KEY_MAP[regionName];
    if (!regionKey) {
      setError('Región no válida');
      setCommunes([]);
      return;
    }

    const fetchCommunes = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const response = await fetch(`/api/regions/${regionKey}/communes`);
        if (!response.ok) {
          throw new Error('Failed to fetch communes');
        }
        
        // El backend devuelve un array directo de strings
        const data = await response.json();
        const communeArray = Array.isArray(data) ? data : data.communes || [];
        
        // Convertir array de strings a array de opciones
        const communeOptions: CommuneOption[] = communeArray.map((commune: string) => ({
          id: commune,
          label: commune,
        }));
        
        setCommunes(communeOptions);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Error desconocido');
        setCommunes([]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchCommunes();
  }, [regionName]);

  return { communes, isLoading, error };
}
