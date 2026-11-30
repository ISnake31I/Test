let ws = null;
let gpIndex = null;
const state = { fwd: 0, rev: 0, s: 0, hb: 0 };
const isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
let aaPerCam = { sport: 'off', high: 'off' };
let lastActiveHeadMode = 'on';
let currentSpeedKmh = 0;

const btnCfg = document.getElementById('btn-cfg');
const settingsBox = document.getElementById('settings');
const touchUI = document.getElementById('touch-ui');
const keyHints = document.getElementById('key-hints');
const camImg = document.getElementById('cam');
const noSignal = document.getElementById('no-signal');
const camPreset = document.getElementById('camPreset');
const aaMode = document.getElementById('aaMode');
const speedMode = document.getElementById('speedMode');
const customPowerRow = document.getElementById('customPowerRow');
const customPwrVal = document.getElementById('customPwrVal');
const customPwrLbl = document.getElementById('customPwrLbl');
const gyroVal = document.getElementById('gyroVal');
const steerMaxVal = document.getElementById('steerMaxVal');

const neonMode = document.getElementById('neonMode');
const neonColorRow = document.getElementById('neonColorRow');
const neonColor = document.getElementById('neonColor');

const headMode = document.getElementById('headMode');
const headColorRow = document.getElementById('headColorRow');
const headlightColor = document.getElementById('headlightColor');
const btnLights = document.getElementById('btn-lights');

const touchMode = document.getElementById('touchMode');
const btnOpacityVal = document.getElementById('btnOpacityVal');
const btnOpLbl = document.getElementById('btnOpLbl');

const wheel = document.getElementById('wheel');
wheel.innerHTML = '<div class="wheel-spoke-h"></div><div class="wheel-spoke-v"></div>';

function loadSavedSettings() {
    try {
        const saved = JSON.parse(localStorage.getItem('snakedev_supra_cfg'));
        if (saved) {
            if (saved.aaPerCam) aaPerCam = Object.assign(aaPerCam, saved.aaPerCam);
            if (saved.speedMode) speedMode.value = saved.speedMode;
            if (saved.customPwr) customPwrVal.value = saved.customPwr;
            if (saved.gyro !== undefined) gyroVal.value = saved.gyro;
            if (saved.steerMax) steerMaxVal.value = saved.steerMax;
            if (saved.neonMode) neonMode.value = saved.neonMode;
            if (saved.neon) neonColor.value = saved.neon;
            if (saved.headMode) {
                headMode.value = saved.headMode;
                if (saved.headMode !== 'off') lastActiveHeadMode = saved.headMode;
            }
            if (saved.headlight) headlightColor.value = saved.headlight;
            if (saved.btnOp) btnOpacityVal.value = Math.max(35, Number(saved.btnOp));
            if (saved.touch) {
                touchMode.value = saved.touch;
                const isArrows = touchMode.value === 'arrows';
                document.getElementById('arrows-box').style.display = isArrows ? 'flex' : 'none';
                wheel.style.display = isArrows ? 'none' : 'flex';
            }
        }
    } catch (e) { }
    camPreset.value = 'off';
}

function saveSettingsToStorage() {
    try {
        localStorage.setItem('snakedev_supra_cfg', JSON.stringify({
            aaPerCam: aaPerCam,
            speedMode: speedMode.value,
            customPwr: customPwrVal.value,
            gyro: gyroVal.value,
            steerMax: steerMaxVal.value,
            neonMode: neonMode.value,
            neon: neonColor.value,
            headMode: headMode.value,
            headlight: headlightColor.value,
            btnOp: btnOpacityVal.value,
            touch: touchMode.value
        }));
    } catch (e) { }
}

function setSettingsOpen(open) {
    settingsBox.classList.toggle('open', open);
    btnCfg.classList.toggle('active', open);
    touchUI.classList.toggle('hidden-by-cfg', open);
}

btnCfg.addEventListener('click', (e) => {
    e.stopPropagation();
    setSettingsOpen(!settingsBox.classList.contains('open'));
});

document.addEventListener('click', (e) => {
    if (!settingsBox.contains(e.target) && e.target !== btnCfg) {
        setSettingsOpen(false);
    }
});

let previewTimer = null;
function startOpacityPreview() {
    clearTimeout(previewTimer);
    settingsBox.classList.add('preview-opacity');
    touchUI.classList.remove('hidden-by-cfg');
    if (!isTouch && gpIndex === null) touchUI.style.display = 'block';
}

function endOpacityPreview() {
    clearTimeout(previewTimer);
    previewTimer = setTimeout(() => {
        settingsBox.classList.remove('preview-opacity');
        if (settingsBox.classList.contains('open')) {
            touchUI.classList.add('hidden-by-cfg');
        }
        updateInputMode();
    }, 300);
}

