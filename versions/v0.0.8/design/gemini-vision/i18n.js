/* TraceMason 0.0.1 — Complete Bilingual Dictionary (zh / en / system) */
(function (global) {
  const DICT = {
    // Stage & Review Bar
    clientMini: { zh: 'Client Mini', en: 'Client Mini' },
    server: { zh: 'Server', en: 'Server' },
    reviewBar: { zh: '评审栏', en: 'Review Bar' },
    dark: { zh: '深色', en: 'Dark' },
    light: { zh: '浅色', en: 'Light' },
    reset: { zh: '重置', en: 'Reset' },
    close: { zh: '关闭', en: 'Close' },
    cancel: { zh: '取消', en: 'Cancel' },
    save: { zh: '保存', en: 'Save' },
    retry: { zh: '重试', en: 'Retry' },
    copy: { zh: '复制', en: 'Copy' },
    copied: { zh: '已复制 ✓', en: 'Copied ✓' },

    // Client Nav
    navWorkspace: { zh: '主导航', en: 'Workspace' },
    navTools: { zh: '开发工具', en: 'Developer Tools' },
    navSessions: { zh: '会话', en: 'Sessions' },
    navSkills: { zh: '技能', en: 'Skills' },
    navSettings: { zh: '设置', en: 'Settings' },
    setGeneral: { zh: '通用', en: 'General' },
    setDevice: { zh: '设备与服务器', en: 'Devices & Server' },
    setDiag: { zh: '本机诊断', en: 'Local Diagnostics' },

    // Server Nav
    navServerAdmin: { zh: '服务端管理', en: 'Server Administration' },
    navProviders: { zh: 'Provider 接入', en: 'Providers' },
    navGateway: { zh: '模型网关', en: 'Model Gateway' },
    navClients: { zh: '客户端管理', en: 'Client Devices' },
    setSrvInfo: { zh: '服务信息', en: 'Service Info' },
    setSrvBackup: { zh: '备份服务配对', en: 'Backup Pairing' },

    // Tool States & Actions
    stUninstalled: { zh: '未安装', en: 'Not Installed' },
    stEmpty: { zh: '未配置', en: 'Unconfigured' },
    stMatched: { zh: '已配置', en: 'Configured' },
    stExternal: { zh: '外部已改写', en: 'Modified Externally' },
    importRoutes: { zh: '导入线路', en: 'Import Routes' },
    addRoute: { zh: '手工新增', en: 'Add Route' },
    restorePrev: { zh: '恢复原配置', en: 'Restore Previous' },
    editRoute: { zh: '编辑', en: 'Edit' },
    previewFiles: { zh: '预览', en: 'Preview' },
    switchRoute: { zh: '预览并切换', en: 'Preview & Switch' },
    activeBadge: { zh: '当前生效', en: 'Active' },
    managedBadge: { zh: '托管线路', en: 'Managed' },
    directBadge: { zh: '本地直连', en: 'Direct' },
    missingCredBadge: { zh: '缺凭据', en: 'Missing Credential' },
    verifyCli: { zh: '验证 CLI', en: 'Verify CLI' },
    privacyTest: { zh: '测试网关隐私', en: 'Test Gateway Privacy' },
    viewAuditLink: { zh: '在服务端追查此请求', en: 'Inspect in Server Audit' },
    backToTool: { zh: '返回原工具', en: 'Return to Tool' },

    // Status labels
    enabled: { zh: '已启用', en: 'Enabled' },
    disabled: { zh: '已停用', en: 'Disabled' },
    online: { zh: '在线', en: 'Online' },
    offline: { zh: '离线', en: 'Offline' },
    pending: { zh: '待激活', en: 'Pending' },
    active: { zh: '已激活', en: 'Active' },
    revoked: { zh: '已撤销', en: 'Revoked' },
    allowed: { zh: '放行', en: 'Allowed' },
    redacted: { zh: '脱敏放行', en: 'Redacted' },
    blocked: { zh: '已拦截', en: 'Blocked' },
    direct: { zh: '直连上游', en: 'Direct' },
    localOnly: { zh: '仅本机', en: 'Local Only' },
    remoteOnly: { zh: '仅远端', en: 'Remote Only' },
    syncedBoth: { zh: '本机 + 远端', en: 'Local + Remote' },
    pendingUpload: { zh: '待上传新版', en: 'Pending Backup' },
  };

  global.TMI18n = {
    resolveLang(setting) {
      if (setting === 'en' || setting === 'zh') return setting;
      return (navigator.language || '').toLowerCase().startsWith('en') ? 'en' : 'zh';
    },
    tr(langSetting, key, fallbackZh, fallbackEn) {
      const lang = this.resolveLang(langSetting);
      if (DICT[key]) return DICT[key][lang];
      return lang === 'en' ? (fallbackEn ?? fallbackZh) : fallbackZh;
    },
    sep(langSetting) {
      return this.resolveLang(langSetting) === 'en' ? ': ' : '：';
    },
  };
})(window);
