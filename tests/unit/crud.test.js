const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '../..');

function makeSandbox() {
    const lsMap = new Map();
    const els = new Map();

    function makeEl(id = '') {
        return {
            id,
            value: '',
            innerText: '',
            innerHTML: '',
            textContent: '',
            checked: false,
            disabled: false,
            readOnly: false,
            required: false,
            style: {},
            dataset: {},
            options: [],
            files: [],
            offsetParent: {},
            classList: {
                _set: new Set(),
                add(...c) { c.forEach(x => this._set.add(x)); },
                remove(...c) { c.forEach(x => this._set.delete(x)); },
                toggle(c, force) {
                    if (force === undefined) {
                        if (this._set.has(c)) { this._set.delete(c); return false; }
                        this._set.add(c); return true;
                    }
                    if (force) this._set.add(c); else this._set.delete(c);
                    return !!force;
                },
                contains(c) { return this._set.has(c); }
            },
            reset() { this.value = ''; },
            focus() {},
            scrollIntoView() {},
            setAttribute(k, v) { this[k] = v; },
            getAttribute(k) { return this[k] || null; },
            insertAdjacentHTML() {},
            appendChild() {},
            removeChild() {},
            click() {},
            getContext() { return {}; },
            querySelector() { return null; },
            querySelectorAll() { return []; }
        };
    }

    const document = {
        body: { innerHTML: '', classList: makeEl().classList, appendChild() {}, removeChild() {} },
        head: { appendChild() {} },
        getElementById(id) {
            if (!els.has(id)) els.set(id, makeEl(id));
            return els.get(id);
        },
        createElement(tag) { return makeEl(tag); },
        querySelector() { return null; },
        querySelectorAll() { return []; },
        addEventListener() {}
    };

    const localStorage = {
        getItem: k => (lsMap.has(k) ? lsMap.get(k) : null),
        setItem: (k, v) => { lsMap.set(k, String(v)); },
        removeItem: k => { lsMap.delete(k); },
        key: i => Array.from(lsMap.keys())[i] || null,
        get length() { return lsMap.size; }
    };

    const ctx = vm.createContext({
        console,
        setTimeout,
        clearTimeout,
        setInterval,
        clearInterval,
        Date,
        Math,
        JSON,
        Number,
        String,
        Boolean,
        Array,
        Object,
        Set,
        Map,
        RegExp,
        Error,
        Promise,
        crypto: require('node:crypto').webcrypto,
        localStorage,
        document,
        navigator: { onLine: true },
        location: { protocol: 'http:' },
        URL: { createObjectURL: () => 'blob:x' },
        Blob: function (p) { this.parts = p; },
        Chart: function () { this.destroy = () => {}; this.update = () => {}; }
    });
    ctx.window = ctx;
    ctx.window.matchMedia = () => ({ matches: false });
    ctx.window.addEventListener = () => {};
    ctx.window.removeEventListener = () => {};
    ctx.window.print = () => {};

    const scripts = [
        'js/core/ids.js',
        'js/core/sanitize.js',
        'js/core/store.js',
        'js/core/integrity.js',
        'js/domain/grading.js',
        'js/domain/backup.js',
        'js/domain/package.js',
        'js/domain/itemAnalysis.js',
        'js/app/state.js',
        'js/app/ui.js',
        'js/modules/dashboard.js',
        'js/modules/students.js',
        'js/modules/classes.js',
        'js/modules/schedule.js',
        'js/modules/curriculum.js',
        'js/modules/p5.js',
        'js/modules/assignments.js',
        'js/modules/communication.js',
        'js/modules/modul-ajar.js',
        'js/modules/bank-soal.js',
        'js/modules/paket.js',
        'js/modules/attendance.js',
        'js/modules/scores.js',
        'js/modules/remedial.js',
        'js/modules/portfolio.js',
        'js/modules/rapor.js',
        'js/modules/journals.js',
        'js/modules/backup.js',
        'js/modules/settings.js',
        'js/modules/documents.js',
        'js/modules/daily-test.js',
        'js/app/app.js'
    ];

    for (const rel of scripts) {
        const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
        vm.runInContext(src, ctx, { filename: rel });
    }
    return { ctx, lsMap, els };
}

