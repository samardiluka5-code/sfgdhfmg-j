export interface FootScanResult {
  score: number;
  archType: string;
  details: string;
  recommendations: string[];
  pronationScale: number;
  pronationType: string;
  stabilityScore: number;
  pressureDistribution: string;
  premiumInsights: string[];
}

export interface UserPublicProfile {
  displayName: string;
  bestScore: number;
  isPremium: boolean;
  createdAt: any;
  updatedAt: any;
}
