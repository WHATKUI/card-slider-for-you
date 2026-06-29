/* ==========================================================================
   PASTEL ROMANTIC AUDIO SYNTHESISER (Web Audio API)
   ========================================================================== */
class RomanticSynth {
    constructor() {
        this.ctx = null;
        this.isPlaying = false;
        this.timeoutIds = [];
        this.activeNodes = [];
    }

    init() {
        if (this.ctx) return;
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AudioContextClass();
        
        // Master Volume (set to low ambient background level)
        this.masterVolume = this.ctx.createGain();
        this.masterVolume.gain.setValueAtTime(0.06, this.ctx.currentTime);
        
        // Soft feedback delay for a spacious, dreamy atmosphere
        this.delay = this.ctx.createDelay(1.0);
        this.delayFeedback = this.ctx.createGain();
        
        this.delay.delayTime.setValueAtTime(0.5, this.ctx.currentTime);
        this.delayFeedback.gain.setValueAtTime(0.35, this.ctx.currentTime);
        
        // Connections
        this.masterVolume.connect(this.ctx.destination);
        this.masterVolume.connect(this.delay);
        this.delay.connect(this.delayFeedback);
        this.delayFeedback.connect(this.delay);
        this.delay.connect(this.ctx.destination);
    }

    playNote(frequency, startTime, duration, type = 'sine', volume = 0.65) {
        if (!this.ctx) return;
        
        const osc = this.ctx.createOscillator();
        const gainNode = this.ctx.createGain();
        
        osc.type = type;
        osc.frequency.setValueAtTime(frequency, startTime);
        
        gainNode.gain.setValueAtTime(0, startTime);
        gainNode.gain.linearRampToValueAtTime(volume, startTime + 0.12); // soft attack
        gainNode.gain.exponentialRampToValueAtTime(0.001, startTime + duration); // decay
        
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(800, startTime);
        filter.frequency.exponentialRampToValueAtTime(280, startTime + duration);
        
        osc.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(this.masterVolume);
        
        osc.start(startTime);
        osc.stop(startTime + duration + 0.1);
        
        this.activeNodes.push(osc);
    }

    start() {
        this.init();
        if (this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
        this.isPlaying = true;
        this.playMelodyLoop();
    }

    stop() {
        this.isPlaying = false;
        this.timeoutIds.forEach(id => clearTimeout(id));
        this.timeoutIds = [];
        this.activeNodes.forEach(node => {
            try { node.stop(); } catch(e) {}
        });
        this.activeNodes = [];
    }

    // Gentle romantic chord progression: Fmaj9 -> Bbmaj9 -> C6 -> Am7
    playMelodyLoop() {
        if (!this.isPlaying) return;
        
        const now = this.ctx.currentTime;
        let t = 0; // Relative time schedule
        
        const chordFmaj9 = [174.61, 220.00, 261.63, 349.23, 392.00];  // F3, A3, C4, F4, G4
        const chordBbmaj9 = [116.54, 233.08, 293.66, 349.23, 440.00]; // Bb2, Bb3, D4, F4, A4
        const chordC6 = [130.81, 261.63, 329.63, 392.00, 440.00];     // C3, C4, E4, G4, A4
        const chordAm7 = [220.00, 261.63, 329.63, 392.00, 523.25];    // A3, C4, E4, G4, C5

        // Chord 1 (Fmaj9) - 4 seconds
        this.playChord(chordFmaj9, now + t, 3.8);
        this.playNote(523.25, now + t + 0.5, 1.2); // C5 melody
        this.playNote(587.33, now + t + 1.5, 1.2); // D5
        this.playNote(659.25, now + t + 2.5, 1.5); // E5
        t += 4.0;
        
        // Chord 2 (Bbmaj9) - 4 seconds
        this.playChord(chordBbmaj9, now + t, 3.8);
        this.playNote(698.46, now + t + 0.0, 1.5); // F5
        this.playNote(587.33, now + t + 1.5, 1.2); // D5
        this.playNote(523.25, now + t + 2.5, 1.5); // C5
        t += 4.0;
        
        // Chord 3 (C6) - 4 seconds
        this.playChord(chordC6, now + t, 3.8);
        this.playNote(392.00, now + t + 0.5, 1.2); // G4
        this.playNote(440.00, now + t + 1.5, 1.2); // A4
        this.playNote(523.25, now + t + 2.5, 1.5); // C5
        t += 4.0;
        
        // Chord 4 (Am7) - 4 seconds
        this.playChord(chordAm7, now + t, 3.8);
        this.playNote(587.33, now + t + 0.0, 1.0); // D5
        this.playNote(523.25, now + t + 1.0, 1.0); // C5
        this.playNote(440.00, now + t + 2.0, 2.0); // A4
        t += 4.0;

        const loopMs = t * 1000;
        const timeoutId = setTimeout(() => this.playMelodyLoop(), loopMs);
        this.timeoutIds.push(timeoutId);
    }

    playChord(freqs, startTime, duration) {
        freqs.forEach((freq, idx) => {
            this.playNote(freq, startTime + (idx * 0.08), duration - (idx * 0.08), 'triangle');
        });
    }

    // Play a sparkly ascending chime/windchime sound when heart is tapped
    playChime() {
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const notes = [523.25, 659.25, 783.99, 987.77, 1318.51]; // C5, E5, G5, B5, E6
        
        notes.forEach((freq, idx) => {
            this.playNote(freq, now + (idx * 0.06), 1.0, 'sine', 0.8);
        });
    }
}

const romanticSynth = new RomanticSynth();

/* ==========================================================================
   CANVAS ANIMATION (Falling Hearts)
   ========================================================================== */
const canvas = document.getElementById('heartCanvas');
const ctx = canvas.getContext('2d');

let hearts = [];
let maxHearts = 35;
let isHeartRain = false; // Flag to speed up and increase hearts

function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

class HeartParticle {
    constructor(isExplosion = false, x = 0, y = 0) {
        this.isExplosion = isExplosion;
        this.reset(x, y);
    }

