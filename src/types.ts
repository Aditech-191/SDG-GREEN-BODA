/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Driver {
  id: string;
  name: string;
  phone: string;
  status: 'active' | 'offline' | 'busy';
  rating: number;
  ratingsCount: number;
  schedule: string[]; // Shift timings e.g., ["Monday Morning Shift", "Wednesday Afternoon Shift"]
  currentLocation: { lat: number; lng: number };
  avatar: string;
  plateNumber: string;
  co2SavedKg: number; // Sustainable metrics of carbon emissions reduced by eco-optimized routes
  fuelType: 'electric' | 'hybrid' | 'petrol';
}

export interface Trip {
  id: string;
  commuterId: string;
  driverId: string;
  driverName?: string;
  driverPhone?: string;
  driverPlate?: string;
  startName: string;
  endName: string;
  startCoords: { lat: number; lng: number };
  endCoords: { lat: number; lng: number };
  distanceKm: number;
  baseFare: number;
  surgeFactor: number;
  totalFare: number;
  trafficLevel: 'low' | 'moderate' | 'heavy';
  status: 'pending' | 'accepted' | 'in_progress' | 'completed' | 'cancelled';
  timestamp: string;
  paymentMethod: 'mobile_money' | 'card' | 'cash';
  paymentStatus: 'pending' | 'paid' | 'failed';
  routeCoordinates: { lat: number; lng: number }[]; // Optimized route nodes
}

export interface Feedback {
  id: string;
  userEmail: string;
  rating: number;
  comment: string;
  category: 'safety' | 'driver' | 'pricing' | 'route' | 'general';
  sentiment: 'positive' | 'neutral' | 'negative';
  aiSummary: string;
  timestamp: string;
}

export interface OperationalInsight {
  overallSentiment: string;
  safetyScore: number; // 0-100 based on safety feedback
  operationalRating: number; // 0-5
  topComplaints: string[];
  proposedFixes: string[];
  hotspots: string[]; // Traffic/congestion regions reported
}

export interface SafetyAssistantResponse {
  detectedLanguage: string;
  englishTranslation: string;
  responseMessage: string;
  isEmergency: boolean;
  recommendedSteps: string[];
}
