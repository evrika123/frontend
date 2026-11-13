export type FacilityType = 'FOOTBALL' | 'TENNIS' | 'POOL' | 'FITNESS';

export interface Facility {
  id: string;
  name: string;
  type: FacilityType;
  maxCapacity: number;
  isExclusive: boolean;
  createdAt: string;
}

