window.DF = window.DF || {};

DF.github = {
  parseGithubUrl(input) {
    if (!input) return null;
    let s = String(input).trim();
    s = s.replace(/^https?:\/\//, '').replace(/\.git$/, '');
    let m = s.match(/^raw\.githubusercontent\.com\/([^/]+)\/([^/]+)\/(?:refs\/heads\/)?([^/]+)\/(.+)$/);
    if (m) return { owner: m[1], repo: m[2], branch: m[3], path: m[4] };
    m = s.match(/^github\.com\/([^/]+)\/([^/]+)(?:\/(?:blob|tree)\/([^/]+)(?:\/(.+))?)?$/);
    if (m) {
      let path = m[4] || 'catalog.json';
      if (path && !path.endsWith('.json')) path = path.replace(/\/$/, '') + '/catalog.json';
      return { owner: m[1], repo: m[2], branch: m[3] || 'main', path };
    }
    m = s.match(/^([^/\s]+)\/([^/\s]+)(?:\/([^/\s]+)\/(.+))?$/);
    if (m) return { owner: m[1], repo: m[2], branch: m[3] || 'main', path: m[4] || 'catalog.json' };
    return null;
  },
  sourceToJsonUrl(src) {
    return `https://raw.githubusercontent.com/${src.owner}/${src.repo}/${src.branch}/${src.path}`;
  },
  sourceApiUrl(src) {
    return `https://api.github.com/repos/${src.owner}/${src.repo}/contents/${src.path}?ref=${encodeURIComponent(src.branch)}`;
  },
  getSavesApiUrl(src) {
    const p = src.savesPath || 'donfilms-user.json';
    return `https://api.github.com/repos/${src.owner}/${src.repo}/contents/${encodeURIComponent(p)}?ref=${encodeURIComponent(src.branch)}`;
  },
  getUserDataUrl(src) {
    return `https://raw.githubusercontent.com/${src.owner}/${src.repo}/${src.branch}/user/userdata.json`;
  },
  getProfilePictureUrl(src) {
    return `https://raw.githubusercontent.com/${src.owner}/${src.repo}/${src.branch}/user/profilepicture.png`;
  },
  getUserDataApiUrl(src) {
    return `https://api.github.com/repos/${src.owner}/${src.repo}/contents/user/userdata.json?ref=${encodeURIComponent(src.branch)}`;
  },
  getProfilePictureApiUrl(src) {
    return `https://api.github.com/repos/${src.owner}/${src.repo}/contents/user/profilepicture.png?ref=${encodeURIComponent(src.branch)}`;
  }
};