// ==========================================================================
// BuildMeasure Pro - Logic Script
// ==========================================================================

const unitsInMeters = {
    mm: 0.001, cm: 0.01, m: 1, km: 1000,
    in: 0.0254, ft: 0.3048, yd: 0.9144, mi: 1609.344
};

const unitNamesTh = {
    mm: "มิลลิเมตร (mm)", cm: "เซนติเมตร (cm)", m: "เมตร (m)", km: "กิโลเมตร (km)",
    in: "นิ้ว (in)", ft: "ฟุต (ft)", yd: "หลา (yd)", mi: "ไมล์ (mi)"
};

const archTips = {
    mm: "มิลลิเมตร นิยมใช้ในแบบขยายสถาปัตยกรรม (Detail Drawings) และงานตกแต่งเพื่อความแม่นยำสูง",
    cm: "เซนติเมตร นิยมใช้ระบุขนาดระยะทั่วไป เช่น ความหนากำแพง หรือระยะกระเบื้อง",
    m: "เมตร เป็นหน่วยหลักของระบบเมตริกในการเขียนแบบแปลนอาคาร และระยะถอยร่นตามกฎหมาย",
    km: "กิโลเมตร ใช้สำหรับงานวางผังเมือง (Urban Planning) และงานวิศวกรรมทางหลวง",
    in: "นิ้ว นิยมใช้ระบุขนาดเหล็กโครงสร้าง ท่อประปา ไม้อัด และกระจก",
    ft: "ฟุต นิยมใช้ระบุความสูงฝ้าเพดาน (Floor-to-Ceiling Height) และระยะมาตรฐานอังกฤษ",
    yd: "หลา มักใช้ในงานปูหญ้าจัดสวน และงานวัดพื้นที่ดินบางประเภท",
    mi: "ไมล์ ใช้ในงานสำรวจเส้นทางขนส่งระหว่างเมืองในระบบอังกฤษ"
};

// DOM References
const inputValue = document.getElementById('inputValue');
const outputValue = document.getElementById('outputValue');
const fromUnit = document.getElementById('fromUnit');
const toUnit = document.getElementById('toUnit');
const precisionSelect = document.getElementById('precisionSelect');
const swapBtn = document.getElementById('swapBtn');
const clearBtn = document.getElementById('clearBtn');
const copyBtn = document.getElementById('copyBtn');
const fromUnitSymbol = document.getElementById('fromUnitSymbol');
const toUnitSymbol = document.getElementById('toUnitSymbol');
const formulaDetail = document.getElementById('formulaDetail');
const archTip = document.getElementById('archTip');
const visualRatioText = document.getElementById('visualRatioText');
const fromBar = document.getElementById('fromBar');
const toBar = document.getElementById('toBar');
const fromBarLabel = document.getElementById('fromBarLabel');
const toBarLabel = document.getElementById('toBarLabel');
const historyList = document.getElementById('historyList');
const clearHistoryBtn = document.getElementById('clearHistoryBtn');
const themeToggle = document.getElementById('themeToggle');
const toast = document.getElementById('toast');
const toastMsg = document.getElementById('toastMsg');
const presetBtns = document.querySelectorAll('.preset-btn');

let historyData = JSON.parse(localStorage.getItem('bm_history') || '[]');

// Calculate Function
function calculate() {
    const rawVal = parseFloat(inputValue.value);
    const precision = parseInt(precisionSelect.value);

    fromUnitSymbol.textContent = fromUnit.value;
    toUnitSymbol.textContent = toUnit.value;

    if (isNaN(rawVal)) {
        outputValue.value = '';
        formulaDetail.textContent = 'กรุณากรอกตัวเลขที่ถูกต้อง';
        updateVisualRuler(0, 0);
        return;
    }

    const fromKey = fromUnit.value;
    const toKey = toUnit.value;

    const valInMeters = rawVal * unitsInMeters[fromKey];
    const convertedVal = valInMeters / unitsInMeters[toKey];

    const formattedResult = convertedVal.toFixed(precision);
    outputValue.value = formattedResult;

    const unitRatio = (1 * unitsInMeters[fromKey]) / unitsInMeters[toKey];
    formulaDetail.textContent = `1 ${unitNamesTh[fromKey]} = ${unitRatio.toFixed(precision)} ${unitNamesTh[toKey]}`;
    archTip.textContent = archTips[fromKey] || "การแปลงหน่วยวัดช่วยป้องกันความผิดพลาดในแบบก่อสร้างและการสั่งซื้อวัสดุ";

    updateVisualRuler(rawVal, convertedVal);
    saveHistoryDebounced(rawVal, fromKey, formattedResult, toKey);
}

