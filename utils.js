exports.isId = (v) => typeof v === 'string' && /^[a-f\d]{24}$/i.test(v);
exports.escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
exports.str = (v) => (typeof v === 'string' ? v.trim() : '');
