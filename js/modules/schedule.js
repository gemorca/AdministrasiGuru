// js/modules/schedule.js
// Dipecah dari sistem_administrasi_guru.html (Tahap 0). Skrip klasik: fungsi bersifat global.
        function renderSchedule() {
            let grid = document.getElementById('scheduleGridBody');
            if (!grid) return;
            let days = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
            let maxHour = 10;
            let html = '';
            for(let i = 1; i <= maxHour; i++) {
                html += `<tr><td class="p-2 border font-bold text-center bg-slate-50 text-slate-700">${i}</td>`;
                days.forEach(day => {
                    let sch = schedules.find(s => {
                        if(s.day !== day) return false;
                        let parts = s.hour.split('-').map(Number);
                        if(parts.length === 1) return parts[0] === i;
                        return i >= parts[0] && i <= parts[1];
                    });
                    if(sch) {
                        let clsObj = classes.find(c => c.classId === sch.classId);
                        let cName = clsObj ? clsObj.className : '-';
                        html += `<td class="p-2 border bg-blue-50 text-center relative group transition-colors hover:bg-blue-100 cursor-pointer" onclick="openModalSchedule('${sch.id}')" title="Klik untuk edit jadwal">
                            <span class="font-bold text-blue-700 text-xs block">Kelas ${esc(cName)}</span>
                            <button type="button" onclick="event.stopPropagation(); deleteSchedule('${sch.id}')" class="hidden group-hover:flex absolute top-1 right-1 bg-red-500 hover:bg-red-600 text-white text-[10px] w-4 h-4 rounded-full shadow-sm leading-none items-center justify-center font-bold" title="Hapus jadwal">×</button>
                        </td>`;
                    } else {
                        html += `<td class="p-2 border text-center text-slate-300 font-light">-</td>`;
                    }
                });
                html += `</tr>`;
            }
            grid.innerHTML = html;
        }

        function openModalSchedule(id = null) {
            if (!classes.length) {
                showModal("Peringatan", "Belum ada kelas terdaftar. Tambahkan kelas terlebih dahulu di menu Kelas & Rombel.", "⚠️");
                return;
            }
            let form = document.getElementById('formSchedule');
            if (form) form.reset();
            let elId = document.getElementById('schId');
            if (elId) elId.value = '';
            let sel = document.getElementById('schClass');
            if(sel) sel.innerHTML = classes.map(c => `<option value="${c.classId}">Kelas ${esc(c.className)}</option>`).join('');
            let titleEl = document.getElementById('modalScheduleTitle');
            if (id && typeof id === 'string') {
                let s = allSchedules.find(x => x.id === id);
                if (s) {
                    if (elId) elId.value = s.id;
                    if (sel) sel.value = s.classId;
                    document.getElementById('schDay').value = s.day;
                    document.getElementById('schHour').value = s.hour;
                    if (titleEl) titleEl.innerText = 'Edit Jadwal Mengajar';
                }
            } else if (titleEl) {
                titleEl.innerText = 'Tambah Jadwal Mengajar';
            }
            document.getElementById('modalSchedule').classList.remove('hidden'); 
        }

        function saveSchedule(e) {
            e.preventDefault();
            let elId = document.getElementById('schId');
            let id = (elId && elId.value) ? elId.value : '';
            let classId = document.getElementById('schClass').value;
            let day = document.getElementById('schDay').value;
            let hour = document.getElementById('schHour').value.trim();
            if (!classId) { showModal("Peringatan", "Pilih kelas terlebih dahulu.", "⚠️"); return; }
            let idx = id ? allSchedules.findIndex(s => s.id === id) : -1;
            if (idx >= 0) {
                Object.assign(allSchedules[idx], { classId, day, hour });
            } else {
                allSchedules.push({ id: genId('SCH'), periodId: activePeriodId, classId, day, hour });
            }
            saveAllData();
            loadActiveContextData();
            renderSchedule();
            document.getElementById('modalSchedule').classList.add('hidden');
            document.getElementById('formSchedule').reset();
            if (elId) elId.value = '';
            showModal("Sukses", idx >= 0 ? "Jadwal mengajar berhasil diperbarui." : "Jadwal mengajar berhasil ditambahkan.", "✅");
        }

        function deleteSchedule(id) {
            showConfirm("Apakah Anda yakin ingin menghapus jadwal ini?", () => {
                allSchedules = allSchedules.filter(s => s.id !== id);
                saveAllData();
                loadActiveContextData();
                renderSchedule();
            });
        }

        function clearAllSchedules() {
            if (!schedules.length) {
                showModal("Informasi", "Jadwal mengajar sudah kosong.", "ℹ️");
                return;
            }
            showConfirm(`Kosongkan seluruh ${schedules.length} jadwal mengajar pada periode ini?`, () => {
                allSchedules = allSchedules.filter(s => s.periodId !== activePeriodId);
                saveAllData();
                loadActiveContextData();
                renderSchedule();
                showModal("Sukses", "Seluruh jadwal mengajar telah dikosongkan.", "✅");
            });
        }

        function formatCell(text) {
            if (!text) return '-';
            // Memisahkan teks berdasarkan baris baru, lalu memberikan garis pembatas (border-bottom) pada setiap poinnya
            let lines = text.split('\n').filter(l => l.trim().length > 0);
            if (lines.length > 1) {
                return lines.map(l => `<div class="border-b border-slate-300 border-dashed pb-2 mb-2 last:border-0 last:pb-0 last:mb-0 leading-relaxed">${esc(l)}</div>`).join('');
            }
            return `<div class="leading-relaxed">${esc(text)}</div>`;
        }
