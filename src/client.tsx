import * as React from 'react'

const KIND = 'topic-ledger'
const TAB_ID = 'dsh-topic-ledger'

const CSS = `
.tl-panel,.tl-launch,.tl-guide-icon{--tl-line:var(--dsw-alias-border-l1);--tl-line-strong:var(--dsw-alias-border-l2);--tl-base:var(--dsw-alias-bg-base);--tl-raised:var(--dsw-alias-bg-layer-1);--tl-soft:var(--dsw-alias-bg-layer-2);--tl-ink:var(--dsw-alias-label-primary);--tl-muted:var(--dsw-alias-label-secondary);--tl-accent:var(--dsw-alias-brand-primary);--tl-danger:var(--dsw-alias-state-error-primary);--tl-warn:var(--dsw-alias-state-warn-primary);--tl-ok:var(--dsw-alias-state-success-primary);--tl-mono:ui-monospace,"SFMono-Regular",Consolas,monospace;font-family:var(--dsw-font-family,ui-sans-serif,system-ui,sans-serif)}
.tl-panel{height:100%;min-height:0;overflow:hidden;display:flex;flex-direction:column;color:var(--tl-ink);font-size:13px;line-height:1.5;background:radial-gradient(110% 55% at 100% 0%,color-mix(in srgb,var(--tl-accent) 13%,transparent) 0%,transparent 64%),var(--tl-base);text-align:left}
.tl-panel *{box-sizing:border-box}
.tl-hero{padding:22px 18px 14px;flex:0 0 auto}
.tl-eyebrow{display:flex;align-items:center;gap:7px;font:700 10px/1.2 var(--tl-mono);letter-spacing:.15em;text-transform:uppercase;color:var(--tl-accent)}
.tl-eyebrow:before{content:"";width:20px;height:1px;background:linear-gradient(90deg,var(--tl-accent),transparent)}
.tl-heading{margin:9px 0 3px;font-size:25px;line-height:1.2;letter-spacing:-.035em;font-weight:660}
.tl-sub{color:var(--tl-muted);font-size:12px}
.tl-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:16px}
.tl-stat{position:relative;overflow:hidden;padding:10px 11px 9px;border-radius:14px;border:1px solid var(--tl-line);background:color-mix(in srgb,var(--tl-raised) 82%,transparent);transition:border-color .2s,transform .2s}
.tl-stat:hover{border-color:var(--tl-line-strong)}
.tl-stat:after{content:"";position:absolute;right:-12px;top:-14px;width:36px;height:36px;border-radius:50%;background:color-mix(in srgb,var(--tl-accent) 12%,transparent);filter:blur(5px)}
.tl-stat b{display:block;font:650 21px/1.1 var(--tl-mono);letter-spacing:-.04em}
.tl-stat span{display:block;margin-top:4px;color:var(--tl-muted);font-size:10px;letter-spacing:.03em;white-space:nowrap}
.tl-stat.tl-stat-off b{color:var(--tl-muted)}
.tl-toolbar{padding:0 18px 12px;flex:0 0 auto;display:flex;flex-direction:column;gap:10px}
.tl-cta-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.tl-btn{font:inherit;color:var(--tl-ink);background:transparent;border:1px solid var(--tl-line-strong);border-radius:10px;padding:6px 11px;line-height:1.35;cursor:pointer;transition:background .15s,border-color .15s,color .15s,transform .12s}
.tl-btn:hover:not(:disabled){background:color-mix(in srgb,var(--tl-soft) 72%,transparent);border-color:var(--tl-line-strong)}
.tl-btn:active:not(:disabled){transform:translateY(1px)}
.tl-btn:focus-visible,.tl-search:focus-visible,.tl-input:focus-visible,.tl-select:focus-visible,.tl-switch:focus-visible,.tl-gmain:focus-visible,.tl-launch:focus-visible{outline:2px solid var(--tl-accent);outline-offset:2px}
.tl-btn:disabled{opacity:.45;cursor:not-allowed}
.tl-btn-primary{color:var(--tl-base);background:linear-gradient(135deg,var(--tl-accent),color-mix(in srgb,var(--tl-accent) 72%,var(--tl-ink)));border-color:transparent;font-weight:650;box-shadow:0 6px 18px color-mix(in srgb,var(--tl-accent) 20%,transparent)}
.tl-btn-primary:hover:not(:disabled){background:linear-gradient(135deg,color-mix(in srgb,var(--tl-accent) 86%,var(--tl-ink)),var(--tl-accent));border-color:transparent}
.tl-btn-bulk{display:inline-flex;align-items:center;gap:6px;color:var(--tl-accent);border-color:color-mix(in srgb,var(--tl-accent) 32%,var(--tl-line));background:color-mix(in srgb,var(--tl-accent) 7%,var(--tl-base));font-weight:600}
.tl-btn-bulk:hover:not(:disabled){border-color:color-mix(in srgb,var(--tl-accent) 56%,var(--tl-line));background:color-mix(in srgb,var(--tl-accent) 12%,var(--tl-base))}
.tl-btn-bulk-active{color:var(--tl-base);border-color:transparent;background:linear-gradient(135deg,var(--tl-accent),color-mix(in srgb,var(--tl-accent) 78%,var(--tl-ink)))}
.tl-btn-bulk-active:hover:not(:disabled){border-color:transparent;background:linear-gradient(135deg,color-mix(in srgb,var(--tl-accent) 86%,var(--tl-ink)),var(--tl-accent))}
.tl-btn-bulk svg{width:14px;height:14px}
.tl-btn-ghost{border-color:transparent;color:var(--tl-muted)}
.tl-btn-ghost:hover:not(:disabled){color:var(--tl-ink);background:var(--tl-soft)}
.tl-btn-small{padding:4px 8px;border-radius:8px;font-size:11px}
.tl-search{width:100%;height:36px;border:1px solid var(--tl-line);border-radius:11px;background:color-mix(in srgb,var(--tl-raised) 80%,transparent);color:var(--tl-ink);padding:0 11px 0 32px;font:inherit;transition:border-color .15s,box-shadow .15s}
.tl-search:focus{outline:none;border-color:color-mix(in srgb,var(--tl-accent) 70%,var(--tl-line));box-shadow:0 0 0 3px color-mix(in srgb,var(--tl-accent) 13%,transparent)}
.tl-search::placeholder{color:var(--tl-muted)}
.tl-search-wrap{position:relative}
.tl-search-icon{position:absolute;left:10px;top:10px;width:16px;height:16px;color:var(--tl-muted);pointer-events:none}
.tl-filter-row{display:flex;align-items:center;justify-content:space-between;gap:8px}
.tl-segment{display:inline-flex;gap:2px;padding:3px;border:1px solid var(--tl-line);border-radius:999px;background:color-mix(in srgb,var(--tl-base) 78%,transparent)}
.tl-segment button{border:0;background:transparent;color:var(--tl-muted);font:inherit;font-size:11px;border-radius:999px;padding:4px 10px;cursor:pointer;transition:background .18s,color .18s,box-shadow .18s}
.tl-segment button[aria-pressed="true"]{background:var(--tl-raised);color:var(--tl-ink);box-shadow:0 1px 5px color-mix(in srgb,#000 12%,transparent);font-weight:600}
.tl-segment button:focus-visible{outline:2px solid var(--tl-accent);outline-offset:2px}
.tl-sort-note{font:11px var(--tl-mono);color:var(--tl-muted);white-space:nowrap}
.tl-notice{border-radius:11px;padding:8px 10px;font-size:11px;line-height:1.6}
.tl-notice-skip{color:var(--tl-ink);background:linear-gradient(110deg,color-mix(in srgb,var(--tl-accent) 11%,var(--tl-base)),color-mix(in srgb,var(--tl-raised) 76%,transparent));border:1px solid color-mix(in srgb,var(--tl-accent) 24%,var(--tl-line))}
.tl-notice-skip strong{font-family:var(--tl-mono);color:var(--tl-accent)}
.tl-notice-plain{color:var(--tl-muted);background:color-mix(in srgb,var(--tl-raised) 56%,transparent);border:1px solid var(--tl-line)}
.tl-error{font-size:11px;color:var(--tl-danger);background:color-mix(in srgb,var(--tl-danger) 8%,var(--tl-base));border:1px solid color-mix(in srgb,var(--tl-danger) 25%,var(--tl-line));border-radius:11px;padding:8px 10px;white-space:pre-wrap}
.tl-success{font-size:11px;color:var(--tl-ok);background:color-mix(in srgb,var(--tl-ok) 8%,var(--tl-base));border:1px solid color-mix(in srgb,var(--tl-ok) 24%,var(--tl-line));border-radius:11px;padding:8px 10px}
.tl-warning{font-size:11px;color:var(--tl-warn);background:color-mix(in srgb,var(--tl-warn) 8%,var(--tl-base));border:1px solid color-mix(in srgb,var(--tl-warn) 24%,var(--tl-line));border-radius:11px;padding:8px 10px}
.tl-progress-row{display:flex;align-items:center;gap:9px;color:var(--tl-muted);font-size:11px}
.tl-progress{height:4px;border-radius:99px;background:var(--tl-soft);overflow:hidden;flex:1}
.tl-progress i{display:block;height:100%;border-radius:inherit;background:linear-gradient(90deg,var(--tl-accent),color-mix(in srgb,var(--tl-accent) 55%,var(--tl-ink)));transition:width .25s}
.tl-scroll{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:0 12px 20px;scrollbar-gutter:stable}
.tl-group{position:relative;border:1px solid var(--tl-line);border-radius:16px;margin:0 0 9px;background:color-mix(in srgb,var(--tl-raised) 66%,transparent);transition:border-color .2s,background .2s,box-shadow .2s}
.tl-group:hover{border-color:var(--tl-line-strong);background:color-mix(in srgb,var(--tl-raised) 86%,transparent)}
.tl-group-open{border-color:color-mix(in srgb,var(--tl-accent) 32%,var(--tl-line));box-shadow:0 8px 26px color-mix(in srgb,#000 7%,transparent)}
.tl-group-hidden{border-style:dashed;background:color-mix(in srgb,var(--tl-base) 52%,transparent)}
.tl-group-hidden .tl-gnum{filter:saturate(.25);opacity:.76}
.tl-gcard{display:flex;align-items:flex-start;gap:9px;padding:10px 10px 10px 11px}
.tl-gmain{display:flex;flex:1 1 auto;min-width:0;align-items:flex-start;gap:10px;padding:0;border:0;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer;border-radius:10px}
.tl-gnum{flex:0 0 auto;display:grid;place-items:center;width:37px;height:37px;border-radius:12px;background:color-mix(in srgb,var(--tl-accent) 13%,var(--tl-base));border:1px solid color-mix(in srgb,var(--tl-accent) 23%,var(--tl-line));color:var(--tl-accent);font:700 12px/1 var(--tl-mono);letter-spacing:-.02em}
.tl-gtext{flex:1 1 auto;min-width:0;padding-top:1px}
.tl-gtitle{display:block;font-size:13px;font-weight:640;line-height:1.38;overflow-wrap:anywhere}
.tl-gmeta{display:flex;align-items:center;gap:6px;margin-top:3px;color:var(--tl-muted);font-size:10.5px}
.tl-gdot{width:5px;height:5px;border-radius:50%;background:var(--tl-ok);flex:0 0 auto}
.tl-group-hidden .tl-gdot{background:var(--tl-muted)}
.tl-gpreview{display:block;margin-top:5px;color:var(--tl-muted);font-size:11.5px;line-height:1.45;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tl-chevron{flex:0 0 auto;width:24px;height:32px;display:grid;place-items:center;color:var(--tl-muted);transition:transform .24s,color .2s}
.tl-group-open .tl-chevron{transform:rotate(180deg);color:var(--tl-accent)}
.tl-chevron svg{width:14px;height:14px}
.tl-eye{flex:0 0 auto;width:30px;height:30px;margin-top:3px;display:grid;place-items:center;border-radius:50%;border:1px solid transparent;background:transparent;color:var(--tl-muted);cursor:pointer;transition:background .15s,color .15s,border-color .15s}
.tl-eye:hover:not(:disabled){color:var(--tl-ink);background:var(--tl-soft);border-color:var(--tl-line)}
.tl-eye[aria-checked="true"]{color:var(--tl-accent);background:color-mix(in srgb,var(--tl-accent) 9%,transparent);border-color:color-mix(in srgb,var(--tl-accent) 22%,transparent)}
.tl-eye:disabled{opacity:.4;cursor:not-allowed}
.tl-eye svg{width:16px;height:16px}
.tl-gbody{display:grid;grid-template-rows:0fr;opacity:0;transition:grid-template-rows .25s cubic-bezier(.2,.7,.2,1),opacity .18s ease}
.tl-group-open .tl-gbody{grid-template-rows:1fr;opacity:1}
.tl-gbody-inner{min-height:0;overflow:hidden}
.tl-gcontent{padding:3px 12px 13px 58px}
.tl-readhead{display:flex;align-items:center;gap:7px;margin:7px 0 8px;color:var(--tl-muted);font:600 10px var(--tl-mono);letter-spacing:.07em;text-transform:uppercase}
.tl-readhead:after{content:"";flex:1;height:1px;background:var(--tl-line)}
.tl-gists{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:5px;counter-reset:tl-gist}
.tl-gists li{position:relative;color:var(--tl-ink);font-size:12.2px;line-height:1.68;padding:7px 9px 7px 27px;border-radius:9px;background:color-mix(in srgb,var(--tl-base) 56%,transparent);border:1px solid transparent;overflow-wrap:anywhere}
.tl-gists li:before{counter-increment:tl-gist;content:counter(tl-gist,decimal-leading-zero);position:absolute;left:8px;top:9px;font:600 9px/1.5 var(--tl-mono);color:var(--tl-accent);opacity:.85}
.tl-gists li:hover{border-color:var(--tl-line)}
.tl-empty-content{color:var(--tl-muted);font-size:11px;padding:5px 0}
.tl-gcontrols{display:flex;align-items:center;flex-wrap:wrap;gap:7px;margin-top:10px}
.tl-switch{display:inline-flex;align-items:center;gap:6px;padding:0;border:0;background:transparent;color:var(--tl-muted);font:inherit;font-size:11px;cursor:pointer}
.tl-switch:disabled{opacity:.45;cursor:not-allowed}
.tl-switch-track{width:28px;height:16px;border-radius:99px;background:var(--tl-line-strong);position:relative;display:inline-block;transition:background .18s}
.tl-switch[aria-checked="true"] .tl-switch-track{background:var(--tl-accent)}
.tl-switch-knob{position:absolute;top:2px;left:2px;width:12px;height:12px;border-radius:50%;background:var(--tl-base);transition:left .18s}
.tl-switch[aria-checked="true"] .tl-switch-knob{left:14px}
.tl-hint{font-size:10.5px;color:var(--tl-muted);line-height:1.6;margin-top:8px}
.tl-edit-row{display:flex;align-items:center;gap:6px;width:100%;margin-top:8px}
.tl-input,.tl-select{font:inherit;font-size:11.5px;color:var(--tl-ink);background:var(--tl-base);border:1px solid var(--tl-line-strong);border-radius:8px;padding:5px 8px;min-width:0}
.tl-input{flex:1}
.tl-select{max-width:100%;flex:1}
.tl-details{width:100%;margin-top:7px;border-top:1px solid var(--tl-line);padding-top:7px}
.tl-details summary{cursor:pointer;color:var(--tl-muted);font-size:11px;padding:2px 0;list-style-position:inside}
.tl-details summary:hover{color:var(--tl-ink)}
.tl-moverow{display:flex;align-items:center;gap:6px;margin-top:5px;font-size:10.5px;color:var(--tl-muted)}
.tl-moverow label{white-space:nowrap}
.tl-section-label{display:flex;align-items:center;gap:7px;padding:9px 6px 7px;color:var(--tl-muted);font:600 10px var(--tl-mono);letter-spacing:.08em;text-transform:uppercase}
.tl-section-label:after{content:"";flex:1;height:1px;background:var(--tl-line)}
.tl-pending{border:1px dashed var(--tl-line);border-radius:14px;padding:11px 12px;color:var(--tl-muted);font-size:11px;line-height:1.65;background:color-mix(in srgb,var(--tl-base) 48%,transparent)}
.tl-pending b{color:var(--tl-ink)}
.tl-pending-preview{margin-top:4px;color:var(--tl-muted)}
.tl-empty{text-align:center;padding:36px 20px;color:var(--tl-muted)}
.tl-empty-mark{width:52px;height:52px;margin:0 auto 12px;border-radius:17px;border:1px solid var(--tl-line);display:grid;place-items:center;background:linear-gradient(140deg,color-mix(in srgb,var(--tl-accent) 12%,var(--tl-base)),transparent);color:var(--tl-accent);font:700 12px var(--tl-mono);letter-spacing:-.03em}
.tl-empty-title{font-weight:600;color:var(--tl-ink);font-size:13px;margin-bottom:3px}
.tl-footer{flex:0 0 auto;display:flex;align-items:center;gap:6px;padding:9px 18px;border-top:1px solid var(--tl-line);color:var(--tl-muted);font-size:10.5px;background:color-mix(in srgb,var(--tl-base) 86%,transparent);backdrop-filter:blur(10px)}
.tl-footer svg{width:13px;height:13px;opacity:.7;flex:0 0 auto}
.tl-launch{display:inline-flex;align-items:center;gap:6px;height:28px;padding:0 11px 0 9px;border-radius:999px;border:1px solid var(--tl-line);background:linear-gradient(120deg,color-mix(in srgb,var(--tl-raised) 88%,transparent),color-mix(in srgb,var(--tl-accent) 7%,var(--tl-base)));color:var(--tl-ink);font-size:12px;font-weight:560;line-height:1;cursor:pointer;transition:border-color .18s,box-shadow .18s,color .18s,transform .12s;white-space:nowrap}
.tl-launch:hover{border-color:color-mix(in srgb,var(--tl-accent) 46%,var(--tl-line));color:var(--tl-accent);box-shadow:0 2px 9px color-mix(in srgb,var(--tl-accent) 14%,transparent)}
.tl-launch:active{transform:translateY(1px)}
.tl-launch-mark{display:flex;align-items:center;gap:2px;height:14px}
.tl-launch-mark i{display:block;width:3px;border-radius:2px;background:currentColor;opacity:.9}
.tl-launch-mark i:nth-child(1){height:7px;opacity:.45}
.tl-launch-mark i:nth-child(2){height:13px}
.tl-launch-mark i:nth-child(3){height:10px;opacity:.68}
.tl-guide-icon{display:inline-grid;place-items:center;color:currentColor}
.tl-guide-icon svg{width:18px;height:18px}
.tl-spinner{display:inline-block;width:14px;height:14px;border-radius:50%;border:2px solid color-mix(in srgb,var(--tl-accent) 28%,transparent);border-top-color:var(--tl-accent);animation:tl-spin .8s linear infinite}
.tl-loading{display:flex;align-items:center;gap:9px;color:var(--tl-muted);padding:28px 20px;font-size:12px}
@keyframes tl-spin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.tl-panel *,.tl-launch{transition:none!important;animation:none!important}.tl-gbody{display:block}.tl-group:not(.tl-group-open) .tl-gbody{display:none}}
@media (max-width:360px){.tl-hero{padding:18px 14px 12px}.tl-toolbar{padding-left:14px;padding-right:14px}.tl-scroll{padding-left:8px;padding-right:8px}.tl-footer{padding-left:14px;padding-right:14px}.tl-gcontent{padding-left:12px}.tl-heading{font-size:22px}}
`