test('Kelas terakhir dapat dihapus hingga 0 kelas dan tidak muncul lagi saat muat ulang (initApp)', async () => {
    const { ctx } = makeSandbox();
    await vm.runInContext(`Store.init({ mode: 'local' })`, ctx);
    vm.runInContext(`initApp()`, ctx);

    assert.equal(vm.runInContext(`classes.length`, ctx), 2);
    assert.equal(vm.runInContext(`allStudents.length`, ctx), 2);

    // Hapus kelas pertama
    vm.runInContext(`deleteClass(classes[0].classId); executeConfirm();`, ctx);
    assert.equal(vm.runInContext(`classes.length`, ctx), 1);

    // Hapus kelas terakhir (sebelumnya diblokir minimal 1 kelas)
    vm.runInContext(`deleteClass(classes[0].classId); executeConfirm();`, ctx);
    assert.equal(vm.runInContext(`classes.length`, ctx), 0);
    assert.equal(vm.runInContext(`activeClassId`, ctx), null);
    assert.equal(vm.runInContext(`allStudents.length`, ctx), 0);
    assert.deepEqual(Array.from(vm.runInContext(`Integrity.audit()`, ctx)), []);

    // Simulasi muat ulang halaman: kelas contoh & siswa contoh TIDAK dibuat ulang
    vm.runInContext(`initApp()`, ctx);
    assert.equal(vm.runInContext(`classes.length`, ctx), 0);
    assert.equal(vm.runInContext(`allStudents.length`, ctx), 0);
    assert.equal(vm.runInContext(`activeClassId`, ctx), null);
});

test('clearAllClasses mengosongkan seluruh kelas dan turunannya sekaligus', async () => {
    const { ctx } = makeSandbox();
    await vm.runInContext(`Store.init({ mode: 'local' })`, ctx);
    vm.runInContext(`initApp()`, ctx);

    vm.runInContext(`
        allSchedules.push({ id: 'SCH-1', periodId: activePeriodId, classId: activeClassId, day: 'Senin', hour: '1-2' });
        allJournals.push({ id: 'JOUR-1', periodId: activePeriodId, classId: activeClassId, date: '2026-08-01', num: 1, topic: 'Zat', model: 'PBL', status: 'Selesai', reflection: 'Ok' });
        saveAllData(); loadActiveContextData();
    `, ctx);

    vm.runInContext(`clearAllClasses(); executeConfirm();`, ctx);
    assert.equal(vm.runInContext(`classes.length`, ctx), 0);
    assert.equal(vm.runInContext(`allStudents.length`, ctx), 0);
    assert.equal(vm.runInContext(`allSchedules.length`, ctx), 0);
    assert.equal(vm.runInContext(`allJournals.length`, ctx), 0);
    assert.deepEqual(Array.from(vm.runInContext(`Integrity.audit()`, ctx)), []);
});

