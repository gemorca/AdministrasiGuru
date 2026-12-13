// js/modules/journals.js
// Dipecah dari sistem_administrasi_guru.html (Tahap 0). Skrip klasik: fungsi bersifat global.
        function renderJournals() {
            let q = document.getElementById('searchJournal')?.value.toLowerCase() || '';
            let tbody = document.getElementById('journalTableBody');
            let filtered = journals.filter(j => j.topic.toLowerCase().includes(q) || j.model.toLowerCase().includes(q));
            if (!tbody) return;
            tbody.innerHTML = filtered.length ? filtered.map((j, idx) => `
                <tr class="hover:bg-slate-50 transition">
                    <td class="p-3 font-medium text-slate-500">${idx + 1}</td>
                    <td class="p-3 font-semibold text-slate-700">${j.date}</td>
                    <td class="p-3 font-bold">${esc(j.num)}</td>
                    <td class="p-3 font-bold text-slate-900">${esc(j.topic)}</td>
                    <td class="p-3 text-xs">${esc(j.model)}</td>
                    <td class="p-3 text-center"><span class="px-2 py-0.5 bg-emerald-50 text-emerald-700 text-xs font-bold rounded">100% Hadir</span></td>
                    <td class="p-3 text-center"><span class="px-2 py-1 bg-blue-50 text-blue-700 text-xs font-bold rounded">${esc(j.status)}</span></td>
                    <td class="px-4 py-3 text-center whitespace-nowrap">
                        <div class="inline-flex gap-1.5">
                            <button onclick="openModalJournal('${j.id}')" class="btn btn-secondary btn-sm">Edit</button>
                            <button onclick="deleteJournal('${j.id}')" class="btn btn-danger-outline btn-sm">Hapus</button>
                        </div>
                    </td>
                </tr>
            `).join('') : `<tr><td colspan="8" class="text-center py-8 text-slate-400 italic">Belum ada jurnal & refleksi mengajar tercatat.</td></tr>`;
        }

        function openModalJournal(id = null) {
            let form = document.getElementById('formJournal');
            if(form) form.reset();
            let elId = document.getElementById('jourId');
            if (elId) elId.value = '';
            let d = document.getElementById('jourDate');
            if(d) d.value = new Date().toISOString().split('T')[0];
            let num = document.getElementById('jourNum');
            if(num) num.value = journals.length + 1;
            let titleEl = document.getElementById('modalJournalTitle');
            if (id && typeof id === 'string') {
                let j = allJournals.find(x => x.id === id);
                if (j) {
                    if (elId) elId.value = j.id;
                    if (d) d.value = j.date || '';
                    if (num) num.value = j.num || 1;
                    document.getElementById('jourTopic').value = j.topic || '';
                    document.getElementById('jourModel').value = j.model || 'Problem Based Learning';
                    document.getElementById('jourStatus').value = j.status || 'Selesai';
                    document.getElementById('jourReflect').value = j.reflection || '';
                    if (titleEl) titleEl.innerText = 'Edit Jurnal & Refleksi Mengajar';
                }
            } else if (titleEl) {
                titleEl.innerText = 'Tambah Jurnal & Refleksi Mengajar';
            }
            let modal = document.getElementById('modalJournal');
            if(modal) modal.classList.remove('hidden');
        }

        function saveJournal(e) {
            e.preventDefault();
            let elId = document.getElementById('jourId');
            let id = (elId && elId.value) ? elId.value : '';
            let date = document.getElementById('jourDate').value;
            let num = document.getElementById('jourNum').value;
            let topic = document.getElementById('jourTopic').value.trim();
            let model = document.getElementById('jourModel').value;
            let status = document.getElementById('jourStatus').value;
            let reflection = document.getElementById('jourReflect').value.trim();

            let idx = id ? allJournals.findIndex(j => j.id === id) : -1;
            if (idx >= 0) {
                Object.assign(allJournals[idx], { date, num, topic, model, status, reflection });
            } else {
                allJournals.push({
                    id: genId('JOUR'),
                    periodId: activePeriodId,
                    classId: activeClassId,
                    date, num, topic, model, status, reflection
                });
            }

            if (elId) elId.value = '';
            saveAllData();
            loadActiveContextData();
            renderJournals();
            document.getElementById('modalJournal').classList.add('hidden');
            showModal("Sukses", idx >= 0 ? "Jurnal mengajar berhasil diperbarui." : "Jurnal dan refleksi guru berhasil disimpan.", "✅");
        }

        function deleteJournal(id) {
            showConfirm("Apakah Anda yakin ingin menghapus jurnal ini?", () => {
                allJournals = allJournals.filter(j => j.id !== id);
                saveAllData();
                loadActiveContextData();
                renderJournals();
            });
        }

        function clearAllJournals() {
            if (!journals.length) {
                showModal("Informasi", "Daftar jurnal mengajar di kelas ini sudah kosong.", "ℹ️");
                return;
            }
            let ids = new Set(journals.map(j => j.id));
            showConfirm(`Kosongkan seluruh ${journals.length} jurnal & refleksi mengajar di kelas aktif ini?`, () => {
                allJournals = allJournals.filter(j => !ids.has(j.id));
                saveAllData();
                loadActiveContextData();
                renderJournals();
                showModal("Sukses", "Seluruh jurnal mengajar di kelas ini telah dikosongkan.", "✅");
            });
        }
