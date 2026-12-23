// App-only extras: real haptics on iPhone, then the game itself.
import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
if (Capacitor.isNativePlatform()) { try { Object.defineProperty(navigator, 'vibrate', { value: ms => { Haptics.impact({ style: ms > 40 ? ImpactStyle.Heavy : ImpactStyle.Light }).catch(() => {}); return true; } }); } catch {} }
import('./game.js');
