let ws = null;
let gpIndex = null;
const state = { t: 0, s: 0 };
const isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
let aaPerCam = { sport: 'off', high: 'off' };

const btnCfg = document.getElementById('btn-cfg');
const settingsBox = document.getElementById('settings');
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
const neonOn = document.getElementById('neonOn');
const neonMode = document.getElementById('neonMode');
const neonColorRow = document.getElementById('neonColorRow');
const neonColor = document.getElementById('neonColor');
const headOn = document.getElementById('headOn');
const headlightColor = document.getElementById('headlightColor');
const touchMode = document.getElementById('touchMode');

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
            if (saved.neonOn !== undefined) neonOn.checked = saved.neonOn;
            if (saved.neonMode) neonMode.value = saved.neonMode;
            if (saved.neon) neonColor.value = saved.neon;
            if (saved.headOn !== undefined) headOn.checked = saved.headOn;
            if (saved.headlight) headlightColor.value = saved.headlight;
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
            neonOn: neonOn.checked,
            neonMode: neonMode.value,
            neon: neonColor.value,
            headOn: headOn.checked,
            headlight: headlightColor.value,
            touch: touchMode.value
        }));
    } catch (e) { }
}

btnCfg.addEventListener('click', (e) => {
    e.stopPropagation();
    const isOpen = settingsBox.classList.toggle('open');
    btnCfg.classList.toggle('active', isOpen);
});

document.addEventListener('click', (e) => {
    if (!settingsBox.contains(e.target) && e.target !== btnCfg) {
        settingsBox.classList.remove('open');
        btnCfg.classList.remove('active');
    }
});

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

    camImg.classList.remove('aa-off', 'aa-soft', 'aa-fsr', 'aa-dlss');
    camImg.classList.add('aa-' + aaMode.value);

    if (speedMode.value === 'custom') {
        customPowerRow.style.display = 'flex';
        document.getElementById('val-mode').innerText = `CUSTOM (${customPwrVal.value}%)`;
    } else {
        customPowerRow.style.display = 'none';
        const speedNames = { '100': 'SPORT', '65': 'DRIFT', '35': 'CHILL' };
        document.getElementById('val-mode').innerText = speedNames[speedMode.value] || 'SPORT';
    }

    // Блокируем выбор режима/цвета неона, если неон выключен тумблером
    neonMode.disabled = !neonOn.checked;
    const needColor = neonOn.checked && (neonMode.value === 'static' || neonMode.value === 'breath');
    neonColorRow.style.display = needColor ? 'flex' : 'none';
    headlightColor.disabled = !headOn.checked;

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
            neonOn: neonOn.checked,
            neonMode: neonMode.value,
            neon: neonColor.value,
            headOn: headOn.checked,
            headlight: headlightColor.value
        }));
    }
}

speedMode.addEventListener('change', applySettings);
customPwrVal.addEventListener('input', applySettings);
gyroVal.addEventListener('input', applySettings);
steerMaxVal.addEventListener('input', applySettings);
neonOn.addEventListener('change', applySettings);
neonMode.addEventListener('change', applySettings);
neonColor.addEventListener('input', applySettings);
headOn.addEventListener('change', applySettings);
headlightColor.addEventListener('input', applySettings);

touchMode.addEventListener('change', () => {
    const isArrows = touchMode.value === 'arrows';
    document.getElementById('arrows-box').style.display = isArrows ? 'flex' : 'none';
    wheel.style.display = isArrows ? 'none' : 'flex';
    saveSettingsToStorage();
});

function updateInputMode() {
    const touchUI = document.getElementById('touch-ui');
    const modeLabel = document.getElementById('input-mode');
    if (gpIndex !== null) {
        touchUI.style.display = 'none';
        modeLabel.innerText = '🎮 DS4';
    } else if (isTouch) {
        touchUI.style.display = 'block';
        modeLabel.innerText = '📱 Тач';
    } else {
        touchUI.style.display = 'none';
        modeLabel.innerText = '⌨️ ПК';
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
    };
    ws.onclose = () => setTimeout(connectWS, 1500);
}

const keys = {};
window.addEventListener('keydown', (e) => { keys[e.code] = true; });
window.addEventListener('keyup', (e) => { keys[e.code] = false; });

function setBtnGlow(el, active) {
    if (active) {
        el.classList.add('pressed');
        el.style.borderColor = '#9d00ff';
        el.style.backgroundColor = 'rgba(157, 0, 255, 0.28)';
        el.style.boxShadow = '0 0 18px #9d00ff';
    } else {
        el.classList.remove('pressed');
        el.style.borderColor = 'rgba(255, 255, 255, 0.22)';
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
bindTouchBtn('btn-gas', 't', 100);
bindTouchBtn('btn-brake', 't', -100);
bindTouchBtn('btn-left', 's', -100);
bindTouchBtn('btn-right', 's', 100);

let lastTouchAngle = null;
let currentWheelAngle = 0;
let isWheelReturning = false;
const RETURN_DURATION_MS = 500;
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
            const lx = gp.axes.at(0) || 0;
            const gas = r2 ? r2.value : 0;
            const brake = l2 ? l2.value : 0;
            const stick = Math.abs(lx) > 0.08 ? lx : 0;
            state.t = Math.round((gas - brake) * 100);
            state.s = Math.round(stick * 100);
        }
    } else if (!isTouch) {
        state.t = (keys['KeyW'] || keys['ArrowUp'] ? 100 : 0) - (keys['KeyS'] || keys['ArrowDown'] ? 100 : 0);
        state.s = (keys['KeyD'] || keys['ArrowRight'] ? 100 : 0) - (keys['KeyA'] || keys['ArrowLeft'] ? 100 : 0);
    }

    const maxPower = getActivePower() / 100;
    const finalT = Math.round(state.t * maxPower);
    const maxAngle = Number(steerMaxVal.value);

    document.getElementById('val-t').innerText = `${finalT}%`;
    document.getElementById('val-s').innerText = `${Math.round((state.s / 100) * maxAngle)}°`;

    if (ws && ws.readyState === 1) {
        ws.send(JSON.stringify({ cmd: 'drv', t: finalT, s: state.s }));
    }
}, 20);

loadSavedSettings();
applySettings();
updateInputMode();
connectWS();
