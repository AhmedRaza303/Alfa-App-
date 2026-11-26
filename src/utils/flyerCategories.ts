import { FlyerCategory, AppLanguage } from '../types';

export const FLYER_CATEGORIES: {
  id: FlyerCategory;
  labelEn: string;
  labelEs: string;
}[] = [
  { id: 'work_injury', labelEn: 'Work Injury', labelEs: 'Accidente Laboral' },
  { id: 'car_accident', labelEn: 'Car Accident', labelEs: 'Accidente de Auto' },
  { id: 'truck_accident', labelEn: 'Truck Accident', labelEs: 'Accidente de Camión' },
  { id: 'motorcycle_accident', labelEn: 'Motorcycle Accident', labelEs: 'Accidente de Motocicleta' }
];

const LEAD_TYPE_IDS = new Set<string>(FLYER_CATEGORIES.map((c) => c.id));

/** True only for types offered on the New Lead form. */
export function isLeadType(id: string | undefined | null): id is FlyerCategory {
  return !!id && LEAD_TYPE_IDS.has(id);
}

export function getFlyerCategoryLabel(
  id: FlyerCategory | string,
  lang: AppLanguage = 'en'
): string {
  const found = FLYER_CATEGORIES.find((c) => c.id === id);
  if (!found) return '';
  return lang === 'es' ? found.labelEs : found.labelEn;
}
