window.DF = window.DF || {};

DF.utils = {
  localDateStr(d = new Date()) {
    const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  },
  timeAgo(ts) {
    const diff = Date.now() - ts;
    const min = Math.floor(diff / 60000);
    if (min < 1) return 'только что';
    if (min < 60) return `${min} мин назад`;
    const hr = Math.floor(min / 60);
    if (hr < 24) return `${hr} ч назад`;
    const d = Math.floor(hr / 24);
    if (d < 7) return `${d} дн назад`;
    return new Date(ts).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
  },
  escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  },
  formatDate(d) {
    if(!d) return 'Без даты';
    const p=d.split('-');
    return p.length===3 ? `${p[2]}.${p[1]}.${p[0]}` : `${p[1]}.${p[0]}`;
  },
  toBase64(str) {
    const b = new TextEncoder().encode(str);
    let bin='';
    b.forEach(x=>bin+=String.fromCharCode(x));
    return btoa(bin);
  },
  fromBase64(b64) {
    const bin=atob(b64.replace(/\s/g,'')), b=new Uint8Array(bin.length);
    for(let i=0;i<bin.length;i++) b[i]=bin.charCodeAt(i);
    return new TextDecoder().decode(b);
  }
};