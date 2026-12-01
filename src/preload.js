const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('genius', {
  // Data
  getData: () => ipcRenderer.invoke('get-data'),
  fetchNow: (mode) => ipcRenderer.invoke('fetch-now', mode),
  getDataDir: () => ipcRenderer.invoke('get-data-dir'),
  quitApp: () => ipcRenderer.invoke('quit-app'),
  getAppVersion: () => ipcRenderer.invoke('get-app-version'),
  isTestMode: () => ipcRenderer.invoke('is-test-mode'),
  getDxpIntelligence: (opts) => ipcRenderer.invoke('get-dxp-intelligence', opts),
  getDxpEvents: () => ipcRenderer.invoke('get-dxp-events'),

  // Item stats from RS Wiki
  getItemStats:          (name) => ipcRenderer.invoke('get-item-stats', name),
  getLiveItemPrice:      (id) => ipcRenderer.invoke('get-live-item-price', id),
  getUpdateRiskSettings: () => ipcRenderer.invoke('get-update-risk-settings'),
  setUpdateRiskSettings: (s) => ipcRenderer.invoke('set-update-risk-settings', s),
  getUpdateRisks: () => ipcRenderer.invoke('get-update-risks'),
  dismissUpdateRisk: (key) => ipcRenderer.invoke('dismiss-update-risk', key),
  getAlmanacSignals: () => ipcRenderer.invoke('get-almanac-signals'),
  onGeReader: (cb) => { ipcRenderer.removeAllListeners('ge-reader-result'); ipcRenderer.on('ge-reader-result', (_, offer) => cb(offer)); },
  testGeReader: (file) => ipcRenderer.invoke('test-ge-reader', file),
  getInbox: () => ipcRenderer.invoke('get-inbox'),
  testSeedInbox: (list) => ipcRenderer.invoke('test-seed-inbox', list),
  markInboxRead: (kind, upTo) => ipcRenderer.invoke('mark-inbox-read', kind, upTo),
  clearInbox: (id) => ipcRenderer.invoke('clear-inbox', id),
  syncRole: 'hub',
  syncStartPairing: () => ipcRenderer.invoke('sync-start-pairing'),
  syncCancelPairing: () => ipcRenderer.invoke('sync-cancel-pairing'),
  syncNetworkStatus: () => ipcRenderer.invoke('sync-network-status'),
  syncSetTrusted: (name, on) => ipcRenderer.invoke('sync-set-trusted', name, on),
  syncListDevices: () => ipcRenderer.invoke('sync-list-devices'),
  syncUnpairDevice: (id) => ipcRenderer.invoke('sync-unpair-device', id),
  syncGetConflicts: () => ipcRenderer.invoke('sync-get-conflicts'),
  syncClearConflicts: () => ipcRenderer.invoke('sync-clear-conflicts'),
  getItemLiveHistory: (id, days) => ipcRenderer.invoke('get-item-live-history', id, days),
  getLiveNormal: (id) => ipcRenderer.invoke('get-live-normal', id),
  getNewSourceDrops: (force) => ipcRenderer.invoke('get-new-source-drops', force),
  getDropWatch: (name) => ipcRenderer.invoke('get-drop-watch', name),
  getRecentPrices: (force) => ipcRenderer.invoke('get-recent-prices', force),
  getLiveFalling: (ids) => ipcRenderer.invoke('get-live-falling', ids),
  getItemLiveHourly: (id, days) => ipcRenderer.invoke('get-item-live-hourly', id, days),
  getItemDailyRange: (id, days) => ipcRenderer.invoke('get-item-daily-range', id, days),
  getLiveHourlyStatus: () => ipcRenderer.invoke('get-live-hourly-status'),
  syncLiveHourly: () => ipcRenderer.invoke('sync-live-hourly'),
  findInPage: (text, opts) => ipcRenderer.invoke('find-in-page', text, opts),
  onFoundInPage: (cb) => { ipcRenderer.removeAllListeners('found-in-page'); ipcRenderer.on('found-in-page', (_, r) => cb(r)); },
  getItemLiveTimeseries: (id, lookback) => ipcRenderer.invoke('get-item-live-timeseries', id, lookback),
  getLaunches:           () => ipcRenderer.invoke('get-launches'),
  getDropSources:        (name) => ipcRenderer.invoke('get-drop-sources', name),
  searchMonsters:        (query) => ipcRenderer.invoke('search-monsters', query),
  getMonsterDrops:       (name, mode) => ipcRenderer.invoke('get-monster-drops', name, mode),
  getMonsterInfo:        (name, mode) => ipcRenderer.invoke('get-monster-info', name, mode),
  getItemProducts:       (name) => ipcRenderer.invoke('get-item-products', name),
  getItemHistory:        (id)   => ipcRenderer.invoke('get-item-history', id),
  getItemHistoryLocal:   (id)   => ipcRenderer.invoke('get-item-history-local', id),
  getHistoryStatus:      ()     => ipcRenderer.invoke('get-history-status'),
  getHistoryPopulatedIds:()     => ipcRenderer.invoke('get-history-populated-ids'),
  getSignalTrend:        (limits) => ipcRenderer.invoke('get-signal-trend', limits),
  getRealTimeMovers:     (windowDays) => ipcRenderer.invoke('get-real-time-movers', windowDays),
  startHistoryPopulation:(ids)  => ipcRenderer.invoke('start-history-population', ids),
  stopHistoryPopulation: ()     => ipcRenderer.invoke('stop-history-population'),
  onHistoryProgress:     (cb)   => ipcRenderer.on('history-progress', (_, d) => cb(d)),

  // Settings
  getSettings: () => ipcRenderer.invoke('get-settings'),
  saveSettings: (s) => ipcRenderer.invoke('save-settings', s),

  // Watchlist
  getWatchlist: () => ipcRenderer.invoke('get-watchlist'),
  setWatchlist: (list) => ipcRenderer.invoke('set-watchlist', list),

  getHidden:    () => ipcRenderer.invoke('get-hidden'),
  setHidden:    (list) => ipcRenderer.invoke('set-hidden', list),

  // DXP Almanac watchlist + notifications (separate from the main watchlist)
  getDxpWatchlist: () => ipcRenderer.invoke('get-dxp-watchlist'),
  setDxpWatchlist: (list) => ipcRenderer.invoke('set-dxp-watchlist', list),
  getDxpNotificationSettings: () => ipcRenderer.invoke('get-dxp-notification-settings'),
  setDxpNotificationSettings: (s) => ipcRenderer.invoke('set-dxp-notification-settings', s),

  // Main watchlist daily digest notification (separate from DXP's own)
  getWatchlistNotificationSettings: () => ipcRenderer.invoke('get-watchlist-notification-settings'),
  setWatchlistNotificationSettings: (s) => ipcRenderer.invoke('set-watchlist-notification-settings', s),
  getPortfolioDigestSettings: () => ipcRenderer.invoke('get-portfolio-digest-settings'),
  setPortfolioDigestSettings: (s) => ipcRenderer.invoke('set-portfolio-digest-settings', s),

  // Date-based reminders (Alerts tab)
  getReminders: () => ipcRenderer.invoke('get-reminders'),
  saveReminder: (r) => ipcRenderer.invoke('save-reminder', r),
  deleteReminder: (id) => ipcRenderer.invoke('delete-reminder', id),

  // Alerts
  getAlerts: () => ipcRenderer.invoke('get-alerts'),
  saveAlert: (alert) => ipcRenderer.invoke('save-alert', alert),
  deleteAlert: (id) => ipcRenderer.invoke('delete-alert', id),

  // Portfolio
  getPortfolio:    ()    => ipcRenderer.invoke('get-portfolio'),
  savePosition:    (pos) => ipcRenderer.invoke('save-position', pos),
  getBuyGoals:          ()       => ipcRenderer.invoke('get-buy-goals'),
  getOpportunityHistory: ()      => ipcRenderer.invoke('get-opportunity-history'),
  getEvents:              ()      => ipcRenderer.invoke('get-events'),
  saveEvent:              (ev)    => ipcRenderer.invoke('save-event', ev),
  deleteEvent:            (id)    => ipcRenderer.invoke('delete-event', id),
  getEventSuggestions:    ()      => ipcRenderer.invoke('get-event-suggestions'),
  dismissEventSuggestion: (url)   => ipcRenderer.invoke('dismiss-event-suggestion', url),
  getEventImpact:         (id)    => ipcRenderer.invoke('get-event-impact', id),
  getQuestItems:          (name)  => ipcRenderer.invoke('get-quest-items', name),
  getNewItemsSummary:     ()      => ipcRenderer.invoke('get-new-items-summary'),
  getContentDrops:        (pages) => ipcRenderer.invoke('get-content-drops', pages),
  getSimilarItems:        (id)    => ipcRenderer.invoke('get-similar-items', id),
  getChartAnalysis:       (id)    => ipcRenderer.invoke('get-chart-analysis', id),
  askItem:                (id, q) => ipcRenderer.invoke('ask-item', id, q),
  listAutoBackups:        ()      => ipcRenderer.invoke('list-auto-backups'),
  restoreAutoBackup:      (f)     => ipcRenderer.invoke('restore-auto-backup', f),
  getFoodHeal:            (n)     => ipcRenderer.invoke('get-food-heal', n),
  getDxpNews:             ()      => ipcRenderer.invoke('get-dxp-news'),
  getNewsCalendar:        (opts)  => ipcRenderer.invoke('get-news-calendar', opts),
  getNewsFeed:            ()      => ipcRenderer.invoke('get-news-feed'),
  getNewsBadgeCount:      ()      => ipcRenderer.invoke('get-news-badge-count'),
  markNewsRead:           (urls)  => ipcRenderer.invoke('mark-news-read', urls),
  getNewsBadgePrefs:      ()      => ipcRenderer.invoke('get-news-badge-prefs'),
  setNewsBadgePrefs:      (p)     => ipcRenderer.invoke('set-news-badge-prefs', p),
  resolveDxpNews:         (url, action, dates) => ipcRenderer.invoke('resolve-dxp-news', url, action, dates),
  saveBuyGoal:          (goal)   => ipcRenderer.invoke('save-buy-goal', goal),
  deleteBuyGoal:        (id)     => ipcRenderer.invoke('delete-buy-goal', id),
  updateBuyGoalTotals:  (totals) => ipcRenderer.invoke('update-buy-goal-totals', totals),
  deletePosition:  (id)  => ipcRenderer.invoke('delete-position', id),
  sellPosition:    (opts)=> ipcRenderer.invoke('sell-position', opts),
  convertPosition: (opts)=> ipcRenderer.invoke('convert-position', opts),
  reopenPosition:  (id)  => ipcRenderer.invoke('reopen-position', id),

  // Full timeseries (ATH/ATL + date lookup)
  getItemTimeseries: (id) => ipcRenderer.invoke('get-item-timeseries', id),

  // Local price snapshots (no-lag recent history)
  getPriceSnapshots: (id) => ipcRenderer.invoke('get-price-snapshots', id),

  // Item notes
  getNotes:  ()           => ipcRenderer.invoke('get-notes'),
  saveNote:  (id, text)   => ipcRenderer.invoke('save-note', { id, text }),

  // Search shorthands
  getShorthands:  ()   => ipcRenderer.invoke('get-shorthands'),
  saveShorthands: (sh) => ipcRenderer.invoke('save-shorthands', sh),
  getMonsterShorthands:  ()   => ipcRenderer.invoke('get-monster-shorthands'),
  saveMonsterShorthands: (sh) => ipcRenderer.invoke('save-monster-shorthands', sh),

  // Category overrides editor
  getOverrides:  ()   => ipcRenderer.invoke('get-overrides'),
  saveOverrides: (ov) => ipcRenderer.invoke('save-overrides', ov),

  // Data portability
  exportData: () => ipcRenderer.invoke('export-data'),
  exportCsv: () => ipcRenderer.invoke('export-csv'),
  cloudStatus: () => ipcRenderer.invoke('cloud-status'),
  cloudConnect: () => ipcRenderer.invoke('cloud-connect'),
  cloudDisconnect: () => ipcRenderer.invoke('cloud-disconnect'),
  cloudSetEnabled: (on) => ipcRenderer.invoke('cloud-set-enabled', on),
  cloudSyncNow: (opts) => ipcRenderer.invoke('cloud-sync-now', opts),
  getBackgroundErrors: () => ipcRenderer.invoke('get-background-errors'),
  clearBackgroundErrors: () => ipcRenderer.invoke('clear-background-errors'),
  getNetWorthHistory: () => ipcRenderer.invoke('get-net-worth-history'),
  recordNetWorth: () => ipcRenderer.invoke('record-net-worth'),
  importData: () => ipcRenderer.invoke('import-data'),

  // Utility
  openExternal: (url) => ipcRenderer.invoke('open-external', url),
  showNotification: (opts) => ipcRenderer.invoke('show-notification', opts),
  testNotification: (opts) => ipcRenderer.invoke('test-notification', opts),

  // Events from main process
  onFetchStart: (cb) => ipcRenderer.on('fetch-start', (_, data) => cb(data)),
  onFetchComplete: (cb) => ipcRenderer.on('fetch-complete', (_, data) => cb(data)),
  onFetchError: (cb) => ipcRenderer.on('fetch-error', (_, data) => cb(data)),
  onUpdateAvailable: (cb) => ipcRenderer.on('update-available', (_, data) => cb(data)),
  removeAllListeners: (ch) => ipcRenderer.removeAllListeners(ch)
});