// Update Visual Scale Bar
function updateVisualRuler(valFrom, valTo) {
    const fromKey = fromUnit.value;
    const toKey = toUnit.value;

    visualRatioText.textContent = `1 ${fromKey} = ${((1 * unitsInMeters[fromKey]) / unitsInMeters[toKey]).toFixed(4)} ${toKey}`;
    fromBarLabel.textContent = `${valFrom} ${fromKey}`;
    toBarLabel.textContent = `${valTo} ${toKey}`;

    if (valFrom === 0) {
        fromBar.style.width = '0%';
        toBar.style.width = '0%';
        return;
    }

    const ratio = (1 * unitsInMeters[fromKey]) / unitsInMeters[toKey];
    if (ratio >= 1) {
        fromBar.style.width = '100%';
        toBar.style.width = `${Math.min(Math.max((1 / ratio) * 100, 15), 100)}%`;
    } else {
        toBar.style.width = '100%';
        fromBar.style.width = `${Math.min(Math.max(ratio * 100, 15), 100)}%`;
    }
}

// History Functions
function addHistory(valFrom, unitFrom, valTo, unitTo) {
    if (valFrom === '' || isNaN(valFrom)) return;

    const timeStr = new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });
    const logItem = { id: Date.now(), text: `${valFrom} ${unitFrom} = ${valTo} ${unitTo}`, time: timeStr };

    if (historyData.length > 0 && historyData[0].text === logItem.text) return;

    historyData.unshift(logItem);
    if (historyData.length > 10) historyData.pop();

    localStorage.setItem('bm_history', JSON.stringify(historyData));
    renderHistory();
}

let historyTimer = null;
function saveHistoryDebounced(valFrom, unitFrom, valTo, unitTo) {
    clearTimeout(historyTimer);
    historyTimer = setTimeout(() => {
        addHistory(valFrom, unitFrom, valTo, unitTo);
    }, 1200);
}

function renderHistory() {
    if (historyData.length === 0) {
        historyList.innerHTML = '<li class="empty-history">ยังไม่มีประวัติการคำนวณ</li>';
        return;
    }

    historyList.innerHTML = historyData.map(item => `
        <li class="history-item">
            <span>${item.text}</span>
            <span class="time">${item.time}</span>
        </li>
    `).join('');
}

// Actions
function swapUnits() {
    const tempUnit = fromUnit.value;
    fromUnit.value = toUnit.value;
    toUnit.value = tempUnit;
    calculate();
    showToast('สลับหน่วยวัดเรียบร้อย');
}

function copyResult() {
    if (!outputValue.value) return;
    const textToCopy = `${outputValue.value} ${toUnit.value}`;
    navigator.clipboard.writeText(textToCopy).then(() => {
        showToast(`คัดลอก ${textToCopy} แล้ว!`);
    });
}

function showToast(message) {
    toastMsg.textContent = message;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 2500);
}

// Event Listeners
themeToggle.addEventListener('click', () => {
    document.body.classList.toggle('theme-light');
    const isLight = document.body.classList.contains('theme-light');
    themeToggle.innerHTML = isLight ? '<i class="fa-solid fa-sun"></i>' : '<i class="fa-solid fa-moon"></i>';
    localStorage.setItem('bm_theme', isLight ? 'light' : 'dark');
});

if (localStorage.getItem('bm_theme') === 'light') {
    document.body.classList.add('theme-light');
    themeToggle.innerHTML = '<i class="fa-solid fa-sun"></i>';
}

presetBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        presetBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        fromUnit.value = btn.dataset.from;
        toUnit.value = btn.dataset.to;
        calculate();
    });
});

inputValue.addEventListener('input', calculate);
fromUnit.addEventListener('change', calculate);
toUnit.addEventListener('change', calculate);
precisionSelect.addEventListener('change', calculate);
swapBtn.addEventListener('click', swapUnits);

clearBtn.addEventListener('click', () => {
    inputValue.value = '';
    calculate();
    inputValue.focus();
});

copyBtn.addEventListener('click', copyResult);

clearHistoryBtn.addEventListener('click', () => {
    historyData = [];
    localStorage.removeItem('bm_history');
    renderHistory();
    showToast('ล้างประวัติคำนวณแล้ว');
});

// Init
calculate();
renderHistory();