function makeText(zh: boolean) {
  return zh ? {
    eyebrow: 'TOPIC LEDGER', title: '对话分组', subtitle: '隐藏只改变模型读到的上下文，不改写会话。',
    visible: '可见', hidden: '已隐藏', pending: '待整理',
    organize: '整理新增', organizing: '正在整理', cancel: '取消',
    bulkHide: '一键隐藏', cancelBulkHide: '取消一键隐藏',
    bulkHideDone: (n: number) => `已一键隐藏 ${n} 组。再次点击“取消一键隐藏”，只恢复这一批。`,
    bulkShowDone: (n: number) => `已取消一键隐藏，恢复 ${n} 组；此前手动隐藏的组仍保持隐藏。`,
    progress: (done: number, total: number) => `${done} / ${total} 回合`,
    pendingTitle: '尚未整理的回合', pendingHint: '它们仍会留在模型上下文里，直到你整理并隐藏对应分组。',
    skip: (n: number) => `下一次模型请求将跳过 ${n} 条历史消息，原始记录和占用不变。`,
    allVisible: '没有隐藏组，模型当前读取完整的会话历史。',
    search: '搜索标题或要点…', filterLabel: '筛选分组',
    filterAll: '全部', filterVisible: '可见', filterHidden: '已隐藏',
    sortNote: (shown: number, total: number) => shown === total ? `${total} 组` : `${shown} / ${total} 组`,
    emptyTitle: '还没有分组', empty: '整理当前对话中已完成的回合，之后就可以按组隐藏。',
    noMatches: '没有匹配的分组', noMatchesHint: '换一个关键词，或切换筛选条件。',
    gistHeading: '本组要点', turnUnit: (n: number) => `${n} 个回合`,
    showLabel: '已对模型隐藏', visibleLabel: '模型可见',
    hide: '隐藏', show: '恢复',
    hideTitle: (label: string) => `对模型隐藏 ${label}`, showTitle: (label: string) => `恢复 ${label}`,
    hideDone: (label: string) => `已隐藏 ${label}，下一次请求生效。`,
    showDone: (label: string) => `已恢复 ${label}，下一次请求生效。`,
    noModel: '还没有可用模型。请先在对话中选择模型，或在插件配置中设置整理模型。',
    modelLabel: '整理模型',
    rename: '重命名', save: '保存', cancelEdit: '取消',
    move: '把回合移到另一组', moveTo: '选择目标分组…', turnBadge: (n: number) => `回合 ${n}`,
    hiddenHint: '隐藏不会删除记录，也不会释放占用。请求进行中时无法切换。',
    footer: '整理新增才会调用模型。旧正文不会再次送去分类。',
    launcher: '分组', launcherTitle: '打开右侧对话分组面板',
    loading: '正在读取分组…', error: '操作失败',
  } : {
    eyebrow: 'TOPIC LEDGER', title: 'Topic groups', subtitle: 'Hiding changes what the model reads, not the conversation.',
    visible: 'Visible', hidden: 'Hidden', pending: 'Pending',
    organize: 'Index new turns', organizing: 'Indexing', cancel: 'Cancel',
    bulkHide: 'Hide all', cancelBulkHide: 'Cancel hide all',
    bulkHideDone: (n: number) => `Hid ${n} group${n === 1 ? '' : 's'} with one click. Click Cancel hide all to restore only this batch.`,
    bulkShowDone: (n: number) => `Cancelled hide all and restored ${n} group${n === 1 ? '' : 's'}. Groups hidden manually before the batch remain hidden.`,
    progress: (done: number, total: number) => `${done} / ${total} turns`,
    pendingTitle: 'Turns not indexed yet', pendingHint: 'They remain in the model context until you index and hide their groups.',
    skip: (n: number) => `The next model request skips ${n} stored messages. Records and occupancy stay intact.`,
    allVisible: 'No hidden groups. The model currently reads the full conversation history.',
    search: 'Search titles or gists…', filterLabel: 'Filter groups',
    filterAll: 'All', filterVisible: 'Visible', filterHidden: 'Hidden',
    sortNote: (shown: number, total: number) => shown === total ? `${total} groups` : `${shown} / ${total} groups`,
    emptyTitle: 'No groups yet', empty: 'Index the completed turns in this conversation to hide them by group.',
    noMatches: 'No matching groups', noMatchesHint: 'Try another keyword or change the filter.',
    gistHeading: 'Gists in this group', turnUnit: (n: number) => `${n} turn${n === 1 ? '' : 's'}`,
    showLabel: 'Hidden from model', visibleLabel: 'Visible to model',
    hide: 'Hide', show: 'Show',
    hideTitle: (label: string) => `Hide ${label} from the model`, showTitle: (label: string) => `Show ${label} to the model`,
    hideDone: (label: string) => `Hidden ${label}. Applies to the next request.`,
    showDone: (label: string) => `Restored ${label}. Applies to the next request.`,
    noModel: 'No model is available. Pick one in the conversation or configure an indexing model.',
    modelLabel: 'Indexing model',
    rename: 'Rename', save: 'Save', cancelEdit: 'Cancel',
    move: 'Move a turn to another group', moveTo: 'Choose a destination group…', turnBadge: (n: number) => `Turn ${n}`,
    hiddenHint: 'Hiding never deletes records or frees occupancy. It cannot change an in-flight request.',
    footer: 'Only Index new turns calls a model. Old bodies are never sent for classification again.',
    launcher: 'Topics', launcherTitle: 'Open the Topic Ledger panel',
    loading: 'Reading topic groups…', error: 'Operation failed',
  }
}

