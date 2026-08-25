// --- ACCURATE SYLLABUS DATA (CA INTER GROUP 1 - NEW SCHEME) ---
const syllabus = {
    "Advanced Accounting": [
        "AS 1: Disclosure of Accounting Policies", "AS 2: Valuation of Inventories", 
        "AS 3: Cash Flow Statements", "AS 4: Contingencies and Events Occurring After Balance Sheet Date",
        "AS 5: Net Profit or Loss, Prior Period Items and Changes in Accounting Policies", 
        "AS 7: Construction Contracts", "AS 9: Revenue Recognition", 
        "AS 10: Property, Plant and Equipment", "AS 11: Effects of Changes in Foreign Exchange Rates",
        "AS 12: Accounting for Government Grants", "AS 13: Accounting for Investments", 
        "AS 14: Accounting for Amalgamation", "AS 15: Employee Benefits", "AS 16: Borrowing Costs",
        "AS 17: Segment Reporting", "AS 18: Related Party Disclosures", "AS 19: Leases",
        "AS 20: Earnings Per Share", "AS 22: Accounting for Taxes on Income", 
        "AS 24: Discontinuing Operations", "AS 26: Intangible Assets", 
        "AS 28: Impairment of Assets", "AS 29: Provisions, Contingent Liabilities and Assets",
        "Preparation of Financial Statements", "Buy-Back of Securities",
        "Amalgamation of Companies", "Internal Reconstruction", "Branch Accounting",
        "Consolidated Financial Statements"
    ],
    "Corporate & Other Laws": [
        "Co. Act: Preliminary & Incorporation", "Co. Act: Prospectus & Allotment", 
        "Co. Act: Share Capital & Debentures", "Co. Act: Acceptance of Deposits", 
        "Co. Act: Registration of Charges", "Co. Act: Management & Administration", 
        "Co. Act: Declaration & Payment of Dividend", "Co. Act: Accounts of Companies", 
        "Co. Act: Audit & Auditors", "Co. Act: Companies Incorporated Outside India", 
        "LLP Act, 2008", "General Clauses Act, 1897", 
        "Interpretation of Statutes", "Foreign Exchange Management Act (FEMA)"
    ],
    "Taxation": [
        "Income Tax: Basic Concepts", "Income Tax: Residence and Scope of Total Income",
        "Income Tax: Salaries", "Income Tax: Income from House Property", 
        "Income Tax: PGBP", "Income Tax: Capital Gains", 
        "Income Tax: Income from Other Sources", "Income Tax: Clubbing of Income", 
        "Income Tax: Set-off and Carry Forward", "Income Tax: Deductions from Gross Total Income",
        "Income Tax: Advance Tax, TDS & TCS", "Income Tax: Provisions for Filing Return",
        "GST: Introduction & Extent", "GST: Supply under GST", "GST: Charge of GST",
        "GST: Exemptions from GST", "GST: Time and Value of Supply", 
        "GST: Input Tax Credit (ITC)", "GST: Registration", 
        "GST: Tax Invoice, Credit & Debit Notes", "GST: Accounts and Records", 
        "GST: E-way Bill", "GST: Payment of Tax", "GST: Returns"
    ]
};

// --- STATE & STORAGE ---
let studyLogs = JSON.parse(localStorage.getItem('caStudyCompanionData')) || [];

function saveData() {
    localStorage.setItem('caStudyCompanionData', JSON.stringify(studyLogs));
}

// --- LOCAL TIMEZONE UTILS ---
function getLocalTodayStart() {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
}

function formatDateString(dateStr) {
    return new Date(dateStr).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
}

function updateHeaderDate() {
    document.getElementById('header-date').innerText = new Date().toLocaleDateString('en-IN', { weekday: 'long', month: 'short', day: 'numeric' });
}

// --- SPACED REPETITION ALGORITHM (Adapted SM-2) ---
// Returns: { nextReviewDate (ISO), reps, ef, interval }
function calculateSM2(confidence, prevReps = 0, prevEf = 2.5, prevInterval = 0) {
    const confidenceMap = { "Fuzzy": 2, "Okay": 3, "Solid": 4, "Mastered": 5 };
    const rating = confidenceMap[confidence];
    
    let reps = prevReps;
    let ef = prevEf;
    let interval = prevInterval;

    if (rating < 3) {
        // Struggled: reset reps, keep some EF, review tomorrow
        reps = 0;
        interval = 1;
    } else {
        // Passed
        if (reps === 0) {
            interval = 1;
        } else if (reps === 1) {
            interval = 6;
        } else {
            interval = Math.round(interval * ef);
        }
        reps++;
    }

    // Update Ease Factor (EF)
    ef = ef + (0.1 - (5 - rating) * (0.08 + (5 - rating) * 0.02));
    if (ef < 1.3) ef = 1.3;

    // Calculate next date strictly in local time
    const nextDate = getLocalTodayStart();
    nextDate.setDate(nextDate.getDate() + interval);

    return {
        nextReviewDate: nextDate.toISOString(),
        reps: reps,
        ef: ef,
        interval: interval
    };
}