test('CRUD lengkap (Tambah, Edit, Hapus, Kosongkan Semua) di seluruh modul fitur', async () => {
    const { ctx, els } = makeSandbox();
    await vm.runInContext(`Store.init({ mode: 'local' })`, ctx);
    vm.runInContext(`initApp()`, ctx);

    // 1. Jadwal: Tambah -> Edit -> Kosongkan Semua
    ctx.document.getElementById('schClass').value = vm.runInContext(`activeClassId`, ctx);
    ctx.document.getElementById('schDay').value = 'Senin';
    ctx.document.getElementById('schHour').value = '1-2';
    vm.runInContext(`saveSchedule({ preventDefault(){} })`, ctx);
    assert.equal(vm.runInContext(`allSchedules.length`, ctx), 1);
    const schId = vm.runInContext(`allSchedules[0].id`, ctx);
    vm.runInContext(`openModalSchedule('${schId}')`, ctx);
    ctx.document.getElementById('schDay').value = 'Rabu';
    vm.runInContext(`saveSchedule({ preventDefault(){} })`, ctx);
    assert.equal(vm.runInContext(`allSchedules[0].day`, ctx), 'Rabu');
    vm.runInContext(`clearAllSchedules(); executeConfirm();`, ctx);
    assert.equal(vm.runInContext(`allSchedules.length`, ctx), 0);

    // 2. Bank Soal: Tambah -> Edit -> Kosongkan Semua
    ctx.document.getElementById('qManCode').value = 'PG-01';
    ctx.document.getElementById('qManText').value = 'Soal awal?';
    ctx.document.getElementById('qManType').value = 'Pilihan Ganda';
    ctx.document.getElementById('qManDiff').value = 'Mudah';
    ctx.document.getElementById('qManKey').value = 'A';
    vm.runInContext(`saveQuestionManual({ preventDefault(){} })`, ctx);
    assert.equal(vm.runInContext(`allQuestions.length`, ctx), 1);
    const qId = vm.runInContext(`allQuestions[0].id`, ctx);
    vm.runInContext(`openModalQuestion('${qId}')`, ctx);
    ctx.document.getElementById('qManText').value = 'Soal diedit?';
    vm.runInContext(`saveQuestionManual({ preventDefault(){} })`, ctx);
    assert.equal(vm.runInContext(`allQuestions[0].text`, ctx), 'Soal diedit?');
    vm.runInContext(`clearAllQuestions(); executeConfirm();`, ctx);
    assert.equal(vm.runInContext(`allQuestions.length`, ctx), 0);

    // 3. Proyek P5 Manual: Tambah -> Edit -> Kosongkan Semua
    ctx.document.getElementById('p5ManTheme').value = 'Kearifan Lokal';
    ctx.document.getElementById('p5ManTopic').value = 'Batik';
    ctx.document.getElementById('p5ManTitle').value = 'Proyek Batik';
    ctx.document.getElementById('p5ManDim').value = 'Kreativitas & Inovasi';
    ctx.document.getElementById('p5ManScale').value = 'Proyek Kelas (Sederhana)';
    ctx.document.getElementById('p5ManDesc').value = 'Deskripsi awal';
    vm.runInContext(`saveP5Manual({ preventDefault(){} })`, ctx);
    assert.equal(vm.runInContext(`allP5Projects.length`, ctx), 1);
    const p5Id = vm.runInContext(`allP5Projects[0].id`, ctx);
    vm.runInContext(`openModalP5Manual('${p5Id}')`, ctx);
    ctx.document.getElementById('p5ManTitle').value = 'Proyek Batik Revisi';
    vm.runInContext(`saveP5Manual({ preventDefault(){} })`, ctx);
    assert.equal(vm.runInContext(`allP5Projects[0].title`, ctx), 'Proyek Batik Revisi');
    vm.runInContext(`clearAllP5(); executeConfirm();`, ctx);
    assert.equal(vm.runInContext(`allP5Projects.length`, ctx), 0);

    // 4. Tugas & Portofolio: Tambah -> Edit -> Karya Portofolio -> Kosongkan
    ctx.document.getElementById('asgTitle').value = 'LKPD 1';
    ctx.document.getElementById('asgType').value = 'LKPD';
    ctx.document.getElementById('asgInstructions').value = 'Kerjakan';
    ctx.document.getElementById('asgDeadline').value = '2026-09-01';
    ctx.document.getElementById('asgStatus').value = 'Aktif';
    vm.runInContext(`saveAssignment({ preventDefault(){} })`, ctx);
    assert.equal(vm.runInContext(`allAssignments.length`, ctx), 1);
    const asgId = vm.runInContext(`allAssignments[0].id`, ctx);
    vm.runInContext(`openModalAssignment('${asgId}')`, ctx);
    ctx.document.getElementById('asgTitle').value = 'LKPD 1 Revisi';
    vm.runInContext(`saveAssignment({ preventDefault(){} })`, ctx);
    assert.equal(vm.runInContext(`allAssignments[0].title`, ctx), 'LKPD 1 Revisi');

    const stId = vm.runInContext(`students[0].id`, ctx);
    vm.runInContext(`openPortfolioModal('${stId}')`, ctx);
    ctx.document.getElementById('pfAssignmentId').value = asgId;
    ctx.document.getElementById('pfStatus').value = 'Sudah';
    ctx.document.getElementById('pfScore').value = '92';
    ctx.document.getElementById('pfFeedback').value = 'Rapi';
    vm.runInContext(`savePortfolioItem({ preventDefault(){} })`, ctx);
    assert.equal(vm.runInContext(`allSubmissions.length`, ctx), 1);
    vm.runInContext(`clearAllPortfolio(); executeConfirm();`, ctx);
    assert.equal(vm.runInContext(`allSubmissions.length`, ctx), 0);
    vm.runInContext(`clearAllAssignments(); executeConfirm();`, ctx);
    assert.equal(vm.runInContext(`allAssignments.length`, ctx), 0);

    // 5. Jurnal: Tambah -> Edit -> Kosongkan Semua
    ctx.document.getElementById('jourDate').value = '2026-08-10';
    ctx.document.getElementById('jourNum').value = '1';
    ctx.document.getElementById('jourTopic').value = 'Ekosistem';
    ctx.document.getElementById('jourModel').value = 'PBL';
    ctx.document.getElementById('jourStatus').value = 'Selesai';
    ctx.document.getElementById('jourReflect').value = 'Lancar';
    vm.runInContext(`saveJournal({ preventDefault(){} })`, ctx);
    assert.equal(vm.runInContext(`allJournals.length`, ctx), 1);
    const jId = vm.runInContext(`allJournals[0].id`, ctx);
    vm.runInContext(`openModalJournal('${jId}')`, ctx);
    ctx.document.getElementById('jourTopic').value = 'Ekosistem Laut';
    vm.runInContext(`saveJournal({ preventDefault(){} })`, ctx);
    assert.equal(vm.runInContext(`allJournals[0].topic`, ctx), 'Ekosistem Laut');
    vm.runInContext(`clearAllJournals(); executeConfirm();`, ctx);
    assert.equal(vm.runInContext(`allJournals.length`, ctx), 0);

    // 6. Wali, Komunikasi, Surat, Ulangan, Modul Manual, Rapor: Tambah -> Edit -> Kosongkan Semua
    ctx.document.getElementById('grdStudentId').value = stId;
    ctx.document.getElementById('grdName').value = 'Bapak Budi';
    ctx.document.getElementById('grdRelation').value = 'Ayah';
    ctx.document.getElementById('grdPhone').value = '08111';
    ctx.document.getElementById('grdPrimary').checked = true;
    vm.runInContext(`saveGuardian({ preventDefault(){} })`, ctx);
    const grdId = vm.runInContext(`allGuardians[0].id`, ctx);
    vm.runInContext(`openModalGuardian(null, '${grdId}')`, ctx);
    ctx.document.getElementById('grdName').value = 'Bapak Budi Santoso';
    vm.runInContext(`saveGuardian({ preventDefault(){} })`, ctx);
    assert.equal(vm.runInContext(`allGuardians[0].name`, ctx), 'Bapak Budi Santoso');

    ctx.document.getElementById('comStudentId').value = stId;
    ctx.document.getElementById('comGuardianId').value = grdId;
    ctx.document.getElementById('comDate').value = '2026-08-11';
    ctx.document.getElementById('comType').value = 'Telepon';
    ctx.document.getElementById('comTopic').value = 'Kehadiran';
    ctx.document.getElementById('comSummary').value = 'Diskusi awal';
    ctx.document.getElementById('comStatus').value = 'Selesai';
    vm.runInContext(`saveCommunication({ preventDefault(){} })`, ctx);
    const comId = vm.runInContext(`allCommunications[0].id`, ctx);
    vm.runInContext(`openModalCommunication('${comId}')`, ctx);
    ctx.document.getElementById('comSummary').value = 'Diskusi lanjutan';
    vm.runInContext(`saveCommunication({ preventDefault(){} })`, ctx);
    assert.equal(vm.runInContext(`allCommunications[0].summary`, ctx), 'Diskusi lanjutan');
    vm.runInContext(`clearAllCommunications(); executeConfirm();`, ctx);
    assert.equal(vm.runInContext(`allCommunications.length`, ctx), 0);
    vm.runInContext(`clearAllGuardians(); executeConfirm();`, ctx);
    assert.equal(vm.runInContext(`allGuardians.length`, ctx), 0);

    ctx.document.getElementById('docNumber').value = '001/SMP/2026';
    ctx.document.getElementById('docType').value = 'Apresiasi Prestasi Siswa';
    ctx.document.getElementById('docStudentId').value = stId;
    ctx.document.getElementById('docDate').value = '2026-08-12';
    ctx.document.getElementById('docContent').value = 'Isi awal';
    vm.runInContext(`saveDocument({ preventDefault(){} })`, ctx);
    const docId = vm.runInContext(`allDocuments[0].id`, ctx);
    vm.runInContext(`openModalDocument('${docId}')`, ctx);
    ctx.document.getElementById('docNumber').value = '002/SMP/2026';
    vm.runInContext(`saveDocument({ preventDefault(){} })`, ctx);
    assert.equal(vm.runInContext(`allDocuments[0].docNumber`, ctx), '002/SMP/2026');
    vm.runInContext(`clearAllDocuments(); executeConfirm();`, ctx);
    assert.equal(vm.runInContext(`allDocuments.length`, ctx), 0);

    ctx.document.getElementById('dtTopic').value = 'UH Bab 1';
    ctx.document.getElementById('dtDate').value = '2026-08-15';
    ctx.document.getElementById('dtQCount').value = '5';
    ctx.document.getElementById('dtType').value = 'PG';
    vm.runInContext(`saveDailyTest({ preventDefault(){} })`, ctx);
    const dtId = vm.runInContext(`allDailyTests[0].id`, ctx);
    vm.runInContext(`openModalDailyTest('${dtId}')`, ctx);
    ctx.document.getElementById('dtTopic').value = 'UH Bab 1 Revisi';
    ctx.document.getElementById('dtQCount').value = '8';
    vm.runInContext(`saveDailyTest({ preventDefault(){} })`, ctx);
    assert.equal(vm.runInContext(`allDailyTests[0].topic`, ctx), 'UH Bab 1 Revisi');
    assert.equal(vm.runInContext(`allDailyTests[0].qCount`, ctx), 8);
    vm.runInContext(`clearAllDailyTests(); executeConfirm();`, ctx);
    assert.equal(vm.runInContext(`allDailyTests.length`, ctx), 0);
    assert.equal(vm.runInContext(`allDailyScores.length`, ctx), 0);

    // 7. Reset seluruh data sistem
    vm.runInContext(`clearAllSystemData(); executeConfirm();`, ctx);
    assert.equal(vm.runInContext(`classes.length`, ctx), 0);
    assert.equal(vm.runInContext(`allStudents.length`, ctx), 0);
    assert.deepEqual(Array.from(vm.runInContext(`Integrity.audit()`, ctx)), []);
});
