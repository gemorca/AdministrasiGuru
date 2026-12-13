function esc(v) {
    if (v === null || v === undefined) return '';
    return String(v).replace(/[&<>"']/g, c => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
}

function sanitizeHtml(html) {
    const doc = new DOMParser().parseFromString('<body>' + String(html || '') + '</body>', 'text/html');
    doc.querySelectorAll('script,iframe,object,embed,link,meta,base,form').forEach(n => n.remove());
    doc.body.querySelectorAll('*').forEach(el => {
        for (const a of Array.from(el.attributes)) {
            const n = a.name.toLowerCase();
            const v = a.value.replace(/\s+/g, '').toLowerCase();
            if (n.startsWith('on') || (['href', 'src', 'xlink:href', 'action', 'formaction'].includes(n) && /^(javascript|vbscript|data:text\/html)/.test(v))) {
                el.removeAttribute(a.name);
            }
        }
    });
    return doc.body.innerHTML;
}
