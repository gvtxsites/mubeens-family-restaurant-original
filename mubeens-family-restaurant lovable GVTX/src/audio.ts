/**
 * Web Audio-based sound system for Mubeen's Family Restaurant.
 * Configured with subtle, mechanical computer keyboard click sounds.
 */

let audioCtx: AudioContext | null = null;

function getAudioContext() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
  }
  return audioCtx;
}

/**
 * Plays a clean, crisp mechanical keyboard chiclet-style key press click.
 * Extremely modern, subtle, and pleasant.
 */
export function playSoftChime() {
  try {
    const ctx = getAudioContext();
    if (ctx.state === 'suspended') {
      ctx.resume();
    }
    
    const now = ctx.currentTime;
    
    // Primary tactile mechanical click component (High-mid pulse)
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(1450, now);
    osc1.frequency.exponentialRampToValueAtTime(180, now + 0.04);
    
    gain1.gain.setValueAtTime(0.0, now);
    gain1.gain.linearRampToValueAtTime(0.06, now + 0.001); // Instant tactile bounce attack
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.035); // Fast mechanical release
    
    osc1.start(now);
    osc1.stop(now + 0.05);

    // Tactile plastic friction snap component (High frequency tick)
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(2800, now);
    osc2.frequency.exponentialRampToValueAtTime(900, now + 0.015);
    
    gain2.gain.setValueAtTime(0.0, now);
    gain2.gain.linearRampToValueAtTime(0.04, now + 0.001);
    gain2.gain.exponentialRampToValueAtTime(0.0001, now + 0.015);
    
    osc2.start(now);
    osc2.stop(now + 0.02);
  } catch (error) {
    // Fail silently in case browser security settings block audio
    console.debug('Keyboard switch click audio trace:', error);
  }
}

/**
 * Plays a gentle, cinematic, warm ambient swelling sound for the startup intro.
 * Layers multiple soft oscillators to form a luxurious chord.
 */
export function playCinematicSwell() {
  try {
    const ctx = getAudioContext();
    if (ctx.state === 'suspended') {
      ctx.resume();
    }
    
    const now = ctx.currentTime;
    
    // Warm majestic chord frequencies (A major 7 / A9 chord in a quiet spread)
    const freqs = [220.00, 277.18, 329.63, 440.00, 554.37];
    
    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const delay = idx * 0.12; // staggered arpeggio effect
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + delay);
      
      // Gentle swell effect
      gain.gain.setValueAtTime(0.0, now + delay);
      gain.gain.linearRampToValueAtTime(0.04, now + delay + 0.6); // very soft
      gain.gain.exponentialRampToValueAtTime(0.001, now + delay + 2.2);
      
      osc.start(now + delay);
      osc.stop(now + delay + 2.4);
    });
  } catch (error) {
    console.debug('Cinematic audio block:', error);
  }
}