    reset(x = 0, y = 0) {
        if (this.isExplosion) {
            this.x = x;
            this.y = y;
            const angle = Math.random() * Math.PI * 2;
            const speed = Math.random() * 5 + 3;
            this.vx = Math.cos(angle) * speed;
            this.vy = Math.sin(angle) * speed;
            this.size = Math.random() * 8 + 5;
            this.alpha = 1.0;
            this.decay = Math.random() * 0.02 + 0.015;
        } else {
            this.x = Math.random() * canvas.width;
            this.y = -Math.random() * 100 - 20;
            this.vx = Math.random() * 0.6 - 0.3;
            
            // Heart rain speed vs normal speed
            if (isHeartRain) {
                this.vy = Math.random() * 2.2 + 1.8; // fall faster
                this.size = Math.random() * 14 + 7;   // slightly larger
                this.alpha = Math.random() * 0.6 + 0.4;
            } else {
                this.vy = Math.random() * 1.0 + 0.5; // normal speed
                this.size = Math.random() * 12 + 6;
                this.alpha = Math.random() * 0.5 + 0.3;
            }
            this.decay = 0;
        }
        
        this.rotation = Math.random() * Math.PI;
        this.rotationSpeed = (Math.random() - 0.5) * 0.015;
        this.swaySpeed = Math.random() * 0.02 + 0.01;
        this.swayAmount = Math.random() * 1.0 + 0.3;
        this.swayTime = Math.random() * 100;
        
        // Pink and red hues
        const colors = [
            'rgba(255, 71, 126, ', 
            'rgba(255, 133, 161, ', 
            'rgba(255, 182, 193, ', 
            'rgba(201, 24, 74, '
        ];
        this.color = colors[Math.floor(Math.random() * colors.length)];
    }

    update() {
        if (this.isExplosion) {
            this.x += this.vx;
            this.y += this.vy;
            this.alpha -= this.decay;
            if (this.alpha <= 0) return false;
        } else {
            this.y += this.vy;
            this.swayTime += this.swaySpeed;
            this.x += this.vx + Math.sin(this.swayTime) * this.swayAmount;
            this.rotation += this.rotationSpeed;

            if (this.y > canvas.height - 80) {
                this.alpha -= 0.01;
            }

            if (this.y > canvas.height || this.x < -20 || this.x > canvas.width + 20 || this.alpha <= 0) {
                this.reset();
            }
        }
        return true;
    }

    draw() {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rotation);
        ctx.globalAlpha = this.alpha;
        ctx.fillStyle = this.color + '1)';
        
        // Draw Heart
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(-this.size/2, -this.size/2, -this.size, this.size/3, 0, this.size);
        ctx.bezierCurveTo(this.size, this.size/3, this.size/2, -this.size/2, 0, 0);
        ctx.fill();
        ctx.restore();
    }
}

function initCanvas() {
    for (let i = 0; i < maxHearts; i++) {
        const h = new HeartParticle();
        h.y = Math.random() * canvas.height;
        hearts.push(h);
    }
}

function animateCanvas() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    hearts = hearts.filter(h => {
        const active = h.update();
        if (active) h.draw();
        return active;
    });

    requestAnimationFrame(animateCanvas);
}

function triggerBurst(x, y) {
    const burstCount = isHeartRain ? 40 : 25;
    for (let i = 0; i < burstCount; i++) {
        hearts.push(new HeartParticle(true, x, y));
    }
}

initCanvas();
animateCanvas();

// Heart burst on user screen click
window.addEventListener('click', (e) => {
    // Avoid double burst when clicking the heartbeat button
    if (e.target.tagName !== 'BUTTON' && !e.target.closest('#btnTapHeart')) {
        triggerBurst(e.clientX, e.clientY);
    }
});

/* ==========================================================================
   CAROUSEL/SLIDER SWIPE CONTROLLER
   ========================================================================== */
let currentIdx = 0;
const totalSlides = 5; // Updated to 5 slides
const track = document.getElementById('slidesTrack');
const dots = document.querySelectorAll('.dot');

function updateSlider() {
    track.style.transform = `translateX(-${currentIdx * 20}%)`; // 100/5 = 20%
    dots.forEach((dot, idx) => {
        dot.classList.toggle('active', idx === currentIdx);
    });
}

