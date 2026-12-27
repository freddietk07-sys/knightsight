// Keep the scope fixed for the lifetime of the page, including pending writes.
const activeKey = 'knightsight:active-account';
const rosterKey = 'knightsight:account:';
export const validName = name => typeof name === 'string' && /^[\w-]{1,40}$/.test(name);
export const normalized = name => String(name || '').trim().toLowerCase();

export function accounts(storage) {
  function read(key) {
    try { return storage?.getItem(key) || '' } catch { return '' }
  }
  const selected = read(activeKey);
  const scope = validName(selected) ? normalized(selected) : '';
  const localKey = key => scope ? 'knightsight:user:' + scope + ':' + key : 'knightshift:' + key;
  function remember(name, accountScope) {
    if (!validName(name) || (accountScope !== '' && accountScope !== normalized(name))) return;
    storage.setItem(rosterKey + normalized(name), JSON.stringify({name, scope: accountScope}));
  }
  function list() {
    const entries = [];
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i);
      if (!key?.startsWith(rosterKey)) continue;
      try {
        const row = JSON.parse(read(key));
        if (validName(row.name) && (row.scope === '' || row.scope === normalized(row.name))) entries.push(row);
      } catch {}
    }
    return entries.sort((a,b) => a.name.localeCompare(b.name));
  }
  function activate(row) {
    remember(row.name, row.scope);
    const prefix=row.scope?'knightsight:user:'+row.scope+':':'knightshift:';
    storage.setItem(prefix+'username',JSON.stringify(row.name));
    storage.setItem(activeKey, row.scope);
  }
  return {scope, localKey, database: 'knightshift-local-v2' + (scope ? ':' + scope : ''), list, remember, activate};
}
export const account = accounts(globalThis.localStorage);
