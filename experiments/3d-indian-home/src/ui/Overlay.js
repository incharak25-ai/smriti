/**
 * UI Overlay Management
 * Renders HUD, camera preset pills, environmental sliders, and cognitive memory cards
 */

export function setupUIOverlay({
  lightingController,
  curtainController,
  steamController,
  interactionManager,
  audioController,
  controls
}) {
  const container = document.getElementById('ui-root');

  container.innerHTML = `
    <!-- Top Navigation Bar -->
    <header class="top-bar glass-panel">
      <div class="brand-section">
        <h1 class="brand-title">स्मृति • Smriti</h1>
        <span class="brand-badge">3D Home Prototype</span>
      </div>
      <div class="top-actions">
        <div class="time-badge" id="time-display">
          <span>☀️</span>
          <span id="time-text">06:45 AM</span>
        </div>
        <button id="btn-return" class="btn-return" title="Exit prototype and return to Smriti">
          <span>←</span>
          <span>Return to Smriti</span>
        </button>
      </div>
    </header>

    <!-- Bottom HUD & View Controls -->
    <div class="bottom-hud">
      <!-- Camera Presets -->
      <nav class="preset-pills glass-panel" aria-label="Camera Views">
        <button class="pill-btn active" data-preset="overview">
          <span>🌅</span> Room Overview
        </button>
        <button class="pill-btn" data-preset="table">
          <span>☕</span> Chai Table
        </button>
        <button class="pill-btn" data-preset="window">
          <span>🪟</span> Morning Window
        </button>
        <button class="pill-btn" data-preset="plants">
          <span>🪴</span> Tulsi & Urli
        </button>
      </nav>

      <!-- Environmental Adjustment Strip -->
      <div class="controls-strip glass-panel">
        <div class="control-item" title="Adjust morning sun position">
          <span>☀️ Sun Time</span>
          <input type="range" id="sun-slider" min="6.0" max="9.0" step="0.1" value="6.75">
        </div>

        <div class="control-item" title="Adjust morning breeze strength">
          <span>🍃 Breeze</span>
          <input type="range" id="breeze-slider" min="0.2" max="2.0" step="0.1" value="1.0">
        </div>

        <div class="control-item" title="Hot tea steam">
          <span>♨️ Steam</span>
          <input type="range" id="steam-slider" min="0" max="2.0" step="0.1" value="1.0">
        </div>

        <button id="btn-audio" class="icon-btn" title="Toggle peaceful morning birdsong and breeze sounds">
          <span id="audio-icon">🔇</span>
          <span id="audio-label">Sound Off</span>
        </button>
      </div>
    </div>

    <!-- Object Inspection Memory Card Modal -->
    <div id="memory-modal" class="modal-backdrop">
      <div class="modal-card glass-panel">
        <div class="modal-header">
          <h2 id="modal-title" class="modal-title">Object Title</h2>
          <button id="modal-close-btn" class="modal-close">&times;</button>
        </div>
        <p id="modal-body" class="modal-body">Object description goes here.</p>
        <div class="memory-prompt">
          <strong>💭 Smriti Cognitive Memory Reflection:</strong>
          <p id="modal-reflection" style="margin-top: 4px;">Reflective question...</p>
        </div>
        <button id="modal-ok-btn" class="modal-action-btn">Close Reflection</button>
      </div>
    </div>
  `;

  // 1. Preset Buttons
  const presetButtons = container.querySelectorAll('.pill-btn');
  presetButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      presetButtons.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const preset = btn.getAttribute('data-preset');
      interactionManager.moveToPreset(preset, controls);
    });
  });

  // 2. Sunlight Slider
  const sunSlider = document.getElementById('sun-slider');
  const timeText = document.getElementById('time-text');
  sunSlider.addEventListener('input', (e) => {
    const hour = parseFloat(e.target.value);
    lightingController.setTimeOfDay(hour);

    const wholeHour = Math.floor(hour);
    const minutes = Math.floor((hour - wholeHour) * 60);
    const minStr = minutes < 10 ? '0' + minutes : minutes;
    const hourStr = wholeHour < 10 ? '0' + wholeHour : wholeHour;
    timeText.textContent = `${hourStr}:${minStr} AM`;
  });

  // 3. Breeze Slider
  const breezeSlider = document.getElementById('breeze-slider');
  breezeSlider.addEventListener('input', (e) => {
    const val = parseFloat(e.target.value);
    curtainController.setBreeze(val, val);
  });

  // 4. Steam Slider
  const steamSlider = document.getElementById('steam-slider');
  steamSlider.addEventListener('input', (e) => {
    const val = parseFloat(e.target.value);
    steamController.setIntensity(val);
  });

  // 5. Audio Toggle Button
  const btnAudio = document.getElementById('btn-audio');
  const audioIcon = document.getElementById('audio-icon');
  const audioLabel = document.getElementById('audio-label');
  let audioActive = false;

  btnAudio.addEventListener('click', () => {
    audioActive = audioController.toggle();
    if (audioActive) {
      btnAudio.classList.add('active');
      audioIcon.textContent = '🔊';
      audioLabel.textContent = 'Sound On';
    } else {
      btnAudio.classList.remove('active');
      audioIcon.textContent = '🔇';
      audioLabel.textContent = 'Sound Off';
    }
  });

  // 6. Return / Exit Button
  const btnReturn = document.getElementById('btn-return');
  btnReturn.addEventListener('click', () => {
    const confirmExit = confirm(
      'Return to Smriti application dashboard?\n(The 3D environment prototype is completely isolated and your session in Smriti will continue).'
    );
    if (confirmExit) {
      // In standalone dev, go to localhost:5173 or relative
      window.location.href = 'http://localhost:5173/patient';
    }
  });

  // 7. Memory Reflection Modal Handling
  const modal = document.getElementById('memory-modal');
  const modalTitle = document.getElementById('modal-title');
  const modalBody = document.getElementById('modal-body');
  const modalReflection = document.getElementById('modal-reflection');
  const modalClose = document.getElementById('modal-close-btn');
  const modalOk = document.getElementById('modal-ok-btn');

  const reflections = {
    chai: 'Take a slow, deep breath. Can you recall the comforting aroma of ginger (adrak) and cardamom (elaichi) boiling in milk on quiet, brisk mornings with family?',
    kettle: 'Do you remember the distinctive clatter of the brass kettle lid or the sound of tea being poured into glasses at the breakfast table?',
    urli: 'Fresh marigolds and water in an urli have brought auspicious freshness to verandas for generations. What flowers were your favorite to pick in the garden?',
    tulsi: 'In Indian mornings, offering water to Tulsi and taking in its fresh herbal scent is a cherished ritual. What morning routine always brought you the greatest peace?'
  };

  function openModal(data) {
    modalTitle.textContent = data.title || 'Interactive Object';
    modalBody.textContent = data.description || '';
    modalReflection.textContent = reflections[data.objectType] || 'What memories does this morning object bring to mind for you?';
    modal.classList.add('open');
  }

  function closeModal() {
    modal.classList.remove('open');
  }

  modalClose.addEventListener('click', closeModal);
  modalOk.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  return {
    showObjectDetails: openModal
  };
}