btnOpacityVal.addEventListener('touchstart', startOpacityPreview, { passive: true });
btnOpacityVal.addEventListener('mousedown', startOpacityPreview);
btnOpacityVal.addEventListener('touchend', endOpacityPreview);
btnOpacityVal.addEventListener('mouseup', endOpacityPreview);
btnOpacityVal.addEventListener('change', endOpacityPreview);
function toggleQuickLights() {
    if (headMode.value === 'off') {
        headMode.value = lastActiveHeadMode || 'on';
    } else {
        lastActiveHeadMode = headMode.value;
        headMode.value = 'off';
    }
    applySettings();
}
btnLights.addEventListener('click', toggleQuickLights);

function getActivePower() {
    return speedMode.value === 'custom' ? Number(customPwrVal.value) : Number(speedMode.value);
}

camPreset.addEventListener('change', () => {
    if (camPreset.value === 'off') {
        aaMode.value = 'off';
        aaMode.disabled = true;
    } else {
        aaMode.disabled = false;
        aaMode.value = aaPerCam[camPreset.value] || 'off';
    }
    applySettings();
});

aaMode.addEventListener('change', () => {
    if (camPreset.value !== 'off') {
        aaPerCam[camPreset.value] = aaMode.value;
    }
    applySettings();
});

function applySettings() {
    document.getElementById('gyroLbl').innerText = gyroVal.value;
    document.getElementById('steerMaxLbl').innerText = steerMaxVal.value;
    customPwrLbl.innerText = customPwrVal.value;
    btnOpLbl.innerText = btnOpacityVal.value;
    document.documentElement.style.setProperty('--btn-op', (Number(btnOpacityVal.value) / 100).toFixed(2));

    camImg.classList.remove('aa-off', 'aa-soft', 'aa-fsr', 'aa-dlss');
    camImg.classList.add('aa-' + aaMode.value);

    if (speedMode.value === 'custom') {
        customPowerRow.classList.remove('slot-hidden');
        document.getElementById('val-mode').innerText = `CUSTOM (${customPwrVal.value}%)`;
    } else {
        customPowerRow.classList.add('slot-hidden');
        const speedNames = { '100': 'SPORT', '65': 'DRIFT', '35': 'CHILL' };
        document.getElementById('val-mode').innerText = speedNames[speedMode.value] || 'SPORT';
    }

    const showNeonColor = (neonMode.value === 'static' || neonMode.value === 'breath' || neonMode.value === 'flow');
    neonColorRow.classList.toggle('disabled', !showNeonColor);
    neonColor.disabled = !showNeonColor;

    if (headMode.value !== 'off') {
        lastActiveHeadMode = headMode.value;
        headColorRow.classList.remove('disabled');
        headlightColor.disabled = false;
        btnLights.classList.add('active');
    } else {
        headColorRow.classList.add('disabled');
        headlightColor.disabled = true;
        btnLights.classList.remove('active');
    }

    if (camPreset.value === 'off') {
        aaMode.value = 'off';
        aaMode.disabled = true;
        camImg.classList.add('cam-off');
        noSignal.style.display = 'block';
        noSignal.innerText = 'КАМЕРА ОТКЛЮЧЕНА (ЭКОНОМИЯ ЗАРЯДА)';
        if (location.hostname) camImg.removeAttribute('src');
    } else {
        aaMode.disabled = false;
        camImg.classList.remove('cam-off');
        noSignal.innerText = 'SNAKEDEV // ПОДКЛЮЧЕНИЕ КАМЕРЫ SUPRA...';
        if (location.hostname && !camImg.getAttribute('src')) {
            camImg.src = `http://${location.hostname}:81/stream`;
        }
    }

    saveSettingsToStorage();

    if (ws && ws.readyState === 1) {
        ws.send(JSON.stringify({
            cmd: 'cfg',
            cam: camPreset.value,
            gyro: Number(gyroVal.value),
            steerMax: Number(steerMaxVal.value),
            pwr: getActivePower(),
            neonMode: neonMode.value,
            neon: neonColor.value,
            headMode: headMode.value,
            headlight: headlightColor.value
        }));
    }
}

speedMode.addEventListener('change', applySettings);
customPwrVal.addEventListener('input', applySettings);
gyroVal.addEventListener('input', applySettings);
steerMaxVal.addEventListener('input', applySettings);
neonMode.addEventListener('change', applySettings);
neonColor.addEventListener('input', applySettings);
headMode.addEventListener('change', applySettings);
headlightColor.addEventListener('input', applySettings);
btnOpacityVal.addEventListener('input', applySettings);

