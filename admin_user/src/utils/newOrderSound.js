// A short two-note chime for new orders, made in the browser (no sound file needed).
const KEY = "orderSound"
let audio = null

// Browsers only allow sound after the first click or key press on the page.
const unlock = () => {
  audio ??= new AudioContext()
  if (audio.state==="suspended") audio.resume()
}
if (window.AudioContext) {
  window.addEventListener("pointerdown",unlock)
  window.addEventListener("keydown",unlock)
}

export const isSoundOn = () => localStorage.getItem(KEY)!=="off"
export const saveSoundOn = (on) => localStorage.setItem(KEY,on ? "on" : "off")

export const playChime = () => {
  if (audio?.state!=="running") return
  for (const [index,frequency] of [660,880].entries()) {
    const start = audio.currentTime+index*0.18
    const tone = audio.createOscillator()
    const volume = audio.createGain()
    tone.frequency.value = frequency
    volume.gain.setValueAtTime(0.0001,start)
    volume.gain.exponentialRampToValueAtTime(0.3,start+0.02)
    volume.gain.exponentialRampToValueAtTime(0.0001,start+0.5)
    tone.connect(volume).connect(audio.destination)
    tone.start(start)
    tone.stop(start+0.5)
  }
}
