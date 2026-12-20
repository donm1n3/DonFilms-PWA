window.DF = window.DF || {};

(function() {
  const st = DF.state, els = st.els, U = DF.utils;

  function formatDict(text) {
    return text.split('\n').filter(l=>l.trim()).map(l => {
      const m = l.match(/^(.+?)\s+[—–-]\s+(.+)$/);
      return m ? `<div class="dict-line"><span class="dict-word">${U.escapeHtml(m[1].trim())}</span><span class="dict-dash">—</span><span class="dict-trans">${U.escapeHtml(m[2].trim())}</span></div>`
               : `<div class="dict-line"><span class="dict-word">${U.escapeHtml(l)}</span></div>`;
    }).join('');
  }

  function init() {
    els.noteEditBtn.onclick = () => { if(!st.currentItem) return; els.noteTextarea.value = (st.userData.notes[st.currentItem.id]||{}).text||''; els.noteBody.hidden=true; els.noteEditor.hidden=false; els.noteTextarea.focus(); };
    els.noteCancelBtn.onclick = () => { els.noteEditor.hidden=true; els.noteBody.hidden = !(st.userData.notes[st.currentItem?.id]||{}).text; };
    els.noteSaveBtn.onclick = async () => { if(!st.currentItem) return; if(!st.userData.notes[st.currentItem.id]) st.userData.notes[st.currentItem.id]={}; st.userData.notes[st.currentItem.id].text=els.noteTextarea.value.trim(); await DF.userdata.saveUserData(); DF.player.playItem(st.currentItem); };

    els.dictEditBtn.onclick = () => { if(!st.currentItem) return; els.dictTextarea.value = (st.userData.notes[st.currentItem.id]||{}).dict||''; els.dictBody.hidden=true; els.dictEditor.hidden=false; els.dictTextarea.focus(); };
    els.dictCancelBtn.onclick = () => { els.dictEditor.hidden=true; els.dictBody.hidden = !(st.userData.notes[st.currentItem?.id]||{}).dict; };
    els.dictSaveBtn.onclick = async () => { if(!st.currentItem) return; if(!st.userData.notes[st.currentItem.id]) st.userData.notes[st.currentItem.id]={}; st.userData.notes[st.currentItem.id].dict=els.dictTextarea.value.trim(); await DF.userdata.saveUserData(); DF.player.playItem(st.currentItem); };
    els.dictTranslateBtn.onclick = async () => {
      if(!('Translator' in window)) return alert('Только Chrome/Edge.');
      try {
        const t = await Translator.create({sourceLanguage:'en', targetLanguage:'ru'}); const lines = els.dictTextarea.value.split('\n'); const out = [];
        for(const l of lines) { if(!l.trim() || l.includes('—') || l.includes('-')) { out.push(l); continue; } try { out.push(`${l} — ${await t.translate(l)}`); } catch { out.push(l); } }
        els.dictTextarea.value = out.join('\n');
      } catch(e) { alert('Ошибка перевода'); }
    };

    els.reviewEditBtn.onclick = () => { if(!st.currentItem) return; els.reviewTextarea.value = st.userData.reviews[st.currentItem.id]||''; els.reviewBody.hidden=true; els.reviewEditor.hidden=false; els.reviewTextarea.focus(); };
    els.reviewCancelBtn.onclick = () => { els.reviewEditor.hidden=true; els.reviewBody.hidden = !st.userData.reviews[st.currentItem?.id]; };
    els.reviewSaveBtn.onclick = async () => { if(!st.currentItem) return; const v=els.reviewTextarea.value.trim(); if(v) st.userData.reviews[st.currentItem.id]=v; else delete st.userData.reviews[st.currentItem.id]; await DF.userdata.saveUserData(); DF.player.playItem(st.currentItem); };
  }

  DF.extras = { formatDict, init };
})();