touchMode.addEventListener('change', () => {
    const isArrows = touchMode.value === 'arrows';
    document.getElementById('arrows-box').style.display = isArrows ? 'flex' : 'none';
    wheel.style.display = isArrows ? 'none' : 'flex';
    saveSettingsToStorage();
});

function updateInputMode() {
    const modeLabel = document.getElementById('input-mode');
    if (gpIndex !== null) {
        touchUI.style.display = 'none';
        modeLabel.innerText = '🎮 DS4';
        keyHints.style.display = 'flex';
        keyHints.innerHTML =
            '<div class="hint-row"><kbd>R2</kbd> / <kbd>L2</kbd> <span>Газ и задний ход</span></div>' +
            '<div class="hint-row"><kbd>L-Stick</kbd> <span>Поворот руля</span></div>' +
            '<div class="hint-row"><kbd>✕</kbd> <span>Ручник</span></div>' +
            '<div class="hint-row"><kbd>△</kbd> <span>Вкл / выкл фары</span></div>';
    } else if (isTouch) {
        touchUI.style.display = 'block';
        modeLabel.innerText = '📱 Тач';
        keyHints.style.display = 'none';
    } else {
        touchUI.style.display = 'none';
        modeLabel.innerText = '⌨️ ПК';
        keyHints.style.display = 'flex';
        keyHints.innerHTML =
            '<div class="hint-move-box">' +
            '<div class="hint-keys-stack">' +
            '<div class="hint-key-group"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></div>' +
            '<div class="hint-alt-line"></div>' +
            '<div class="hint-key-group"><kbd>↑</kbd><kbd>↓</kbd><kbd>←</kbd><kbd>→</kbd></div>' +
            '</div>' +
            '<span class="hint-move-label">Движение</span>' +
            '</div>' +
            '<div class="hint-row"><kbd>Space</kbd> <span>Ручник</span></div>' +
            '<div class="hint-row"><kbd>L</kbd> <span>Вкл / выкл фары</span></div>';
    }
}

function connectWS() {
    if (!location.hostname || location.hostname.includes('github.io')) return;
    camImg.onload = () => { noSignal.style.display = 'none'; };
    ws = new WebSocket(`ws://${location.hostname}:82`);
    ws.onopen = () => { applySettings(); };
    ws.onmessage = (e) => {
        const data = JSON.parse(e.data);
        if (data.bat !== undefined) document.getElementById('bat').innerText = `🔋 ${data.bat}%`;
        if (data.spd !== undefined) currentSpeedKmh = Number(data.spd);
    };
    ws.onclose = () => setTimeout(connectWS, 1500);
}
const keys = {};
window.addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (e.code === 'KeyL' && !e.repeat) toggleQuickLights();
    if (e.code === 'Space') e.preventDefault();
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; });

function setBtnGlow(el, active) {
    if (active) {
        el.classList.add('pressed');
        el.style.borderColor = '#9d00ff';
        el.style.backgroundColor = 'rgba(157, 0, 255, 0.28)';
        el.style.boxShadow = '0 0 18px #9d00ff';
    } else {
        el.classList.remove('pressed');
        el.style.borderColor = 'rgba(255, 255, 255, 0.25)';
        el.style.backgroundColor = 'rgba(15, 15, 24, 0.85)';
        el.style.boxShadow = 'none';
    }
}

function bindTouchBtn(id, prop, val) {
    const el = document.getElementById(id);
    const press = (e) => { e.preventDefault(); state[prop] = val; setBtnGlow(el, true); };
    const release = (e) => { e.preventDefault(); if (state[prop] === val) state[prop] = 0; setBtnGlow(el, false); };
    el.addEventListener('touchstart', press, { passive: false });
    el.addEventListener('touchend', release, { passive: false });
    el.addEventListener('touchcancel', release, { passive: false });
}
bindTouchBtn('btn-gas', 'fwd', 100);
bindTouchBtn('btn-brake', 'rev', 45);
bindTouchBtn('btn-handbrake', 'hb', 100);
bindTouchBtn('btn-left', 's', -100);
bindTouchBtn('btn-right', 's', 100);

let lastTouchAngle = null;
let currentWheelAngle = 0;
let isWheelReturning = false;
const RETURN_DURATION_MS = 450;
const RETURN_STEP_DEG = (135 / RETURN_DURATION_MS) * 20;

function getTouchAngle(touch) {
    const r = wheel.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    return Math.atan2(touch.clientY - cy, touch.clientX - cx) * 180 / Math.PI;
}

wheel.addEventListener('touchstart', (e) => {
    e.preventDefault();
    isWheelReturning = false;
    wheel.style.transition = 'none';
    const touch = e.targetTouches.item(0) || e.touches.item(0);
    lastTouchAngle = getTouchAngle(touch);
}, { passive: false });