async function callHost(action: string, payload: Record<string, unknown> = {}) {
  const response = await fetch('/topic-ledger/api', {
    method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, ...payload }),
  })
  let body: any
  try { body = await response.json() } catch { throw new Error(`The Topic Ledger Host returned HTTP ${response.status}.`) }
  if (!body?.ok) throw new Error(body?.error ?? `The Topic Ledger Host returned HTTP ${response.status}.`)
  return body.value
}

const zhLocale = () => typeof navigator === 'undefined' || !navigator.language || navigator.language.toLowerCase().startsWith('zh')
const numberLabel = (number: number) => `#${String(number).padStart(3, '0')}`

function useLedger(sessionId: string, t: ReturnType<typeof makeText>) {
  const [state, setState] = React.useState<any>(null)
  const [error, setError] = React.useState<string | null>(null)
  const [notice, setNotice] = React.useState<string | null>(null)
  const [working, setWorking] = React.useState<string | null>(null)
  const alive = React.useRef(true)
  const phase = React.useRef<string | null>(null)

  const refresh = React.useCallback(async () => {
    try {
      const next = await callHost('state', { sessionId })
      if (!alive.current) return
      setState(next)
      const nextPhase = next.job?.phase ?? null
      if (nextPhase !== phase.current) {
        if (nextPhase === 'completed') setNotice(next.job.total === 0 ? (zhLocale() ? '没有新的完整回合需要整理。' : 'No new complete turns to index.') : (zhLocale() ? `已整理 ${next.job.done} / ${next.job.total} 个回合。` : `Indexed ${next.job.done} / ${next.job.total} turns.`))
        if (nextPhase === 'error') setError(next.job.error ?? t.error)
        phase.current = nextPhase
      }
      if (!next.job?.running) setWorking(current => current === 'organize' ? null : current)
    } catch (failure) {
      if (alive.current) setError(failure instanceof Error ? failure.message : String(failure))
    }
  }, [sessionId, t.error])

  React.useEffect(() => {
    alive.current = true
    void refresh()
    const timer = window.setInterval(() => { void refresh() }, 1400)
    return () => { alive.current = false; window.clearInterval(timer) }
  }, [refresh])

  const run = async (key: string, operation: () => Promise<void>) => {
    if (working) return
    setWorking(key)
    setError(null)
    try { await operation() } catch (failure) {
      setError(failure instanceof Error ? failure.message : String(failure))
    } finally { if (alive.current) setWorking(null) }
  }

  return { state, setState, error, setError, notice, setNotice, working, setWorking, run, refresh }
}