// --- UI & DOM LOGIC ---
const DOM = {
    views: document.querySelectorAll('.view'),
    navBtns: document.querySelectorAll('.nav-btn'),
    headerTitle: document.getElementById('header-title'),
    subjectPills: document.getElementById('subject-pills'),
    chapterSelect: document.getElementById('chapter-select'),
    chapterContainer: document.getElementById('chapter-container'),
    subfocusInput: document.getElementById('subfocus-input'),
    subfocusContainer: document.getElementById('subfocus-container'),
    confidenceContainer: document.getElementById('confidence-container'),
    confidenceBtns: document.querySelectorAll('.conf-btn'),
    saveBtn: document.getElementById('save-btn')
};

// Navigation
function switchView(targetId, title) {
    DOM.navBtns.forEach(b => b.classList.remove('active'));
    document.querySelector(`[data-target="${targetId}"]`).classList.add('active');
    
    DOM.views.forEach(v => v.classList.remove('active'));
    document.getElementById(targetId).classList.add('active');
    DOM.headerTitle.innerText = title;
    renderViews();
}

DOM.navBtns.forEach(btn => {
    btn.addEventListener('click', () => switchView(btn.dataset.target, btn.dataset.title));
});

// Quick log from Home
document.getElementById('btn-primary-log').addEventListener('click', () => {
    switchView('view-log', 'Log Study');
});

// Initialize Log Form
let selectedSubject = null;
let selectedConfidence = null;

Object.keys(syllabus).forEach(subj => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn pill subject-btn';
    btn.innerText = subj;
    btn.onclick = () => {
        Array.from(DOM.subjectPills.children).forEach(c => c.classList.remove('active'));
        btn.classList.add('active');
        selectedSubject = subj;
        populateChapters(subj);
        DOM.chapterContainer.classList.remove('hidden');
        DOM.subfocusContainer.classList.remove('hidden');
        DOM.confidenceContainer.classList.remove('hidden');
    };
    DOM.subjectPills.appendChild(btn);
});

function populateChapters(subject) {
    DOM.chapterSelect.innerHTML = '<option value="" disabled selected>Select chapter...</option>';
    syllabus[subject].forEach(chap => {
        const opt = document.createElement('option');
        opt.value = chap;
        opt.innerText = chap;
        DOM.chapterSelect.appendChild(opt);
    });
}

DOM.confidenceBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        DOM.confidenceBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        selectedConfidence = btn.dataset.val;
        DOM.saveBtn.classList.remove('hidden');
    });
});

// Save Chunk
document.getElementById('log-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const chapter = DOM.chapterSelect.value;
    if (!chapter) { alert("Please select a chapter."); return; }

    const subFocus = DOM.subfocusInput.value.trim();
    
    // Find previous SM-2 state for this exact chunk
    const previousLogs = studyLogs.filter(log => 
        log.subject === selectedSubject && log.chapter === chapter && log.subFocus === subFocus
    ).sort((a, b) => new Date(b.date) - new Date(a.date));

    let sm2State;
    if (previousLogs.length > 0) {
        const p = previousLogs[0];
        sm2State = calculateSM2(selectedConfidence, p.sm2_reps, p.sm2_ef, p.sm2_interval);
    } else {
        sm2State = calculateSM2(selectedConfidence);
    }

    const newLog = {
        id: Date.now().toString(),
        date: new Date().toISOString(),
        subject: selectedSubject,
        chapter: chapter,
        subFocus: subFocus,
        confidence: selectedConfidence,
        nextReviewDate: sm2State.nextReviewDate,
        sm2_reps: sm2State.reps,
        sm2_ef: sm2State.ef,
        sm2_interval: sm2State.interval
    };

    studyLogs.push(newLog);
    saveData();
    
    // Reset Form
    e.target.reset();
    selectedSubject = null;
    selectedConfidence = null;
    DOM.chapterContainer.classList.add('hidden');
    DOM.subfocusContainer.classList.add('hidden');
    DOM.confidenceContainer.classList.add('hidden');
    DOM.saveBtn.classList.add('hidden');
    Array.from(DOM.subjectPills.children).forEach(c => c.classList.remove('active'));
    DOM.confidenceBtns.forEach(b => b.classList.remove('active'));

    switchView('view-today', 'Today');
});

// --- RENDERERS ---
function getDaysAgo(dateStr) {
    const today = getLocalTodayStart();
    const logDate = new Date(dateStr);
    logDate.setHours(0,0,0,0);
    return Math.floor((today - logDate) / (1000 * 60 * 60 * 24));
}

function formatTimeAgo(dateStr) {
    const days = getDaysAgo(dateStr);
    if (days === 0) return "Today";
    if (days === 1) return "Yesterday";
    return `${days} days ago`;
}

