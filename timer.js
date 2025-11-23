document.addEventListener('DOMContentLoaded', function () {
    const timerDisplay = document.getElementById('timer-display');
    const startTimerBtn = document.getElementById('start-timer-btn');
    const panelTitle = document.getElementById('panel-title');
    const leftPanel = document.querySelector('.left-panel');
    const timeUpOverlay = document.getElementById('time-up-overlay');
    const resetTimerBtn = document.getElementById('reset-timer-btn');

    // Ensure there is a visible work label under the panel title. If an element already
    // exists (maybe created previously), reuse it. Otherwise create a new one.
    let workLabel = document.getElementById('work-label') || document.getElementById('collection-label');
    if (!workLabel) {
        workLabel = document.createElement('div');
        workLabel.id = 'work-label';
        workLabel.textContent = 'Waktu pengerjaan';
        workLabel.style.textAlign = 'center';
        const panelTitleSize = window.getComputedStyle(panelTitle).fontSize || '3.5rem';
        workLabel.style.fontSize = panelTitleSize;
        workLabel.style.marginTop = '0.2em';
        panelTitle.insertAdjacentElement('afterend', workLabel);
    } else {
        // If element existed but had id 'collection-label', ensure text matches current phase
        if (workLabel.id === 'collection-label' && !isCollectionPhase) {
            workLabel.id = 'work-label';
            workLabel.textContent = 'Waktu pengerjaan';
        }
    }

    const thresholdSound = document.getElementById('threshold-sound');
    const timeUpSound = document.getElementById('time-up-sound');

    const initialTotalSeconds = 60 * 60; //1 jam
    const collectionTotalSeconds = 10 * 60; //10 menit pengumpulan

    let totalSeconds = initialTotalSeconds;
    let timerInterval = null;
    let timeUpTimeout = null;
    let isCollectionPhase = false;

    const STORAGE_KEY = 'countdownTimerRemainingSeconds';
    const START_TIME_KEY = 'countdownTimerStartTime';
    const IS_RUNNING_KEY = 'countdownTimerIsRunning';
    const COLLECTION_KEY = 'countdownTimerCollectionPhase';

    const timeThresholds = [
        30 * 60,
        20 * 60,
        15 * 60,
        10 * 60,
        5 * 60
    ];

    let playedThresholds = {};
    timeThresholds.forEach(t => playedThresholds[t] = false);

    function playSound(audio) {
        if (audio) {
            audio.currentTime = 0;
            audio.play().catch(e => console.error(e));
        }
    }

    function stopSound(audio) {
        if (audio) {
            audio.pause();
            audio.currentTime = 0;
        }
    }

    function startCollectionPhase() {
        isCollectionPhase = true;
        localStorage.setItem(COLLECTION_KEY, 'true');

        totalSeconds = collectionTotalSeconds;
        localStorage.setItem(STORAGE_KEY, totalSeconds.toString());
        localStorage.setItem(START_TIME_KEY, Date.now().toString());

        // Change the work label into a collection label so it shows "Waktu pengumpulan"
        if (workLabel) {
            workLabel.id = 'collection-label';
            workLabel.textContent = 'Waktu pengumpulan';
            workLabel.style.fontSize = window.getComputedStyle(panelTitle).fontSize || workLabel.style.fontSize;
            workLabel.classList.remove('hidden');
        }

        updateTimerDisplay();

        clearInterval(timerInterval);
        timerInterval = setInterval(updateTimerDisplay, 1000);
    }

    function activateTimeUpState() {
        clearInterval(timerInterval);
        timerInterval = null;

        if (!isCollectionPhase) {
            // Show the full-screen overlay (same styling as final "time up") for 10 seconds
            // and do not hide the container; stack overlay using z-index instead.
            stopSound(thresholdSound);

            document.querySelector('.container').classList.remove('hidden');
            timeUpOverlay.classList.remove('hidden');
            // let CSS define background/animation; ensure overlay sits above content
            timeUpOverlay.style.zIndex = '1000';
            timeUpOverlay.textContent = "Waktu pengerjaan habis!";

            playSound(timeUpSound);

            if (timeUpTimeout) {
                clearTimeout(timeUpTimeout);
                timeUpTimeout = null;
            }

            timeUpTimeout = setTimeout(() => {
                timeUpTimeout = null;
                timeUpOverlay.classList.add('hidden');
                // reset inline styles so overlay returns to original CSS state
                timeUpOverlay.style.zIndex = '';
                stopSound(timeUpSound);
                startCollectionPhase();
            }, 5000);

            return;
        }

        // If already in collection phase, final time-up behavior (end of collection)
        document.querySelector('.container').classList.add('hidden');
        timeUpOverlay.classList.remove('hidden');
        timeUpOverlay.textContent = "Waktu habis!";

        stopSound(thresholdSound);
        playSound(timeUpSound);

        localStorage.removeItem(STORAGE_KEY);
        localStorage.removeItem(START_TIME_KEY);
        localStorage.removeItem(IS_RUNNING_KEY);
        localStorage.removeItem(COLLECTION_KEY);
    }

    function resetTimer() {
        clearInterval(timerInterval);
        timerInterval = null;

        // If a pending overlay->collection timeout exists, clear it and hide overlay
        if (timeUpTimeout) {
            clearTimeout(timeUpTimeout);
            timeUpTimeout = null;
        }
        timeUpOverlay.classList.add('hidden');
        // clear any inline overlay styles
        timeUpOverlay.style.zIndex = '';
        timeUpOverlay.style.backgroundColor = '';
        timeUpOverlay.style.animation = '';
        timeUpOverlay.style.pointerEvents = '';
        stopSound(timeUpSound);

        isCollectionPhase = false;
        localStorage.removeItem(COLLECTION_KEY);

        // restore work label on reset
        if (workLabel) {
            workLabel.id = 'work-label';
            workLabel.textContent = 'Waktu pengerjaan';
            workLabel.style.fontSize = window.getComputedStyle(panelTitle).fontSize || workLabel.style.fontSize;
            workLabel.classList.remove('hidden');
        }

        totalSeconds = initialTotalSeconds;
        timerDisplay.textContent = "01:00:00";

        stopSound(thresholdSound);
        stopSound(timeUpSound);

        timeThresholds.forEach(t => playedThresholds[t] = false);

        localStorage.removeItem(STORAGE_KEY);
        localStorage.removeItem(START_TIME_KEY);
        localStorage.removeItem(IS_RUNNING_KEY);

        resetNormalState();
        updateTimerDisplay();
    }

    function resetNormalState() {
        document.querySelector('.container').classList.remove('hidden');
        timeUpOverlay.classList.add('hidden');

        panelTitle.classList.remove('hidden');
        startTimerBtn.classList.remove('hidden');

        leftPanel.style.flex = '1';
        leftPanel.style.backgroundColor = '#e0f7fa';

        timerDisplay.style.backgroundColor = '#000';
        timerDisplay.style.color = 'white';
    }

    function startTimer() {
        resetNormalState();

        clearInterval(timerInterval);

        isCollectionPhase = false;
        localStorage.setItem(COLLECTION_KEY, 'false');

        totalSeconds = initialTotalSeconds;

        localStorage.setItem(START_TIME_KEY, Date.now().toString());
        localStorage.setItem(STORAGE_KEY, totalSeconds.toString());
        localStorage.setItem(IS_RUNNING_KEY, 'true');

        timeThresholds.forEach(t => playedThresholds[t] = false);

        // ensure label shows work state when starting
        if (workLabel) {
            workLabel.id = 'work-label';
            workLabel.textContent = 'Waktu pengerjaan';
            workLabel.style.fontSize = window.getComputedStyle(panelTitle).fontSize || workLabel.style.fontSize;
            workLabel.classList.remove('hidden');
        }

        updateTimerDisplay();
        timerInterval = setInterval(updateTimerDisplay, 1000);
    }

    function continueTimer() {
        const storedStartTime = localStorage.getItem(START_TIME_KEY);
        const storedRemainingSeconds = localStorage.getItem(STORAGE_KEY);
        const isRunning = localStorage.getItem(IS_RUNNING_KEY) === 'true';
        isCollectionPhase = localStorage.getItem(COLLECTION_KEY) === 'true';

        // Update label based on stored collection phase
        if (isCollectionPhase) {
            if (workLabel) {
                workLabel.id = 'collection-label';
                workLabel.textContent = 'Waktu pengumpulan';
                workLabel.style.fontSize = window.getComputedStyle(panelTitle).fontSize || workLabel.style.fontSize;
                workLabel.classList.remove('hidden');
            }
        } else {
            if (workLabel) {
                workLabel.id = 'work-label';
                workLabel.textContent = 'Waktu pengerjaan';
                workLabel.style.fontSize = window.getComputedStyle(panelTitle).fontSize || workLabel.style.fontSize;
                workLabel.classList.remove('hidden');
            }
        }

        if (isRunning && storedStartTime) {
            const timeElapsed = Math.floor((Date.now() - parseInt(storedStartTime)) / 1000);

            // If we're in collection phase, base the remaining seconds on collectionTotalSeconds
            // to avoid accidentally using a stored work-phase remaining value.
            if (isCollectionPhase) {
                const baseRemaining = storedRemainingSeconds ? parseInt(storedRemainingSeconds) : collectionTotalSeconds;
                totalSeconds = baseRemaining - timeElapsed;
            } else {
                // regular work phase
                totalSeconds = storedRemainingSeconds ? (parseInt(storedRemainingSeconds) - timeElapsed) : initialTotalSeconds - timeElapsed;
            }

            timeThresholds.forEach(t => {
                playedThresholds[t] = (totalSeconds < t);
            });

            if (totalSeconds <= 0) {
                activateTimeUpState();
                return;
            }

            resetNormalState();
            updateTimerDisplay();
            timerInterval = setInterval(updateTimerDisplay, 1000);
        } else {
            totalSeconds = initialTotalSeconds;
            resetNormalState();
            updateTimerDisplay();
        }
    }

    function updateTimerDisplay() {
        if (totalSeconds <= 0) {
            activateTimeUpState();
            return;
        }

        const hours = Math.floor(totalSeconds / 3600);
        const minutes = Math.floor((totalSeconds % 3600) / 60);
        const seconds = totalSeconds % 60;

        timerDisplay.textContent =
            `${String(hours).padStart(2, '0')}:` +
            `${String(minutes).padStart(2, '0')}:` +
            `${String(seconds).padStart(2, '0')}`;

        timerDisplay.style.fontSize = '12vw';
        timerDisplay.style.textAlign = 'center';

        if (!isCollectionPhase) {
            timeThresholds.forEach(threshold => {
                if (totalSeconds === threshold && !playedThresholds[threshold]) {
                    playSound(thresholdSound);
                    playedThresholds[threshold] = true;
                }
            });
        }

        totalSeconds--;
        localStorage.setItem(STORAGE_KEY, totalSeconds.toString());
    }

    startTimerBtn.addEventListener('click', startTimer);
    resetTimerBtn.addEventListener('click', resetTimer);

    continueTimer();
});