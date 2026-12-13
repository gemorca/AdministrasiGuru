const Paket = (() => {
    const KINDS = ['Formatif', 'Sumatif', 'UTS', 'UAS', 'Latihan'];
    const NEEDS_KEY = t => t !== 'Uraian';

    function allocate(n) {
        if (!n || n < 1) return [];
        const unit = Math.floor(10000 / n);
        const out = new Array(n).fill(unit);
        let rest = 10000 - unit * n;
        for (let i = 0; rest > 0; i = (i + 1) % n, rest--) out[i]++;
        return out.map(v => v / 100);
    }

    function validate(p, questions) {
        const errs = [];
        if (!p || !String(p.name || '').trim()) errs.push('Nama paket wajib diisi.');
        if (!KINDS.includes(p && p.kind)) errs.push('Jenis paket tidak dikenal.');
        const d = p && p.duration;
        if (d !== null && d !== undefined && d !== '' && !(Number.isInteger(Number(d)) && Number(d) >= 1 && Number(d) <= 300)) errs.push('Durasi harus bilangan bulat 1 sampai 300 menit.');
        const ids = (p && p.questionIds) || [];
        if (!ids.length) errs.push('Pilih minimal satu butir soal.');
        if (new Set(ids).size !== ids.length) errs.push('Ada butir soal yang dipilih dua kali.');
        const have = new Set((questions || []).map(q => q.id));
        const missing = ids.filter(id => !have.has(id));
        if (missing.length) errs.push(`${missing.length} butir soal tidak ditemukan di Bank Soal.`);
        return errs;
    }

    function resolve(p, questions) {
        const byId = new Map((questions || []).map(q => [q.id, q]));
        const items = [], missing = [];
        for (const id of p.questionIds || []) { const q = byId.get(id); if (q) items.push(q); else missing.push(id); }
        return { items, missing };
    }

    function answerKey(p, questions) {
        const { items, missing } = resolve(p, questions);
        const pts = allocate(items.length);
        const warnings = [];
        if (missing.length) warnings.push(`${missing.length} butir soal sudah dihapus dari Bank Soal.`);
        const rows = items.map((q, i) => {
            const key = String(q.key || '').trim();
            if (!key && NEEDS_KEY(q.type)) warnings.push(`Butir ${i + 1} (${q.code}) belum punya kunci jawaban.`);
            return { no: i + 1, code: q.code, type: q.type, key, explanation: String(q.explanation || '').trim(), points: pts[i] };
        });
        return { rows, total: Math.round(pts.reduce((a, b) => a + b, 0) * 100) / 100, warnings };
    }

    function prune(p, questions) {
        const have = new Set((questions || []).map(q => q.id));
        const keep = (p.questionIds || []).filter(id => have.has(id));
        return { questionIds: keep, removed: (p.questionIds || []).length - keep.length };
    }

    return { KINDS, allocate, validate, resolve, answerKey, prune };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = Paket;