function IconSearch() {
  return <svg className="tl-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4 4" strokeLinecap="round" /></svg>
}
function IconChevron() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
}
function IconEye({ off }: { off?: boolean }) {
  return off
    ? <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 3l18 18M10.6 10.7a2 2 0 0 0 2.7 2.7M9.9 5.1A10.8 10.8 0 0 1 12 5c5.5 0 9 5.2 9 7 0 .7-.5 1.8-1.4 2.8M6.2 6.5C4.1 8 2.8 10.3 3 12c.4 1.9 3.9 7 9 7 1.5 0 2.8-.4 4-1" /></svg>
    : <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 12c1.4-3.1 4.9-7 9-7s7.6 3.9 9 7c-1.4 3.1-4.9 7-9 7s-7.6-3.9-9-7Z" /><circle cx="12" cy="12" r="2.6" /></svg>
}
function IconShield() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3 4.8 6v5.4c0 4.4 2.9 7.7 7.2 9.4 4.3-1.7 7.2-5 7.2-9.4V6L12 3Z" /><path d="m9 12 2 2 4-4" /></svg>
}

function TopicPanel(props: { sessionId: string }) {
  const zh = zhLocale()
  const t = makeText(zh)
  const sessionId = props.sessionId
  const { state, setState, error, setError, notice, setNotice, working, setWorking, run, refresh } = useLedger(sessionId, t)
  const [expandedId, setExpandedId] = React.useState<string | null>(null)
  const [editing, setEditing] = React.useState<string | null>(null)
  const [editTitle, setEditTitle] = React.useState('')
  const [query, setQuery] = React.useState('')
  const [filter, setFilter] = React.useState<'all' | 'visible' | 'hidden'>('all')
  const didChooseFirst = React.useRef(false)

  React.useEffect(() => {
    if (didChooseFirst.current || !state?.groups?.length) return
    didChooseFirst.current = true
    setExpandedId(state.groups[0].id)
  }, [state])

  if (!state) {
    return <div className="tl-panel"><style>{CSS}</style>{error ? <div style={{ padding: 16 }}><div className="tl-error" role="alert">{error}</div></div> : <div className="tl-loading"><span className="tl-spinner" aria-hidden="true" />{t.loading}</div>}</div>
  }

  const groups: any[] = state.groups ?? []
  const visibleCount = groups.filter(group => !group.hidden).length
  const hiddenCount = groups.length - visibleCount
  const agentBusy = Boolean(state.running)
  const jobRunning = Boolean(state.job?.running)
  const blocked = working !== null || agentBusy || jobRunning
  const pending = Number(state.pendingCount ?? 0)
  const bulkActive = Boolean(state.bulkHideActive)
  const canBulkHide = bulkActive || visibleCount > 0
  const totalJob = Number(state.job?.total ?? 0)
  const doneJob = Number(state.job?.done ?? 0)
  const needle = query.trim().toLowerCase()
  const shown = groups.filter(group => {
    if (filter === 'visible' && group.hidden) return false
    if (filter === 'hidden' && !group.hidden) return false
    if (needle === '') return true
    if (group.title.toLowerCase().includes(needle)) return true
    return group.turns.some((turn: any) => turn.gist.toLowerCase().includes(needle))
  })

  const organize = () => run('organize', async () => {
    setNotice(null)
    await callHost('organize', { sessionId })
    await refresh()
  })
  const toggleHidden = (group: any) => run(`hide:${group.id}`, async () => {
    const next = await callHost('setHidden', { sessionId, groupId: group.id, hidden: !group.hidden, expectedRevision: state.revision })
    setState(next)
    const label = `${numberLabel(group.number)} · ${group.title}`
    setNotice(group.hidden ? t.showDone(label) : t.hideDone(label))
  })
  const toggleAllHidden = () => run('hide:all', async () => {
    const next = await callHost('toggleAllHidden', { sessionId, expectedRevision: state.revision })
    setState(next)
    const count = Number(next.bulkAffected ?? 0)
    setNotice(next.bulkAction === 'restored' ? t.bulkShowDone(count) : t.bulkHideDone(count))
  })
  const rename = (group: any) => run(`rename:${group.id}`, async () => {
    const next = await callHost('renameGroup', { sessionId, groupId: group.id, title: editTitle, expectedRevision: state.revision })
    setState(next); setEditing(null)
  })
  const moveTurn = (turn: any, groupId: string) => run(`move:${turn.id}`, async () => {
    if (!groupId) return
    const next = await callHost('moveTurn', { sessionId, turnId: turn.id, groupId, expectedRevision: state.revision })
    setState(next)
  })
  const toggleExpanded = (id: string) => setExpandedId(current => current === id ? null : id)
  const cancelJob = async () => {
    setWorking('cancel'); setError(null)
    try { await callHost('cancelOrganize', { sessionId }); await refresh() }
    catch (failure) { setError(failure instanceof Error ? failure.message : String(failure)) }
    finally { setWorking(null) }
  }

  return (
    <div className="tl-panel">
      <style>{CSS}</style>
      <header className="tl-hero">
        <div className="tl-eyebrow">{t.eyebrow}</div>
        <h2 className="tl-heading">{t.title}</h2>
        <div className="tl-sub">{t.subtitle}</div>
        <div className="tl-stats">
          <div className="tl-stat"><b>{visibleCount}</b><span>{t.visible}</span></div>
          <div className={`tl-stat${hiddenCount > 0 ? '' : ' tl-stat-off'}`}><b>{hiddenCount}</b><span>{t.hidden}</span></div>
          <div className={`tl-stat${pending > 0 ? '' : ' tl-stat-off'}`}><b>{pending}</b><span>{t.pending}</span></div>
        </div>
      </header>

      <div className="tl-toolbar">
        <div className="tl-cta-row">
          {jobRunning ? (
            <>
              <button type="button" className="tl-btn" onClick={cancelJob} disabled={working === 'cancel'}>{t.cancel}</button>
              <div className="tl-progress-row" role="status">
                <span>{t.progress(doneJob, totalJob)}</span>
                <span className="tl-progress" aria-hidden="true"><i style={{ width: `${Math.min(100, Math.round(doneJob / Math.max(1, totalJob) * 100))}%` }} /></span>
              </div>
            </>
          ) : (
            <button type="button" className="tl-btn tl-btn-primary" onClick={organize} disabled={working !== null || pending === 0 || agentBusy || Boolean(state.modelError)} title={state.modelError ?? undefined}>
              {working === 'organize' ? t.organizing : t.organize}
            </button>
          )}
          {!jobRunning ? (
            <button type="button" className={`tl-btn tl-btn-bulk${bulkActive ? ' tl-btn-bulk-active' : ''}`} onClick={toggleAllHidden}
              disabled={blocked || !canBulkHide} aria-pressed={bulkActive}
              title={bulkActive ? t.bulkShowDone(state.bulkHiddenCount ?? 0) : undefined}>
              <IconEye off={bulkActive} />
              {bulkActive ? t.cancelBulkHide : t.bulkHide}
            </button>
          ) : null}
          {!jobRunning && state.model ? <span className="tl-sub" style={{ fontSize: 10.5, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{state.model.provider} · {state.model.model}</span> : null}
        </div>
        {!state.model && (state.modelError || t.noModel) ? <div className="tl-warning">{state.modelError ?? t.noModel}</div> : null}
        {error ? <div className="tl-error" role="alert">{error}</div> : null}
        {notice ? <div className="tl-success" role="status">{notice}</div> : null}
        <div className={`tl-notice ${state.skippedMessageCount > 0 ? 'tl-notice-skip' : 'tl-notice-plain'}`}>
          {state.skippedMessageCount > 0 ? t.skip(state.skippedMessageCount) : t.allVisible}
        </div>
        <div className="tl-search-wrap">
          <IconSearch />
          <input className="tl-search" type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder={t.search} aria-label={t.search} />
        </div>
        <div className="tl-filter-row">
          <div className="tl-segment" role="group" aria-label={t.filterLabel}>
            {([['all', t.filterAll, groups.length], ['visible', t.filterVisible, visibleCount], ['hidden', t.filterHidden, hiddenCount]] as [typeof filter, string, number][]).map(([value, label, count]) => (
              <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)}>{label} {count}</button>
            ))}
          </div>
          <span className="tl-sort-note">{t.sortNote(shown.length, groups.length)}</span>
        </div>
      </div>

      <div className="tl-scroll">
        {groups.length === 0 ? (
          <div className="tl-empty">
            <div className="tl-empty-mark">00</div>
            <div className="tl-empty-title">{t.emptyTitle}</div>
            <div>{t.empty}</div>
          </div>
        ) : shown.length === 0 ? (
          <div className="tl-empty">
            <div className="tl-empty-mark">?</div>
            <div className="tl-empty-title">{t.noMatches}</div>
            <div>{t.noMatchesHint}</div>
          </div>
        ) : null}

        {shown.map((group: any) => {
          const open = expandedId === group.id
          const latest = group.turns[group.turns.length - 1]?.gist ?? ''
          const otherGroups = groups.filter(candidate => candidate.id !== group.id)
          const label = `${numberLabel(group.number)} ${group.title}`
          return (
            <article key={group.id} className={`tl-group${open ? ' tl-group-open' : ''}${group.hidden ? ' tl-group-hidden' : ''}`}>
              <div className="tl-gcard">
                <button type="button" className="tl-gmain" onClick={() => toggleExpanded(group.id)} aria-expanded={open}>
                  <span className="tl-gnum">{String(group.number).padStart(3, '0')}</span>
                  <span className="tl-gtext">
                    <span className="tl-gtitle">{group.title}</span>
                    <span className="tl-gmeta"><i className="tl-gdot" aria-hidden="true" />{t.turnUnit(group.turns.length)} · {group.hidden ? t.showLabel : t.visibleLabel}</span>
                    {!open && latest ? <span className="tl-gpreview">{latest}</span> : null}
                  </span>
                  <span className="tl-chevron" aria-hidden="true"><IconChevron /></span>
                </button>
                <button type="button" className="tl-eye" role="switch" aria-checked={group.hidden} disabled={blocked}
                  title={group.hidden ? t.showTitle(label) : t.hideTitle(label)} aria-label={group.hidden ? t.showTitle(label) : t.hideTitle(label)}
                  onClick={() => toggleHidden(group)}>
                  <IconEye off={group.hidden} />
                </button>
              </div>
              <div className="tl-gbody" aria-hidden={!open}>
                <div className="tl-gbody-inner">
                  <div className="tl-gcontent" inert={open ? undefined : true}>
                    <div className="tl-readhead">{t.gistHeading}</div>
                    {group.turns.length > 0 ? (
                      <ol className="tl-gists">
                        {group.turns.map((turn: any) => <li key={turn.id}>{turn.gist}</li>)}
                      </ol>
                    ) : <div className="tl-empty-content">—</div>}
                    <div className="tl-gcontrols">
                      <button type="button" className="tl-switch" role="switch" aria-checked={group.hidden} disabled={blocked} onClick={() => toggleHidden(group)}>
                        <span className="tl-switch-track" aria-hidden="true"><span className="tl-switch-knob" /></span>
                        <span>{group.hidden ? t.show : t.hide}</span>
                      </button>
                      {editing === group.id ? null : <button type="button" className="tl-btn tl-btn-small tl-btn-ghost" disabled={blocked} onClick={() => { setEditing(group.id); setEditTitle(group.title) }}>{t.rename}</button>}
                    </div>
                    {editing === group.id ? (
                      <div className="tl-edit-row">
                        <input className="tl-input" autoFocus value={editTitle} maxLength={80} aria-label={t.rename} onChange={event => setEditTitle(event.target.value)}
                          onKeyDown={event => { if (event.key === 'Enter') rename(group); if (event.key === 'Escape') setEditing(null) }} />
                        <button type="button" className="tl-btn tl-btn-small" disabled={blocked || editTitle.trim() === ''} onClick={() => rename(group)}>{t.save}</button>
                        <button type="button" className="tl-btn tl-btn-small tl-btn-ghost" onClick={() => setEditing(null)}>{t.cancelEdit}</button>
                      </div>
                    ) : null}
                    {group.turns.length > 0 && otherGroups.length > 0 ? (
                      <details className="tl-details">
                        <summary>{t.move}</summary>
                        {group.turns.map((turn: any, index: number) => (
                          <div className="tl-moverow" key={turn.id}>
                            <label>{t.turnBadge(index + 1)}</label>
                            <select className="tl-select" defaultValue="" disabled={blocked} aria-label={`${t.move} ${t.turnBadge(index + 1)}`}
                              onChange={event => { const destination = event.target.value; event.target.value = ''; void moveTurn(turn, destination) }}>
                              <option value="">{t.moveTo}</option>
                              {otherGroups.map((candidate: any) => <option key={candidate.id} value={candidate.id}>{numberLabel(candidate.number)} · {candidate.title}</option>)}
                            </select>
                          </div>
                        ))}
                      </details>
                    ) : null}
                    <div className="tl-hint">{t.hiddenHint}</div>
                  </div>
                </div>
              </div>
            </article>
          )
        })}

        {pending > 0 ? (
          <>
            <div className="tl-section-label">{t.pendingTitle} · {pending}</div>
            <div className="tl-pending">
              <b>{pending}</b> {t.pendingHint}
              {Array.isArray(state.pendingHint) ? state.pendingHint.map((hint: string, index: number) => <div className="tl-pending-preview" key={index}>· {hint}{hint.length >= 90 ? '…' : ''}</div>) : null}
            </div>
          </>
        ) : null}
      </div>

      <footer className="tl-footer"><IconShield />{t.footer}</footer>
    </div>
  )
}

