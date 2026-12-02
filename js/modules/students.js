// js/modules/students.js
// Dipecah dari sistem_administrasi_guru.html (Tahap 0). Skrip klasik: fungsi bersifat global.
        function requireAdminStudentAction() {
            if (typeof Cloud !== 'undefined' && !Cloud.isAdmin()) {
                showModal("Akses Dibatasi", "Data peserta didik merupakan data sekolah yang dikelola oleh Admin Sekolah.", "🔒");
                return false;
            }
            return true;
        }

        function renderStudents() {
            let q = (document.getElementById('searchStudent')?.value || '').toLowerCase();
            let sortMode = document.getElementById('sortStudent')?.value || 'no';
            let tbody = document.getElementById('studentTableBody');
            let filtered = students.filter(s => s.name.toLowerCase().includes(q) || s.nis.includes(q));
            if (sortMode === 'az') filtered.sort((a, b) => a.name.localeCompare(b.name, 'id'));
            else if (sortMode === 'za') filtered.sort((a, b) => b.name.localeCompare(a.name, 'id'));
            else if (sortMode === 'nis') filtered.sort((a, b) => String(a.nis).localeCompare(String(b.nis), 'id', { numeric: true }));
            if (!tbody) return;
            const hideAct = (typeof Cloud !== 'undefined' && !Cloud.isAdmin()) ? 'hidden' : '';
            tbody.innerHTML = filtered.length ? filtered.map((s, idx) => `
                <tr class="hover:bg-slate-50 transition">
                    <td class="px-4 py-3 text-slate-500 font-medium">${idx + 1}</td>
                    <td class="px-4 py-3 font-semibold text-slate-700">${esc(s.nis)}</td>
                    <td class="px-4 py-3 font-bold text-slate-900">${esc(s.name)}</td>
                    <td class="px-4 py-3"><span class="px-2 py-0.5 rounded text-xs font-bold bg-blue-50 text-blue-700">${esc(s.gender)}</span></td>
                    <td class="px-4 py-3 font-medium text-slate-600">${esc(s.class)}</td>
                    <td class="px-4 py-3 text-center no-print">
                        <div data-admin-only class="flex justify-center gap-1.5 ${hideAct}">
                            <button onclick="openModalStudent('${s.id}')" class="btn btn-secondary py-1 px-2.5 text-xs">Edit</button>
                            <button onclick="deleteStudent('${s.id}')" class="btn btn-danger-outline py-1 px-2.5 text-xs">Hapus</button>
                        </div>
                    </td>
                </tr>
            `).join('') : `<tr><td colspan="6" class="text-center py-8 text-slate-400 italic">${activeClassId ? 'Belum ada peserta didik di kelas ini.' : 'Belum ada kelas aktif. Tambahkan kelas terlebih dahulu di menu Kelas & Rombel.'}</td></tr>`;
        }

        function openModalStudent(id = null) {
            if (!requireAdminStudentAction()) return;
            if (!activeClassId && !id) {
                showModal("Peringatan", "Belum ada kelas aktif. Buat kelas terlebih dahulu pada menu Kelas & Rombel.", "⚠️");
                return;
            }
            let form = document.getElementById('formStudent');
            if(form) form.reset();
            let elId = document.getElementById('stId');
            if(elId) elId.value = '';
            let clsObj = classes.find(c => c.classId === activeClassId);
            let elClass = document.getElementById('stClass');
            if (elClass) elClass.value = clsObj ? clsObj.className : '';
            
            if (id && typeof id === 'string') {
                let s = students.find(x => x.id === id);
                if (s) {
                    if(elId) elId.value = s.id;
                    document.getElementById('stNis').value = s.nis;
                    document.getElementById('stName').value = s.name;
                    document.getElementById('stGender').value = s.gender;
                    document.getElementById('stClass').value = s.class;
                }
            }
            
            let modal = document.getElementById('modalStudent');
            if(modal) modal.classList.remove('hidden');
        }

        function saveStudent(e) {
            if (e) e.preventDefault();
            if (!requireAdminStudentAction()) return;
            let elId = document.getElementById('stId');
            let id = (elId && elId.value) ? elId.value : genId('STU');
            let nis = document.getElementById('stNis').value.trim();
            let name = document.getElementById('stName').value.trim();
            let gender = document.getElementById('stGender').value;
            let clsObj = classes.find(c => c.classId === activeClassId);
            let clsInput = document.getElementById('stClass')?.value.trim();
            let clsName = clsInput || (clsObj ? clsObj.className : '-');

            let existingIdx = allStudents.findIndex(s => s.id === id);
            if (existingIdx >= 0) {
                allStudents[existingIdx].nis = nis;
                allStudents[existingIdx].name = name;
                allStudents[existingIdx].gender = gender;
                allStudents[existingIdx].class = clsName;
            } else {
                if (!activeClassId) {
                    showModal("Peringatan", "Belum ada kelas aktif. Buat kelas terlebih dahulu.", "⚠️");
                    return;
                }
                let data = { id, periodId: activePeriodId, classId: activeClassId, nis, name, gender, class: clsObj ? clsObj.className : clsName };
                allStudents.push(data);
            }
            
            saveAllData();
            loadActiveContextData();
            document.getElementById('modalStudent').classList.add('hidden');
            renderStudents();
            showModal("Berhasil", "Data peserta didik berhasil disimpan.", "✅");
        }

        function deleteStudent(id) {
            if (!requireAdminStudentAction()) return;
            showConfirm("Apakah Anda yakin ingin menghapus peserta didik ini?" + Integrity.describe(Integrity.studentDeps(id)), () => {
                Integrity.cascadeStudent(id);
                saveAllData();
                loadActiveContextData();
                renderStudents();
            });
        }

        function clearAllStudents() {
            if (!requireAdminStudentAction()) return;
            if (!students.length) {
                showModal("Informasi", "Daftar peserta didik di kelas ini sudah kosong.", "ℹ️");
                return;
            }
            showConfirm(`Kosongkan seluruh ${students.length} peserta didik di kelas aktif ini beserta semua absensi, nilai, tugas, wali, dan rapor terkait? Tindakan ini permanen.`, () => {
                students.map(s => s.id).forEach(id => Integrity.cascadeStudent(id));
                saveAllData();
                loadActiveContextData();
                renderStudents();
                showModal("Sukses", "Seluruh peserta didik di kelas aktif telah dikosongkan.", "✅");
            });
        }

        function exportStudentsCSV() {
            if (!students.length) return;
            let csv = "NISN,Nama,JK,Kelas\n";
            students.forEach(s => csv += `${s.nis},"${s.name}",${s.gender},${s.class}\n`);
            let blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
            let link = document.createElement("a");
            link.href = URL.createObjectURL(blob);
            link.download = `Siswa_${activePeriodId}.csv`;
            link.click();
        }

        function importStudentsCSV(e) {
            if (!requireAdminStudentAction()) { if (e && e.target) e.target.value = ''; return; }
            let file = e.target.files[0];
            if (!file) return;
            let reader = new FileReader();
            reader.onload = function(evt) {
                let lines = evt.target.result.split('\n').map(l => l.trim()).filter(l => l);
                for (let i = 1; i < lines.length; i++) {
                    let cols = lines[i].split(',').map(c => c.replace(/^"|"$/g, '').trim());
                    if (cols.length >= 3) {
                        let clsObj = classes.find(c => c.classId === activeClassId);
                        allStudents.push({ id: genId('STU'), periodId: activePeriodId, classId: activeClassId, nis: cols[0], name: cols[1], gender: cols[2], class: clsObj ? clsObj.className : 'VII.1' });
                    }
                }
                saveAllData();
                loadActiveContextData();
                renderStudents();
                showModal("Sukses", "Data siswa berhasil diimport.", "✅");
            };
            reader.readAsText(file);
        }