// Dots navigation clicks
dots.forEach(dot => {
    dot.addEventListener('click', () => {
        currentIdx = parseInt(dot.getAttribute('data-index'));
        updateSlider();
        
        // Play tiny burst on dots
        const rect = dot.getBoundingClientRect();
        triggerBurst(rect.left + rect.width/2, rect.top + rect.height/2);
    });
});

// Touch and Drag swipe engine
let startX = 0;
let isDragging = false;

function getPositionX(event) {
    return event.type.includes('mouse') ? event.pageX : event.touches[0].clientX;
}

function dragStart(e) {
    startX = getPositionX(e);
    isDragging = true;
}

function dragMove(e) {
    if (!isDragging) return;
}

function dragEnd(e) {
    if (!isDragging) return;
    isDragging = false;
    
    const endX = e.type.includes('mouse') ? e.pageX : e.changedTouches[0].clientX;
    const diff = endX - startX;
    
    // threshold: 50px swipe
    if (diff < -50) {
        if (currentIdx < totalSlides - 1) {
            currentIdx++;
            updateSlider();
            triggerBurst(window.innerWidth/2, window.innerHeight/2);
        }
    } else if (diff > 50) {
        if (currentIdx > 0) {
            currentIdx--;
            updateSlider();
            triggerBurst(window.innerWidth/2, window.innerHeight/2);
        }
    }
}

// Attach Touch Events
track.addEventListener('touchstart', dragStart);
track.addEventListener('touchmove', dragMove);
track.addEventListener('touchend', dragEnd);

// Attach Mouse Events (Desktop Dragging support)
track.addEventListener('mousedown', dragStart);
track.addEventListener('mousemove', dragMove);
track.addEventListener('mouseup', dragEnd);
track.addEventListener('mouseleave', dragEnd);

/* ==========================================================================
   WELCOME SCREEN HANDLER & MUSIC
   ========================================================================== */
const welcomeOverlay = document.getElementById('welcomeOverlay');
const appContainer = document.getElementById('appContainer');
const musicToggle = document.getElementById('musicToggle');

welcomeOverlay.addEventListener('click', () => {
    // Fade out overlay
    welcomeOverlay.style.opacity = '0';
    
    // Play romantic synth
    romanticSynth.start();
    musicToggle.classList.add('playing');
    musicToggle.querySelector('.music-tooltip').innerText = 'Jeda Musik 🎵';
    
    setTimeout(() => {
        welcomeOverlay.classList.add('hidden');
        appContainer.classList.remove('hidden');
        
        // Spark initial hearts on opening
        triggerBurst(window.innerWidth/2, window.innerHeight/2);
    }, 800);
});

musicToggle.addEventListener('click', () => {
    if (romanticSynth.isPlaying) {
        romanticSynth.stop();
        musicToggle.classList.remove('playing');
        musicToggle.querySelector('.music-tooltip').innerText = 'Putar Musik 🎵';
    } else {
        romanticSynth.start();
        musicToggle.classList.add('playing');
        musicToggle.querySelector('.music-tooltip').innerText = 'Jeda Musik 🎵';
    }
    const rect = musicToggle.getBoundingClientRect();
    triggerBurst(rect.left + rect.width/2, rect.top + rect.height/2);
});

/* ==========================================================================
   HALAMAN 5 INTERACTIVE TAP HEART & RAIN EFFECTS
   ========================================================================== */
const btnTapHeart = document.getElementById('btnTapHeart');
const penutupInteract = document.getElementById('penutupInteract');
const penutupFinal = document.getElementById('penutupFinal');

btnTapHeart.addEventListener('click', (e) => {
    e.stopPropagation(); // prevent document click listener
    
    // 1. Play sweet chimes sounds
    romanticSynth.playChime();
    
    // 2. Trigger heavy heart particles rain!
    isHeartRain = true;
    
    // Push 50 more falling hearts to create a heavy rain effect instantly
    for (let i = 0; i < 55; i++) {
        const p = new HeartParticle();
        p.y = -Math.random() * canvas.height; // distribute above screen
        hearts.push(p);
    }
    
    // Explosion on button coordinate
    const rect = btnTapHeart.getBoundingClientRect();
    triggerBurst(rect.left + rect.width/2, rect.top + rect.height/2);
    
    // 3. Smooth transition to Final Message
    penutupInteract.style.opacity = '0';
    penutupInteract.style.transform = 'scale(0.8)';
    
    setTimeout(() => {
        penutupInteract.classList.add('hidden');
        
        // Reveal final message card
        penutupFinal.classList.remove('hidden-opacity-slide');
        setTimeout(() => {
            penutupFinal.style.opacity = '1';
            penutupFinal.style.transform = 'scale(1)';
        }, 50);
        
        // Continuous central bursts
        let intervalCount = 0;
        const burstInterval = setInterval(() => {
            triggerBurst(window.innerWidth / 2, window.innerHeight / 2 - 50);
            intervalCount++;
            if (intervalCount >= 6) {
                clearInterval(burstInterval);
            }
        }, 600);
        
    }, 400);
});