function renderViews() {
    updateHeaderDate();

    // Render TODAY
    const localTodayStr = getLocalTodayStart().toDateString();
    const todayLogs = studyLogs.filter(log => {
        const d = new Date(log.date);
        d.setHours(0,0,0,0);
        return d.toDateString() === localTodayStr;
    }).reverse();
    
    document.getElementById('today-empty').classList.toggle('hidden', todayLogs.length > 0);
    const todayHtml = todayLogs.map(log => `
        <div class="card">
            <div class="card-header">${log.subject}</div>
            <div class="card-title">${log.chapter}</div>
            ${log.subFocus ? `<div class="card-sub">${log.subFocus}</div>` : `<div style="height: 12px;"></div>`}
            <div class="card-footer">
                <span class="meta">Confidence</span>
                <strong>${log.confidence}</strong>
            </div>
        </div>
    `).join('');
    document.getElementById('today-list').innerHTML = todayHtml;

    // Render REVIEW RADAR
    const todayTimestamp = getLocalTodayStart().getTime();
    
    // Get unique topic+subfocus combinations (latest only)
    const uniqueReviews = new Map();
    studyLogs.forEach(log => {
        const key = `${log.subject}|${log.chapter}|${log.subFocus}`;
        if (!uniqueReviews.has(key) || new Date(uniqueReviews.get(key).date) < new Date(log.date)) {
            uniqueReviews.set(key, log);
        }
    });

    const reviewLogs = Array.from(uniqueReviews.values())
        .filter(log => new Date(log.nextReviewDate).getTime() <= todayTimestamp)
        .sort((a, b) => new Date(a.nextReviewDate) - new Date(b.nextReviewDate));

    document.getElementById('review-empty').classList.toggle('hidden', reviewLogs.length > 0);
    const reviewHtml = reviewLogs.map(log => {
        const diffDays = getDaysAgo(log.date);
        let timeContext = diffDays === 0 ? "Studied today" : `Studied ${diffDays} days ago`;
        
        return `
        <div class="card">
            <div class="card-header">${log.subject}</div>
            <div class="card-title">${log.chapter}</div>
            ${log.subFocus ? `<div class="card-sub">${log.subFocus}</div>` : `<div style="height: 12px;"></div>`}
            <div class="card-footer">
                <span class="meta text-xs">${timeContext} &middot; Last: ${log.confidence}</span>
                <span class="badge">Revisit</span>
            </div>
        </div>
    `}).join('');
    document.getElementById('review-list').innerHTML = reviewHtml;

    // Render TOPICS
    renderTopicsList();
}

function renderTopicsList(filter = '') {
    const grouped = {};
    studyLogs.forEach(log => {
        if (filter && !log.chapter.toLowerCase().includes(filter) && !(log.subFocus && log.subFocus.toLowerCase().includes(filter))) return;
        
        if (!grouped[log.subject]) grouped[log.subject] = {};
        if (!grouped[log.subject][log.chapter]) grouped[log.subject][log.chapter] = { chunks: 0, last: log.date, conf: log.confidence };
        
        grouped[log.subject][log.chapter].chunks++;
        if (new Date(log.date) > new Date(grouped[log.subject][log.chapter].last)) {
            grouped[log.subject][log.chapter].last = log.date;
            grouped[log.subject][log.chapter].conf = log.confidence;
        }
    });

    let html = '';
    for (const [subj, chapters] of Object.entries(grouped)) {
        html += `<h3 class="topic-group-title">${subj}</h3>`;
        for (const [chap, data] of Object.entries(chapters)) {
            html += `
            <div class="card mb-4" style="margin-bottom: 12px;">
                <div class="card-title" style="font-size:15px;">${chap}</div>
                <div class="stats-grid">
                    <div><span class="stats-label">Chunks</span> ${data.chunks}</div>
                    <div><span class="stats-label">Conf.</span> ${data.conf}</div>
                    <div><span class="stats-label">Seen</span> ${formatDateString(data.last)}</div>
                </div>
            </div>`;
        }
    }
    document.getElementById('topics-list').innerHTML = html || '<div class="empty-state">No topics found.</div>';
}

document.getElementById('search-input').addEventListener('input', (e) => renderTopicsList(e.target.value.toLowerCase()));

// --- EXPORT / IMPORT ---
document.getElementById('export-btn').addEventListener('click', () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(studyLogs));
    const dlAnchorElem = document.createElement('a');
    dlAnchorElem.setAttribute("href", dataStr);
    dlAnchorElem.setAttribute("download", `CA_Study_Backup_${new Date().toISOString().split('T')[0]}.json`);
    dlAnchorElem.click();
});

document.getElementById('import-file').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const importedLogs = JSON.parse(e.target.result);
            if (Array.isArray(importedLogs)) {
                studyLogs = importedLogs;
                saveData();
                renderViews();
                alert("Backup restored successfully.");
            } else throw new Error("Invalid format");
        } catch (err) {
            alert("Error importing file. Please ensure it is a valid backup JSON.");
        }
    };
    reader.readAsText(file);
});

// Initial boot
updateHeaderDate();
renderViews();

// Register Service Worker
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('sw.js').catch(err => console.log('SW registration failed: ', err));
    });
}