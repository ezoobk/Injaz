export const playNotificationSound = () => {
  try {
    // A simple, pleasant double-beep using Web Audio API
    const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    
    // First beep
    playTone(audioCtx, 659.25, 0); // E5
    // Second beep
    playTone(audioCtx, 880.00, 0.15); // A5

    function playTone(ctx: AudioContext, frequency: number, startTimeOffset: number) {
      const oscillator = ctx.createOscillator();
      const gainNode = ctx.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(ctx.destination);

      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(frequency, ctx.currentTime + startTimeOffset);
      
      // Envelope
      gainNode.gain.setValueAtTime(0, ctx.currentTime + startTimeOffset);
      gainNode.gain.linearRampToValueAtTime(0.3, ctx.currentTime + startTimeOffset + 0.02);
      gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + startTimeOffset + 0.2);

      oscillator.start(ctx.currentTime + startTimeOffset);
      oscillator.stop(ctx.currentTime + startTimeOffset + 0.2);
    }
  } catch (e) {
    console.error('Audio playback failed', e);
  }
};