wheel.addEventListener('touchmove', (e) => {
    e.preventDefault();
    if (lastTouchAngle === null) return;
    const touch = e.targetTouches.item(0) || e.touches.item(0);
    const newAngle = getTouchAngle(touch);
    let delta = newAngle - lastTouchAngle;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    lastTouchAngle = newAngle;
    currentWheelAngle = Math.max(-135, Math.min(135, currentWheelAngle + delta));
    wheel.style.transform = `rotate(${currentWheelAngle}deg)`;
    state.s = Math.round((currentWheelAngle / 135) * 100);
}, { passive: false });

function returnWheelToCenter() { lastTouchAngle = null; isWheelReturning = true; }
wheel.addEventListener('touchend', returnWheelToCenter);
wheel.addEventListener('touchcancel', returnWheelToCenter);

window.addEventListener('gamepadconnected', (e) => { gpIndex = e.gamepad.index; updateInputMode(); });
window.addEventListener('gamepaddisconnected', () => { gpIndex = null; updateInputMode(); });

let lastTriangleState = false;
setInterval(() => {
    if (isWheelReturning) {
        if (Math.abs(currentWheelAngle) <= RETURN_STEP_DEG) {
            currentWheelAngle = 0;
            isWheelReturning = false;
        } else {
            currentWheelAngle += currentWheelAngle > 0 ? -RETURN_STEP_DEG : RETURN_STEP_DEG;
        }
        wheel.style.transform = `rotate(${currentWheelAngle}deg)`;
        state.s = Math.round((currentWheelAngle / 135) * 100);
    }

    if (gpIndex !== null) {
        const gps = navigator.getGamepads();
        const gp = gps ? gps[gpIndex] : null;
        if (gp) {
            const r2 = gp.buttons.at(7);
            const l2 = gp.buttons.at(6);
            const cross = gp.buttons.at(0);
            const tri = gp.buttons.at(3);
            const lx = gp.axes.at(0) || 0;

            state.fwd = r2 ? Math.round(r2.value * 100) : 0;
            state.rev = l2 ? Math.round(l2.value * 45) : 0;
            state.hb = (cross && cross.pressed) ? 100 : 0;
            state.s = Math.round((Math.abs(lx) > 0.08 ? lx : 0) * 100);

            const triPressed = tri ? tri.pressed : false;
            if (triPressed && !lastTriangleState) toggleQuickLights();
            lastTriangleState = triPressed;
        }
    } else if (!isTouch) {
        state.fwd = (keys['KeyW'] || keys['ArrowUp']) ? 100 : 0;
        state.rev = (keys['KeyS'] || keys['ArrowDown']) ? 45 : 0;
        state.hb = keys['Space'] ? 100 : 0;
        state.s = (keys['KeyD'] || keys['ArrowRight'] ? 100 : 0) - (keys['KeyA'] || keys['ArrowLeft'] ? 100 : 0);
    }

    const maxPower = getActivePower() / 100;
    let finalT = 0;
    if (state.hb > 0 || (state.fwd > 0 && state.rev > 0)) {
        finalT = 0;
    } else if (state.fwd > 0) {
        finalT = Math.round(state.fwd * maxPower);
    } else if (state.rev > 0) {
        finalT = -Math.round(state.rev * maxPower);
    }
    const activeBrake = (state.hb > 0 || (state.fwd > 0 && state.rev > 0)) ? 100 : 0;
    const maxAngle = Number(steerMaxVal.value);

    if (!ws || ws.readyState !== 1) {
        if (activeBrake > 0) {
            currentSpeedKmh *= 0.72;
        } else if (finalT !== 0) {
            const targetKmh = (Math.abs(finalT) / 100) * 14.5;
            currentSpeedKmh += (targetKmh - currentSpeedKmh) * 0.07;
        } else {
            currentSpeedKmh *= 0.965;
        }
        if (currentSpeedKmh < 0.05) currentSpeedKmh = 0;
    }

    document.getElementById('val-spd').innerText = `${currentSpeedKmh.toFixed(1)} км/ч`;
    document.getElementById('val-t').innerText = activeBrake > 0 ? 'ТОРМОЗ' : `${finalT}%`;
    document.getElementById('val-s').innerText = `${Math.round((state.s / 100) * maxAngle)}°`;

    if (ws && ws.readyState === 1) {
        ws.send(JSON.stringify({ cmd: 'drv', t: finalT, b: activeBrake, s: state.s }));
    }
}, 20);

loadSavedSettings();
applySettings();
updateInputMode();
connectWS();
