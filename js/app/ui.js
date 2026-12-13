// js/app/ui.js
// Sistem dialog informasi, panduan pengisian, dan konfirmasi kontekstual agar guru
// langsung memahami apa yang sebenarnya terjadi tanpa mengira akunnya sedang error.

        const DIALOG_ICONS = {
            guide: '<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
            info: '<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>',
            access: '<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
            success: '<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>',
            error: '<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>',
            confirm: '<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M12 9v4m0 4h.01"/><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/></svg>'
        };

        /**
         * Menerjemahkan panggilan showModal(title, message, icon) menjadi tampilan kontekstual:
         * membedakan panduan pengisian form, info data kosong, batasan peran, sukses, dan kendala teknis.
         */
        function classifyModalContext(rawTitle, rawMessage, rawIcon) {
            const t = String(rawTitle || 'Informasi').trim();
            const m = String(rawMessage || '').trim();
            const lowT = t.toLowerCase();
            const lowM = m.toLowerCase();

            // 1. Berhasil / Tersimpan / Draf Siap
            if (/^(sukses|berhasil|tersimpan|draf siap|profil diperbarui|terima kasih|dokumen terbaca|kisi-kisi terbaca)/i.test(t) || rawIcon === '✅' || rawIcon === '✨') {
                return {
                    variant: 'success',
                    badge: /draf/i.test(t) ? 'Draf Siap Ditinjau' : 'Berhasil Disimpan',
                    title: t,
                    hint: '',
                    okLabel: 'Selesai',
                    focusId: null,
                    shortcut: null
                };
            }

            // 2. Pengaturan AI belum diaktifkan
            if (/ai belum siap/i.test(t)) {
                return {
                    variant: 'info',
                    badge: 'Pengaturan Fitur',
                    title: 'Fitur Asisten AI Belum Diaktifkan',
                    hint: 'Akun Anda berfungsi normal. Anda cukup mencentang pengaktifan AI satu kali pada menu Pengaturan sebelum memakai tombol ini.',
                    okLabel: 'Tutup',
                    focusId: null,
                    shortcut: {
                        label: 'Buka Pengaturan AI',
                        run: () => {
                            if (typeof switchView === 'function') switchView('settings');
                            const card = document.getElementById('aiSettingsCard');
                            if (card) setTimeout(() => card.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
                        }
                    }
                };
            }

            // 3. Pembatasan Peran (Guru Mapel mencoba mengubah data sekolah milik Admin)
            if (/akses dibatasi/i.test(t) || rawIcon === '🔒') {
                return {
                    variant: 'access',
                    badge: 'Hak Akses Peran',
                    title: 'Data Induk Dikelola Admin Sekolah',
                    hint: 'Akun Anda aktif dan normal sebagai Guru Mata Pelajaran. Perubahan daftar kelas dan siswa dilakukan melalui akun Admin Sekolah agar seragam bagi semua guru.',
                    okLabel: 'Mengerti',
                    focusId: null,
                    shortcut: null
                };
            }

            // 4. Kendala teknis nyata (file rusak, kuota penuh, gagal jaringan/AI)
            if (/gagal|bermasalah|tidak dapat dibaca|hampir penuh|peringatan penyimpanan/i.test(lowT) || rawIcon === '❌') {
                const isAi = /^ai gagal/i.test(t);
                return {
                    variant: 'error',
                    badge: isAi ? 'Koneksi Layanan AI' : 'Perlu Pemeriksaan',
                    title: t,
                    hint: isAi
                        ? 'Akun dan seluruh data administrasi Anda tetap aman (tidak ada perubahan yang hilang). Ikuti petunjuk di atas atau coba ulangi beberapa saat lagi.'
                        : 'Akun Anda tidak rusak dan data yang sudah tersimpan sebelumnya tetap aman.',
                    okLabel: 'Mengerti',
                    focusId: null,
                    shortcut: (/pengaturan\s*>\s*ai/i.test(m)) ? {
                        label: 'Buka Pengaturan AI',
                        run: () => {
                            if (typeof switchView === 'function') switchView('settings');
                            const card = document.getElementById('aiSettingsCard');
                            if (card) setTimeout(() => card.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
                        }
                    } : null
                };
            }

            // 5. Panduan pengisian / langkah belum lengkap (sebelumnya berjudul generik "Peringatan" / "Perhatian")
            if (lowT === 'peringatan' || lowT === 'perhatian' || lowT === 'periksa isian') {
                let friendlyTitle = 'Lengkapi Isian Terlebih Dahulu';
                let focusId = null;
                let okLabel = 'Baik, Mengerti';
                let shortcut = null;

                if (/capaian pembelajaran|\bcp\b/i.test(m)) {
                    friendlyTitle = 'Teks CP Belum Diisi';
                    focusId = 'uniCpDesc';
                    okLabel = 'Isi Teks CP';
                } else if (/tujuan pembelajaran|\btp\b/i.test(m)) {
                    friendlyTitle = 'Tujuan Pembelajaran Belum Dipilih';
                    if (typeof tpList !== 'undefined' && Array.isArray(tpList) && tpList.length === 0) {
                        shortcut = { label: 'Buka Menu Kurikulum', run: () => { if (typeof switchView === 'function') switchView('curriculum'); } };
                    }
                } else if (/iktp/i.test(m)) {
                    friendlyTitle = 'Indikator (IKTP) Belum Diisi';
                    focusId = 'aiKisiIktp';
                } else if (/peserta didik|siswa/i.test(m)) {
                    friendlyTitle = 'Peserta Didik Belum Dipilih';
                } else if (/wali/i.test(m)) {
                    friendlyTitle = 'Data Wali Siswa Belum Ada';
                    shortcut = { label: 'Buka Tab Data Wali', run: () => { if (typeof switchCommTab === 'function') switchCommTab('wali'); } };
                } else if (/unggah|pilih file|backup/i.test(m)) {
                    friendlyTitle = 'Berkas Belum Dipilih';
                } else if (/modul/i.test(m)) {
                    friendlyTitle = 'Modul Ajar Belum Dibuat';
                } else if (/kisi-kisi|soal/i.test(m)) {
                    friendlyTitle = 'Data Soal Belum Tersedia';
                } else if (/pilih minimal satu/i.test(m)) {
                    friendlyTitle = 'Belum Ada Butir yang Dicentang';
                } else if (/topik/i.test(m)) {
                    friendlyTitle = 'Topik Proyek Belum Diisi';
                    focusId = 'aiProyekTopic';
                } else if (/catatan masih kosong/i.test(m)) {
                    friendlyTitle = 'Catatan Masih Kosong';
                    focusId = 'prNarrative';
                } else if (/kunci\/skor maksimal/i.test(m)) {
                    friendlyTitle = 'Kunci & Jawaban Belum Lengkap';
                } else if (lowT === 'periksa isian') {
                    friendlyTitle = 'Periksa Kembali Isian Formulir';
                }

                return {
                    variant: 'guide',
                    badge: 'Panduan Pengisian',
                    title: friendlyTitle,
                    hint: 'Akun dan data Anda aman (tidak sedang error). Cukup lengkapi isian atau langkah di atas terlebih dahulu, lalu ulangi kembali.',
                    okLabel,
                    focusId,
                    shortcut
                };
            }

            // 6. Informasi umum / data masih kosong
            let infoShortcut = null;
            if (/bank soal masih kosong/i.test(lowM)) {
                infoShortcut = { label: 'Buka Bank Soal', run: () => { if (typeof switchView === 'function') switchView('bank-soal'); } };
            } else if (/nilai akhir lengkap/i.test(lowM)) {
                infoShortcut = { label: 'Buka Daftar Nilai', run: () => { if (typeof switchView === 'function') switchView('scores'); } };
            }
            return {
                variant: 'info',
                badge: lowT === 'dibatalkan' ? 'Dibatalkan' : 'Informasi',
                title: t,
                hint: /kosong|belum ada/i.test(lowM)
                    ? 'Akun Anda normal. Menu ini hanya memerlukan data awal terlebih dahulu sebelum dapat diproses.'
                    : '',
                okLabel: 'Mengerti',
                focusId: null,
                shortcut: infoShortcut
            };
        }

        let modalShortcutFn = null;
        let modalFocusAfterClose = null;

        function runModalShortcut() {
            const fn = modalShortcutFn;
            modalFocusAfterClose = null;
            closeModal();
            if (typeof fn === 'function') fn();
        }

        function showModal(title, message, icon = "", opts = {}) {
            const ctx = classifyModalContext(title, message, icon);
            const variant = opts.variant || ctx.variant;

            const card = document.getElementById('customModalCard');
            if (card) card.setAttribute('data-variant', variant);

            const elBadge = document.getElementById('modalBadge');
            if (elBadge) elBadge.innerText = opts.badge || ctx.badge;

            const elIcon = document.getElementById('modalIcon');
            if (elIcon) {
                elIcon.innerHTML = DIALOG_ICONS[variant] || DIALOG_ICONS.info;
                elIcon.classList.remove('hidden');
            }

            const elTitle = document.getElementById('modalTitle');
            if (elTitle) elTitle.innerText = opts.keepRawTitle ? title : ctx.title;

            const elMsg = document.getElementById('modalMessage');
            if (elMsg) elMsg.innerText = message;

            const elHint = document.getElementById('modalHintBox');
            const hintText = opts.hint !== undefined ? opts.hint : ctx.hint;
            if (elHint) {
                elHint.innerText = hintText || '';
                elHint.classList.toggle('hidden', !hintText);
            }

            const actBox = document.getElementById('modalActionContainer');
            const shortcut = opts.shortcut !== undefined ? opts.shortcut : ctx.shortcut;
            modalShortcutFn = shortcut ? shortcut.run : null;
            modalFocusAfterClose = opts.focusId !== undefined ? opts.focusId : ctx.focusId;

            if (actBox) {
                const okLabel = opts.okLabel || ctx.okLabel || 'Mengerti';
                actBox.innerHTML = shortcut
                    ? `<button type="button" onclick="closeModal()" class="btn btn-secondary px-4 py-2">${esc(okLabel)}</button>` +
                      `<button type="button" id="btnModalPrimary" onclick="runModalShortcut()" class="btn btn-primary px-4 py-2">${esc(shortcut.label)}</button>`
                    : `<button type="button" id="btnModalPrimary" onclick="closeModal()" class="btn btn-primary px-4 py-2">${esc(okLabel)}</button>`;
            }

            const modal = document.getElementById('customModal');
            if (modal) {
                modal.classList.remove('hidden');
                const pBtn = document.getElementById('btnModalPrimary');
                if (pBtn) setTimeout(() => { try { pBtn.focus(); } catch (_) {} }, 20);
            }
        }

        function closeModal() {
            modalShortcutFn = null;
            const focusId = modalFocusAfterClose;
            modalFocusAfterClose = null;
            let modal = document.getElementById('customModal');
            if (modal) modal.classList.add('hidden');
            if (focusId) {
                const target = document.getElementById(focusId);
                if (target && target.offsetParent !== null) {
                    setTimeout(() => { try { target.focus(); } catch (_) {} }, 30);
                }
            }
        }

        let confirmAction = null;
        function showConfirm(message, action, opts = {}) {
            const isGuide = !!(opts && (opts.variant === 'guide' || opts.title === 'Keluar dari Akun'));
            const card = document.getElementById('confirmModalCard');
            if (card) card.setAttribute('data-variant', isGuide ? 'guide' : 'error');

            const badge = document.getElementById('confirmBadge');
            if (badge) badge.innerText = (opts && opts.badge) ? opts.badge : (isGuide ? 'Konfirmasi Sesi' : 'Konfirmasi Diperlukan');

            const iconBox = document.getElementById('confirmIconBox');
            if (iconBox) iconBox.innerHTML = DIALOG_ICONS.confirm;

            let elTitle = document.getElementById('confirmTitle');
            if (elTitle) elTitle.innerText = (opts && opts.title) ? opts.title : 'Konfirmasi Tindakan';
            let elMsg = document.getElementById('confirmMessage');
            if (elMsg) elMsg.innerText = message;

            let btnOk = document.getElementById('btnConfirmOk');
            if (btnOk) {
                btnOk.innerText = (opts && opts.confirmText) ? opts.confirmText : 'Ya, Lanjutkan';
                btnOk.className = (opts && opts.primary) ? 'btn btn-primary px-4 py-2' : 'btn btn-danger px-4 py-2';
            }
            let btnCancel = document.getElementById('btnConfirmCancel');
            if (btnCancel) btnCancel.innerText = (opts && opts.cancelText) ? opts.cancelText : 'Batal';
            confirmAction = action;
            let modal = document.getElementById('modalConfirm');
            if (modal) modal.classList.remove('hidden');
        }

        function closeConfirm() {
            let modal = document.getElementById('modalConfirm');
            if (modal) modal.classList.add('hidden');
            confirmAction = null;
        }

        function executeConfirm() {
            if (typeof confirmAction === 'function') {
                confirmAction();
            }
            closeConfirm();
        }

        // ---------- Sidebar responsif (drawer di mobile & collapsible di desktop) ----------
        function isMobileLayout() { return window.matchMedia('(max-width: 767px)').matches; }
        function openSidebar() {
            const s = document.getElementById('sidebar'), o = document.getElementById('sidebarOverlay');
            if (!s) return;
            if (isMobileLayout()) {
                s.classList.add('open');
                if (o) o.classList.add('open');
                document.body.classList.add('sidebar-open');
            }
        }
        function closeSidebar() {
            const s = document.getElementById('sidebar'), o = document.getElementById('sidebarOverlay');
            if (s) s.classList.remove('open');
            if (o) o.classList.remove('open');
            document.body.classList.remove('sidebar-open');
        }
        function toggleSidebar() {
            const s = document.getElementById('sidebar');
            if (s && s.classList.contains('open')) closeSidebar(); else openSidebar();
        }
        function toggleDesktopSidebar() {
            const collapsed = document.body.classList.toggle('sidebar-collapsed');
            try { localStorage.setItem('ag_sidebar_collapsed', collapsed ? '1' : '0'); } catch (_) {}
        }
        (function restoreSidebarPref() {
            try {
                if (localStorage.getItem('ag_sidebar_collapsed') === '1') {
                    document.body.classList.add('sidebar-collapsed');
                }
            } catch (_) {}
        })();

        // ---------- Toast Ringkas Non-Blocking ----------
        function showToast(text, variant = 'success') {
            const box = document.getElementById('toastContainer');
            if (!box) return;
            const el = document.createElement('div');
            el.className = 'toast-item';
            const dotColor = variant === 'error' ? '#f87171' : variant === 'warning' ? '#fbbf24' : '#34d399';
            el.innerHTML = `<span style="width:8px;height:8px;border-radius:999px;background:${dotColor};margin-top:5px;flex-shrink:0"></span><div class="flex-1 leading-snug">${esc(text)}</div>`;
            box.appendChild(el);
            setTimeout(() => {
                el.style.opacity = '0';
                el.style.transition = 'opacity 0.2s ease';
                setTimeout(() => el.remove(), 220);
            }, 2800);
        }

        // ---------- Tutup Modal Klik Backdrop & Escape + Pintasan '/' ----------
        document.addEventListener('click', e => {
            if (e.target.closest && e.target.closest('#navMenu button, #navMenu a')) closeSidebar();
            if (e.target && e.target.id && e.target.id.startsWith('modal') && e.target.classList.contains('fixed') && e.target.id !== 'modalConfirm') {
                e.target.classList.add('hidden');
            }
        });
        document.addEventListener('keydown', e => {
            if (e.key === 'Escape') {
                closeSidebar();
                const cm = document.getElementById('customModal');
                if (cm && !cm.classList.contains('hidden')) { closeModal(); return; }
                const mc = document.getElementById('modalConfirm');
                if (mc && !mc.classList.contains('hidden')) { closeConfirm(); return; }
                const openModals = Array.from(document.querySelectorAll('[id^="modal"].fixed:not(.hidden)'));
                if (openModals.length) {
                    const topModal = openModals[openModals.length - 1];
                    if (topModal.id === 'modalProfile' && typeof Auth !== 'undefined') Auth.closeProfileModal();
                    else topModal.classList.add('hidden');
                }
                return;
            }
            if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) {
                const tag = (document.activeElement && document.activeElement.tagName || '').toLowerCase();
                if (tag === 'input' || tag === 'textarea' || tag === 'select' || (document.activeElement && document.activeElement.isContentEditable)) return;
                const navInp = document.getElementById('navFilterInput');
                if (navInp && !isMobileLayout() && !document.body.classList.contains('sidebar-collapsed')) {
                    e.preventDefault();
                    navInp.focus();
                    navInp.select();
                }
            }
        });
        window.addEventListener('resize', () => { if (!isMobileLayout()) closeSidebar(); });
