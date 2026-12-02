// js/modules/attendance.js
// Dipecah dari sistem_administrasi_guru.html (Tahap 0). Skrip klasik: fungsi bersifat global.
        function renderAttInput() {
            let today = new Date().toISOString().split('T')[0];
            let editId = document.getElementById('meetEditId')?.value || '';
            let elDate = document.getElementById('meetDate');
            if (elDate && !elDate.value) elDate.value = today;
            let elNum = document.getElementById('meetNum');
            if (elNum && !editId) elNum.value = meetings.length + 1;
            let elInfo = document.getElementById('attStudentCountInfo');
            if (elInfo) elInfo.innerText = `Total Siswa: ${students.length}`;

            let tbody = document.getElementById('attendanceInputBody');
            if (!tbody) return;
            tbody.innerHTML = students.length ? students.map((s, idx) => {
                let rec = editId ? allAttendance.find(a => a.meetingId === editId && a.studentId === s.id) : null;
                let stVal = rec ? rec.status : 'H';
                let noteVal = rec ? (rec.note || '') : '';
                return `
                <tr class="hover:bg-slate-50 transition">
                    <td class="px-4 py-2.5 text-slate-500 font-medium">${idx + 1}</td>
                    <td class="px-4 py-2.5 font-semibold text-slate-700">${esc(s.nis)}</td>
                    <td class="px-4 py-2.5 font-bold text-slate-900">${esc(s.name)}</td>
                    <td class="px-4 py-2.5 text-center">
                        <div class="flex gap-2 justify-center text-xs font-bold">
                            <label class="px-2 py-1 bg-emerald-50 text-emerald-700 rounded cursor-pointer border"><input type="radio" name="att_${s.id}" value="H" class="att-rad mr-1" ${stVal === 'H' ? 'checked' : ''}> H</label>
                            <label class="px-2 py-1 bg-amber-50 text-amber-700 rounded cursor-pointer border"><input type="radio" name="att_${s.id}" value="S" class="att-rad mr-1" ${stVal === 'S' ? 'checked' : ''}> S</label>
                            <label class="px-2 py-1 bg-blue-50 text-blue-700 rounded cursor-pointer border"><input type="radio" name="att_${s.id}" value="I" class="att-rad mr-1" ${stVal === 'I' ? 'checked' : ''}> I</label>
                            <label class="px-2 py-1 bg-red-50 text-red-700 rounded cursor-pointer border"><input type="radio" name="att_${s.id}" value="A" class="att-rad mr-1" ${stVal === 'A' ? 'checked' : ''}> A</label>
                        </div>
                    </td>
                    <td class="px-4 py-2.5"><input type="text" id="att_n_${s.id}" value="${esc(noteVal)}" placeholder="Keterangan..." class="border border-slate-200 px-3 py-1 text-xs w-full rounded-lg"></td>
                </tr>
            `;}).join('') : `<tr><td colspan="5" class="text-center py-8 text-slate-400 italic">Belum ada data peserta didik di kelas ini.</td></tr>`;
        }

        function setAllPresent() { document.querySelectorAll('.att-rad[value="H"]').forEach(r => r.checked = true); }

        function editMeeting(id) {
            let m = allMeetings.find(x => x.id === id);
            if (!m) return;
            let elEdit = document.getElementById('meetEditId');
            if (elEdit) elEdit.value = m.id;
            document.getElementById('meetNum').value = m.num || '';
            document.getElementById('meetDate').value = m.date || '';
            document.getElementById('meetTime').value = m.time || '';
            document.getElementById('meetTopic').value = m.topic || '';
            if (document.getElementById('meetModel') && m.model) document.getElementById('meetModel').value = m.model;
            if (document.getElementById('meetMedia')) document.getElementById('meetMedia').value = m.media || '';
            document.getElementById('btnCancelMeetEdit')?.classList.remove('hidden');
            let btnSave = document.getElementById('btnSaveAttendance');
            if (btnSave) btnSave.innerText = 'Perbarui Absensi & Jurnal';
            renderAttInput();
            document.getElementById('formMeeting')?.scrollIntoView({ behavior: 'smooth' });
        }

        function cancelEditMeeting() {
            let elEdit = document.getElementById('meetEditId');
            if (elEdit) elEdit.value = '';
            document.getElementById('formMeeting')?.reset();
            document.getElementById('btnCancelMeetEdit')?.classList.add('hidden');
            let btnSave = document.getElementById('btnSaveAttendance');
            if (btnSave) btnSave.innerText = 'Simpan Absensi & Jurnal';
            renderAttInput();
        }

        function saveAttendance() {
            if (!activeClassId) {
                showModal("Peringatan", "Belum ada kelas aktif. Tambahkan kelas terlebih dahulu.", "⚠️");
                return;
            }
            let editId = document.getElementById('meetEditId')?.value || '';
            let num = document.getElementById('meetNum').value;
            let date = document.getElementById('meetDate').value;
            let time = document.getElementById('meetTime').value;
            let topic = document.getElementById('meetTopic').value;
            let model = document.getElementById('meetModel')?.value || '';
            let media = document.getElementById('meetMedia')?.value || '';

            let idx = editId ? allMeetings.findIndex(m => m.id === editId) : -1;
            let mId = idx >= 0 ? editId : genId('MTG');
            if (idx >= 0) {
                Object.assign(allMeetings[idx], { num, date, time, topic, model, media });
                allAttendance = allAttendance.filter(a => a.meetingId !== mId);
            } else {
                allMeetings.push({ id: mId, periodId: activePeriodId, classId: activeClassId, num, date, time, topic, model, media });
            }
            students.forEach(s => {
                let stat = document.querySelector(`input[name="att_${s.id}"]:checked`)?.value || 'H';
                let note = document.getElementById(`att_n_${s.id}`)?.value.trim() || '';
                let rec = { id: genId('ATT'), periodId: activePeriodId, meetingId: mId, studentId: s.id, status: stat };
                if (note) rec.note = note;
                allAttendance.push(rec);
            });
            if (document.getElementById('meetEditId')) document.getElementById('meetEditId').value = '';
            document.getElementById('btnCancelMeetEdit')?.classList.add('hidden');
            let btnSave = document.getElementById('btnSaveAttendance');
            if (btnSave) btnSave.innerText = 'Simpan Absensi & Jurnal';
            document.getElementById('meetTime').value = '';
            document.getElementById('meetTopic').value = '';
            if (document.getElementById('meetMedia')) document.getElementById('meetMedia').value = '';
            saveAllData();
            loadActiveContextData();
            renderAttInput();
            renderMtgHistory();
            showModal("Sukses", idx >= 0 ? "Pertemuan dan absensi berhasil diperbarui." : "Absensi dan jurnal berhasil disimpan.", "✅");
        }

        function renderMtgHistory() {
            let tbody = document.getElementById('meetingHistoryBody');
            if (!tbody) return;
            let q = (document.getElementById('searchMeeting')?.value || '').toLowerCase();
            let list = meetings.filter(m => !q || String(m.topic || '').toLowerCase().includes(q) || String(m.model || '').toLowerCase().includes(q));
            tbody.innerHTML = list.length ? list.map(m => {
                let mAtt = attendance.filter(a => a.meetingId === m.id);
                let h = mAtt.filter(a => a.status === 'H').length;
                let s = mAtt.filter(a => a.status === 'S').length;
                let i = mAtt.filter(a => a.status === 'I').length;
                let al = mAtt.filter(a => a.status === 'A').length;
                let summary = mAtt.length ? `${h} / ${s} / ${i} / ${al}` : '-';
                return `
                <tr>
                    <td class="px-4 py-3 font-bold">${esc(m.num)}</td>
                    <td class="px-4 py-3">${esc(m.date)}</td>
                    <td class="px-4 py-3">${esc(m.time)}</td>
                    <td class="px-4 py-3 font-bold">${esc(m.topic)}</td>
                    <td class="px-4 py-3 text-xs">${esc(m.model || '-')}</td>
                    <td class="px-4 py-3 text-center text-xs font-semibold">${summary}</td>
                    <td class="px-4 py-3 text-center no-print whitespace-nowrap">
                        <button onclick="editMeeting('${m.id}')" class="text-blue-600 font-bold text-xs bg-blue-50 px-2 py-1 rounded mr-1">Edit</button>
                        <button onclick="deleteMeeting('${m.id}')" class="text-red-600 font-bold text-xs bg-red-50 px-2 py-1 rounded">Hapus</button>
                    </td>
                </tr>
            `;}).join('') : `<tr><td colspan="7" class="text-center py-8 text-slate-400 italic">Belum ada riwayat pertemuan & jurnal.</td></tr>`;
        }

        function deleteMeeting(id) {
            showConfirm("Apakah Anda yakin ingin menghapus pertemuan ini?", () => {
                allMeetings = allMeetings.filter(m => m.id !== id);
                allAttendance = allAttendance.filter(a => a.meetingId !== id);
                if (document.getElementById('meetEditId')?.value === id) cancelEditMeeting();
                saveAllData();
                loadActiveContextData();
                renderAttInput();
                renderMtgHistory();
            });
        }

        function clearAllMeetings() {
            if (!meetings.length) {
                showModal("Informasi", "Riwayat pertemuan & absensi di kelas ini sudah kosong.", "ℹ️");
                return;
            }
            let mIds = new Set(meetings.map(m => m.id));
            showConfirm(`Kosongkan seluruh ${meetings.length} pertemuan beserta semua data kehadiran siswa di kelas aktif ini?`, () => {
                allMeetings = allMeetings.filter(m => !mIds.has(m.id));
                allAttendance = allAttendance.filter(a => !mIds.has(a.meetingId));
                cancelEditMeeting();
                saveAllData();
                loadActiveContextData();
                renderAttInput();
                renderMtgHistory();
                if (typeof renderRecapAtt === 'function') renderRecapAtt();
                showModal("Sukses", "Seluruh pertemuan dan absensi di kelas ini telah dikosongkan.", "✅");
            });
        }

        function calcAttStats(stId) {
            let stAtt = attendance.filter(a => a.studentId === stId);
            let tot = stAtt.length;
            let H = stAtt.filter(a => a.status === 'H').length;
            let pct = tot ? Math.round((H / tot) * 10000) / 100 : 100;
            return { tot, H, S: stAtt.filter(a => a.status === 'S').length, I: stAtt.filter(a => a.status === 'I').length, A: stAtt.filter(a => a.status === 'A').length, pct };
        }

        function renderRecapAtt() {
            let tbody = document.getElementById('recapAttendanceBody');
            if (!tbody) return;
            let q = (document.getElementById('searchRecapAtt')?.value || '').toLowerCase();
            let list = students.filter(s => !q || s.name.toLowerCase().includes(q) || String(s.nis).includes(q));
            let totPct = 0, high = 0, low = 0;
            students.forEach(s => {
                let st = calcAttStats(s.id);
                totPct += st.pct;
                if (st.pct >= 90) high++;
                if (st.pct < 80) low++;
            });
            let elTot = document.getElementById('rTotMtg'); if (elTot) elTot.innerText = meetings.length;
            let elAvg = document.getElementById('rAvgHadirPct'); if (elAvg) elAvg.innerText = (students.length && meetings.length) ? (Math.round((totPct / students.length) * 10) / 10 + '%') : '0%';
            let elHigh = document.getElementById('rHighAtt'); if (elHigh) elHigh.innerText = `${meetings.length ? high : 0} Siswa`;
            let elLow = document.getElementById('rLowAtt'); if (elLow) elLow.innerText = `${meetings.length ? low : 0} Siswa`;

            tbody.innerHTML = list.length ? list.map((s, idx) => {
                let st = calcAttStats(s.id);
                return `
                    <tr>
                        <td class="px-4 py-3">${idx + 1}</td>
                        <td class="px-4 py-3 font-semibold">${esc(s.nis)}</td>
                        <td class="px-4 py-3 font-bold">${esc(s.name)}</td>
                        <td class="px-2 py-3 text-center">${st.H}</td>
                        <td class="px-2 py-3 text-center">${st.S}</td>
                        <td class="px-2 py-3 text-center">${st.I}</td>
                        <td class="px-2 py-3 text-center">${st.A}</td>
                        <td class="px-2 py-3 text-center">0</td>
                        <td class="px-3 py-3 text-center font-bold bg-blue-50 text-blue-700">${st.pct}%</td>
                    </tr>
                `;
            }).join('') : `<tr><td colspan="9" class="text-center py-8 text-slate-400 italic">Belum ada data peserta didik.</td></tr>`;
        }

        function exportAttendanceCSV() {
            if (!students.length) return;
            let csv = "NISN,Nama Siswa,H,S,I,A,Persentase Hadir\n";
            students.forEach(s => {
                let st = calcAttStats(s.id);
                csv += `${s.nis},"${s.name}",${st.H},${st.S},${st.I},${st.A},${st.pct}%\n`;
            });
            let blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
            let link = document.createElement("a");
            link.href = URL.createObjectURL(blob);
            link.download = `Rekap_Kehadiran_${activePeriodId}.csv`;
            link.click();
        }
