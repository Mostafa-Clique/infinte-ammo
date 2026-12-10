// Speaking voices for the cast. pitch and rate feed SpeechSynthesis (pitch 0-2, rate ~0.5-2).
// Listed most-heard first: Jin keeps a voice to himself where the browser has two or more of his kind,
// and the rest share the others in turn.
// sex picks from the browser's female/male voices when it can tell them apart; 'any' takes whatever is left.
// blip is the per-word blip pitch (Hz) used when the browser has no speech voices at all.

/** like: share another speaker's voice (pitch and rate still differ). */
export interface VoiceProfile { sex: 'm' | 'f' | 'any'; pitch: number; rate: number; blip: number; like?: string }

export const CAST_VOICES: Record<string, VoiceProfile> = {
  Jin: { sex: 'm', pitch: 1.0, rate: 1.0, blip: 220 },
  Celeste: { sex: 'f', pitch: 1.3, rate: 1.08, blip: 330 },
  'Uncle Harlow': { sex: 'm', pitch: 0.7, rate: 0.92, blip: 140 },
  'Brax Tolle': { sex: 'm', pitch: 0.9, rate: 1.1, blip: 180 },
  SYSTEM: { sex: 'any', pitch: 1.5, rate: 1.1, blip: 880 },
  'Aunt Vera': { sex: 'f', pitch: 1.05, rate: 1.0, blip: 260 },
  'Echo of Jin': { sex: 'm', pitch: 0.8, rate: 0.9, blip: 200, like: 'Jin' },
  Monument: { sex: 'm', pitch: 0.4, rate: 0.8, blip: 90 },
  'Foreman Skeeve': { sex: 'm', pitch: 1.2, rate: 1.15, blip: 160 },
  'Goblin Commander': { sex: 'm', pitch: 0.5, rate: 0.9, blip: 110 },
  'Grave Warden': { sex: 'm', pitch: 0.35, rate: 0.82, blip: 100 },
  Announcer: { sex: 'any', pitch: 1.1, rate: 1.12, blip: 240 },
  'Examiner Vos': { sex: 'm', pitch: 0.75, rate: 0.95, blip: 150 },
  'Director Malvane': { sex: 'm', pitch: 0.85, rate: 0.95, blip: 150 },
  Association: { sex: 'any', pitch: 1.0, rate: 1.0, blip: 240 },
  'The Administrator': { sex: 'any', pitch: 0.6, rate: 0.85, blip: 120 },
  'QA Tester #4': { sex: 'm', pitch: 1.2, rate: 1.2, blip: 280 },
  'Pharaoh Ankhet': { sex: 'm', pitch: 0.6, rate: 0.85, blip: 130 },
  'Old Wang': { sex: 'm', pitch: 0.8, rate: 0.88, blip: 150 },
  'The Rift Herald': { sex: 'any', pitch: 0.5, rate: 0.85, blip: 110 },
  'Shadow Assassin': { sex: 'any', pitch: 0.9, rate: 1.05, blip: 200 },
  'Iron Tiger': { sex: 'm', pitch: 0.6, rate: 0.95, blip: 120 },
  'Blood Raven': { sex: 'any', pitch: 0.8, rate: 1.0, blip: 170 },
  'Ghost Hand': { sex: 'any', pitch: 0.9, rate: 0.95, blip: 190 },
  'Night Crow Spy': { sex: 'any', pitch: 1.1, rate: 1.1, blip: 210 },
  'The Rift Tyrant': { sex: 'm', pitch: 0.3, rate: 0.8, blip: 90 },
  'The Patch Daemon': { sex: 'any', pitch: 1.6, rate: 1.15, blip: 400 },
  'Ophan, the Firewall': { sex: 'any', pitch: 1.4, rate: 0.9, blip: 500 },
  'Chen Hao': { sex: 'm', pitch: 1.05, rate: 1.05, blip: 210 },
  Crowd: { sex: 'any', pitch: 1.0, rate: 1.1, blip: 240 },
  'War God Recruiter': { sex: 'm', pitch: 0.7, rate: 1.0, blip: 150 },
  'Military Recruiter': { sex: 'm', pitch: 0.8, rate: 1.05, blip: 160 },
  'Longdu Recruiter': { sex: 'any', pitch: 1.1, rate: 1.05, blip: 220 },
  'All recruiters': { sex: 'any', pitch: 1.0, rate: 1.15, blip: 240 },
};

export const DEFAULT_VOICE: VoiceProfile = { sex: 'any', pitch: 1.0, rate: 1.0, blip: 200 };