function makeLauncher(ctx: any) {
  return function TopicLauncher() {
    const zh = zhLocale()
    const t = makeText(zh)
    const open = () => {
      try { ctx.sidebarRight.openTab(KIND) } catch (error) { console.error('topic-ledger: cannot open panel', error) }
    }
    return (
      <button type="button" className="tl-launch" onClick={open} title={t.launcherTitle} aria-label={t.launcherTitle}>
        <style>{CSS}</style>
        <span className="tl-launch-mark" aria-hidden="true"><i /><i /><i /></span>
        <span>{t.launcher}</span>
      </button>
    )
  }
}

function GuideIcon() {
  return <span className="tl-guide-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><rect x="4" y="5" width="16" height="14" rx="4" /><path d="M8 10h8M8 14h5" /></svg></span>
}

export default {
  name: 'topic-ledger',
  inject: ['slots', 'sidebarRightTabs', 'sidebarRight'],
  apply(ctx: any) {
    const title = () => (zhLocale() ? '对话分组' : 'Topic groups')
    ctx.effect(() => ctx.sidebarRightTabs.register({
      id: TAB_ID,
      kind: KIND,
      keepMounted: true,
      title,
      guide: [{
        id: 'topic-ledger',
        order: 42,
        title,
        description: () => (zhLocale() ? '按主题隐藏会话内容，原始记录不变。' : 'Hide session topics from the model without deleting them.'),
        icon: GuideIcon,
      }],
    }))
    ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({ name: 'sidebar.right.pane.tab', key: TAB_ID, locale: undefined }, TopicPanel))
    const Launcher = makeLauncher(ctx)
    ctx.slots.inject('conversation.session.header.utilities', () => ctx.slots.register({
      name: 'conversation.session.header.utilities', id: 'topic-ledger-open', order: 20, label: () => (zhLocale() ? '分组' : 'Topics'),
    }, Launcher))
  },
}
