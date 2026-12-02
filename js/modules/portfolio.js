// js/modules/portfolio.js
// Dipecah dari sistem_administrasi_guru.html (Tahap 0). Skrip klasik: fungsi bersifat global.
        function renderPortfolio() {
            let q = document.getElementById('searchPortfolio')?.value.toLowerCase() || '';
            let tbody = document.getElementById('portfolioTableBody');
            if (!tbody) return;
            
            let filtered = students.filter(s => s.name.toLowerCase().includes(q));
            
            tbody.innerHTML = filtered.length ? filtered.map((s, idx) => {
                let stSubs = (typeof submissions !== 'undefined') ? submissions.filter(sub => sub.studentId === s.id && (sub.status !== 'Belum' || sub.score !== null || sub.feedback)) : [];
                let lastSub = stSubs[stSubs.length - 1];
                let lastAsg = lastSub ? assignments.find(a => a.id === lastSub.assignmentId) : null;
                return `
                <tr class="hover:bg-slate-50 transition border-b border-slate-50">
                    <td class="p-3 text-xs font-semibold text-slate-500">${idx + 1}</td>
                    <td class="p-3 font-bold text-slate-800">${esc(s.name)}</td>
                    <td class="p-3 text-center font-bold text-blue-600">${stSubs.length} Bukti</td>
                    <td class="p-3 text-center text-xs text-slate-600">${lastAsg ? esc(lastAsg.title) : '-'}</td>
                    <td class="p-3 text-center whitespace-nowrap">
                        <button onclick="openPortfolioModal('${s.id}')" class="text-blue-600 font-bold text-[10px] bg-blue-50 border border-blue-100 px-3 py-1.5 rounded-lg shadow-sm hover:bg-blue-100 transition">Kelola Karya</button>
                    </td>
                </tr>`;
            }).join('') : `<tr><td colspan="5" class="text-center py-8 text-slate-400 italic">Belum ada data siswa.</td></tr>`;
        }

        function openPortfolioModal(stId) {
            let s = students.find(x => x.id === stId);
            if (!s) return;
            document.getElementById('pfStudentId').value = s.id;
            document.getElementById('pfTitle').innerText = 'Portofolio Karya: ' + s.name;
            let selAsg = document.getElementById('pfAssignmentId');
            if (selAsg) {
                selAsg.innerHTML = assignments.length
                    ? assignments.map(a => `<option value="${a.id}">${esc(a.title)} (${esc(a.type)})</option>`).join('')
                    : '<option value="">(Buat tugas di menu Tugas & LKPD terlebih dahulu)</option>';
            }
            document.getElementById('pfSubmId').value = '';
            document.getElementById('pfStatus').value = 'Sudah';
            document.getElementById('pfScore').value = '';
            document.getElementById('pfFeedback').value = '';
            renderPortfolioStudentList(s.id);
            document.getElementById('modalPortfolio')?.classList.remove('hidden');
        }

        function renderPortfolioStudentList(stId) {
            let box = document.getElementById('pfHistoryList');
            if (!box) return;
            let stSubs = submissions.filter(sub => sub.studentId === stId && (sub.status !== 'Belum' || sub.score !== null || sub.feedback));
            box.innerHTML = stSubs.length ? stSubs.map(sub => {
                let asg = assignments.find(a => a.id === sub.assignmentId);
                return `<div class="flex justify-between items-start gap-2 border-b border-slate-100 py-2 text-xs">
                    <div>
                        <div class="font-bold text-slate-800">${esc(asg ? asg.title : 'Karya')} <span class="font-normal text-slate-500">· ${esc(sub.status)} ${sub.score !== null && sub.score !== undefined ? '· Nilai ' + sub.score : ''}</span></div>
                        <div class="text-slate-500">${esc(sub.feedback || '-')}</div>
                    </div>
                    <div class="whitespace-nowrap">
                        <button type="button" onclick="editPortfolioItem('${sub.id}')" class="text-blue-600 font-bold">Edit</button>
                        <button type="button" onclick="deletePortfolioItem('${sub.id}')" class="text-red-600 font-bold ml-2">Hapus</button>
                    </div>
                </div>`;
            }).join('') : '<div class="text-xs text-slate-400 italic py-2">Belum ada bukti karya tercatat.</div>';
        }

        function editPortfolioItem(subId) {
            let sub = allSubmissions.find(x => x.id === subId);
            if (!sub) return;
            document.getElementById('pfSubmId').value = sub.id;
            document.getElementById('pfAssignmentId').value = sub.assignmentId;
            document.getElementById('pfStatus').value = sub.status || 'Sudah';
            document.getElementById('pfScore').value = (sub.score !== null && sub.score !== undefined) ? sub.score : '';
            document.getElementById('pfFeedback').value = sub.feedback || '';
        }

        function savePortfolioItem(e) {
            e.preventDefault();
            let stId = document.getElementById('pfStudentId').value;
            let subId = document.getElementById('pfSubmId').value;
            let asgId = document.getElementById('pfAssignmentId').value;
            if (!asgId) {
                showModal("Peringatan", "Buat tugas atau proyek terlebih dahulu pada menu Tugas & LKPD.", "⚠️");
                return;
            }
            let status = document.getElementById('pfStatus').value;
            let rawScore = document.getElementById('pfScore').value.trim();
            let score = rawScore !== '' ? Number(rawScore) : null;
            let feedback = document.getElementById('pfFeedback').value.trim();

            let idx = subId ? allSubmissions.findIndex(x => x.id === subId) : allSubmissions.findIndex(x => x.studentId === stId && x.assignmentId === asgId);
            if (idx >= 0) {
                Object.assign(allSubmissions[idx], { assignmentId: asgId, status, score, feedback });
            } else {
                allSubmissions.push({
                    id: genId('SUB'), periodId: activePeriodId, assignmentId: asgId, studentId: stId,
                    status, score, feedback, submittedAt: new Date().toISOString().split('T')[0]
                });
            }
            document.getElementById('pfSubmId').value = '';
            document.getElementById('pfScore').value = '';
            document.getElementById('pfFeedback').value = '';
            saveAllData();
            loadActiveContextData();
            renderPortfolioStudentList(stId);
            renderPortfolio();
            if (typeof renderAssignments === 'function') renderAssignments();
        }

        function deletePortfolioItem(subId) {
            let sub = allSubmissions.find(x => x.id === subId);
            if (!sub) return;
            showConfirm("Hapus bukti karya portofolio ini?", () => {
                allSubmissions = allSubmissions.filter(x => x.id !== subId);
                saveAllData();
                loadActiveContextData();
                renderPortfolioStudentList(sub.studentId);
                renderPortfolio();
                if (typeof renderAssignments === 'function') renderAssignments();
            });
        }

        function clearAllPortfolio() {
            if (!submissions.length) {
                showModal("Informasi", "Bukti karya portofolio di kelas ini sudah kosong.", "ℹ️");
                return;
            }
            let asgIds = new Set(assignments.map(a => a.id));
            showConfirm("Kosongkan seluruh bukti karya dan pengumpulan portofolio siswa di kelas aktif ini?", () => {
                allSubmissions = allSubmissions.filter(s => !asgIds.has(s.assignmentId));
                saveAllData();
                loadActiveContextData();
                renderPortfolio();
                if (typeof renderAssignments === 'function') renderAssignments();
                showModal("Sukses", "Seluruh bukti portofolio kelas ini telah dikosongkan.", "✅");
            });
        }
