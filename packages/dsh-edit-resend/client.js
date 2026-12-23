window.__ModuleLoader__.load({
  id: 'dshen-edit-resend',
  factory(require) {
    const React = require('react');
    const h = React.createElement;

    const NS = 'editResend';
    const API_ROUTE = 'api/dsh-edit-resend';
    const API_VERSION = 1;

    const zh = {
      action: '编辑并重发',
      actionTitle: '编辑并重发（新建分支）',
      dialogTitle: '编辑并重发',
      dialogDescription: '修改后，会从这条消息之前分叉出一个新会话，并立即重发。原会话保留不变。',
      editLabel: '要重发的内容',
      placeholder: '修改消息内容…',
      imagesKept: '保留并重发图片：{n} 张',
      branchNote: '新分支只继承这条消息之前的对话；这条消息和后面的回复留在原会话，不会被带入新分支。',
      shortcut: 'Ctrl/⌘ + Enter 重发',
      shortcutKey: 'Ctrl/⌘',
      shortcutPlus: '+',
      shortcutEnter: 'Enter',
      shortcutTail: '重发',
      cancel: '取消',
      close: '关闭',
      resend: '分叉并重发',
      resending: '正在重发…',
      loading: '读取中…',
      errorTitle: '无法编辑这条消息',
      errorSubtitle: '没有创建分支，原会话保持不变。你可以关闭后重试。',
      partialTitle: '新分支已创建，但消息没有发出',
      partialNote: '原会话没有改变。原消息现在只存在于原会话中；你可以打开新分支，在那里继续输入或重新发送。',
      partialBranch: '新分支：{title}',
      openNewBranch: '打开新分支',
      openFailed: '无法自动打开新分支：',
      openFailedTitle: '消息已重发，但无法自动打开新分支',
      openFailedNote: '新分支已经收到修改后的消息，原会话也保持不变。你可以从侧栏打开它，或再试一次。',
      emptyError: '请输入要重发的内容，或保留至少一张图片。',
      connectionLost: '无法连接本地插件：',
      invalidResponse: '本地插件返回了无法识别的内容。',
      failed: '操作失败。',
      errBadRequest: '请求参数无效。',
      errSessionNotFound: '找不到这个会话；它可能已经关闭或尚未加载。',
      errMessageNotFound: '找不到这条用户消息。',
      errNotEditable: '只有用户发送的消息可以编辑重发。',
      errFile: '这条消息包含文件附件；当前版本只支持文本和图片消息。',
      errContent: '这条消息包含暂不支持编辑的内容。',
      errEmptyOriginal: '原消息没有可编辑的文本或图片。',
      errEmpty: '请输入要重发的内容，或保留至少一张图片。',
      errImage: '无法读取原消息中的图片，因此没有创建分支。',
      errUnavailable: '宿主暂不支持分支重发，请确认会话控制器已加载。',
      errFork: '新建分支失败',
      errSend: '新分支已创建，但重发失败',
      errRead: '读取会话记录失败',
      errCannotFork: '这条消息之前没有可供分叉的完整历史。',
    };

    const en = {
      action: 'Edit and resend',
      actionTitle: 'Edit and resend (new branch)',
      dialogTitle: 'Edit and resend',
      dialogDescription: 'After you edit, DSH forks a new conversation from just before this message and sends it immediately. The original conversation stays unchanged.',
      editLabel: 'Message to resend',
      placeholder: 'Edit your message…',
      imagesKept: 'Images kept: {n}',
      branchNote: 'The new branch inherits only the conversation before this message. This message and every later reply stay in the original conversation.',
      shortcut: 'Ctrl/⌘ + Enter to resend',
      shortcutKey: 'Ctrl/⌘',
      shortcutPlus: '+',
      shortcutEnter: 'Enter',
      shortcutTail: 'to resend',
      cancel: 'Cancel',
      close: 'Close',
      resend: 'Fork and resend',
      resending: 'Resending…',
      loading: 'Loading…',
      errorTitle: 'Cannot edit this message',
      errorSubtitle: 'No branch was created. The original conversation is unchanged; close this dialog and try again.',
      partialTitle: 'Branch created, but the message was not sent',
      partialNote: 'The original conversation is unchanged. The original message now exists only there; open the new branch to continue or send your edited text from there.',
      partialBranch: 'New branch: {title}',
      openNewBranch: 'Open new branch',
      openFailed: 'Could not open the new branch automatically: ',
      openFailedTitle: 'Message resent, but the new branch could not be opened',
      openFailedNote: 'The new branch already has your edited message, and the original conversation is unchanged. Open it from the sidebar or try again.',
      emptyError: 'Enter a message or keep at least one image.',
      connectionLost: 'Cannot reach the local plugin: ',
      invalidResponse: 'The local plugin returned an unexpected response.',
      failed: 'The operation failed.',
      errBadRequest: 'The request is invalid.',
      errSessionNotFound: 'This conversation is not available; it may be closed or not loaded.',
      errMessageNotFound: 'This user message could not be found.',
      errNotEditable: 'Only messages sent by the user can be edited and resent.',
      errFile: 'This message contains a file attachment. This version supports only text and image messages.',
      errContent: 'This message contains content that cannot be edited yet.',
      errEmptyOriginal: 'The original message has no editable text or image.',
      errEmpty: 'Enter a message or keep at least one image.',
      errImage: 'The original image could not be read, so no branch was created.',
      errUnavailable: 'Branch resend is unavailable because the session controller is not mounted.',
      errFork: 'Could not create a branch',
      errSend: 'The new branch was created, but resending failed',
      errRead: 'Could not read the conversation log',
      errCannotFork: 'There is no complete history before this message to fork from.',
    };

    const ERROR_KEYS = {
      'bad-request': 'errBadRequest',
      'method-not-allowed': 'errBadRequest',
      'session-not-found': 'errSessionNotFound',
      'message-not-found': 'errMessageNotFound',
      'not-user-message': 'errNotEditable',
      'unsupported-file': 'errFile',
      'unsupported-content': 'errContent',
      'empty-message': 'errEmptyOriginal',
      'empty-text': 'errEmpty',
      'image-unavailable': 'errImage',
      'controller-unavailable': 'errUnavailable',
      'fork-failed': 'errFork',
      'send-failed': 'errSend',
      'session-read-failed': 'errRead',
      'cannot-fork': 'errCannotFork',
    };

    function messageOf(error) {
      if (error === null || error === undefined) return 'unknown error';
      if (typeof error.message === 'string' && error.message !== '') return error.message;
      return String(error);
    }

    function localizedError(t, error) {
      const code = error !== null && typeof error === 'object' ? error.code : undefined;
      const key = typeof code === 'string' ? ERROR_KEYS[code] : undefined;
      return key !== undefined
        ? t(key)
        : (error !== null && typeof error === 'object' && typeof error.message === 'string' && error.message !== ''
          ? error.message
          : t('failed'));
    }

    function partialBranchOf(error) {
      if (error === null || typeof error !== 'object' || error.code !== 'send-failed') return undefined;
      const detail = error.detail;
      if (detail === null || typeof detail !== 'object' || typeof detail.childId !== 'string' || detail.childId === '') {
        return undefined;
      }
      return {
        childId: detail.childId,
        ...(typeof detail.title === 'string' && detail.title !== '' ? { title: detail.title } : {}),
      };
    }

    function currentTimeZone() {
      try {
        return Intl.DateTimeFormat().resolvedOptions().timeZone;
      } catch {
        return undefined;
      }
    }

    function fitTextarea(element) {
      if (element === null || element === undefined || typeof element !== 'object') return;
      const style = element.style;
      if (style === null || typeof style !== 'object') return;
      style.height = 'auto';
      const contentHeight = typeof element.scrollHeight === 'number' && Number.isFinite(element.scrollHeight)
        ? element.scrollHeight
        : 0;
      if (contentHeight > 0) style.height = `${contentHeight + 2}px`;
      style.overflowY = 'auto';
    }

    const STYLE_TEXT = `
.dshen-er-dialog,
.dshen-er-dialog * {
  box-sizing: border-box;
}
.dshen-er-action {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: calc(28px + var(--dsh-content-font-delta, 0px));
  height: calc(28px + var(--dsh-content-font-delta, 0px));
  padding: 6px;
  border: none;
  border-radius: var(--dsw-radius-sm, 8px);
  background: transparent;
  color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary));
  cursor: pointer;
  transition: background-color 140ms ease, color 140ms ease;
}
.dshen-er-action svg {
  flex: none;
  width: calc(15px + var(--dsh-content-font-delta, 0px));
  height: calc(15px + var(--dsh-content-font-delta, 0px));
}
@media (hover: hover) {
  .dshen-er-action:hover:not(:disabled) {
    background: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-2));
    color: var(--dsw-alias-label-secondary, var(--dsw-alias-label-primary));
  }
}
.dshen-er-action:focus-visible,
.dshen-er-close:focus-visible,
.dshen-er-btn:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary);
  outline-offset: 2px;
}
.dshen-er-action:disabled {
  cursor: default;
  opacity: 0.45;
}
.dshen-er-overlay {
  pointer-events: auto;
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: max(24px, var(--dsh-frame-overlay-top, 24px)) 24px;
}
.dshen-er-mask {
  position: absolute;
  inset: var(--dsh-frame-chrome-top, 0px) 0 0;
  background: var(--dsw-alias-bg-mask-1, color-mix(in srgb, var(--dsw-alias-label-primary) 24%, transparent));
  -webkit-backdrop-filter: var(--dsw-mask-blur, blur(8px));
  backdrop-filter: var(--dsw-mask-blur, blur(8px));
}
.dshen-er-dialog {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  width: min(600px, 100%);
  max-height: 100%;
  overflow: hidden;
  border: 1px solid color-mix(in srgb, var(--dsw-alias-label-primary) 15%, transparent);
  border-radius: 28px;
  color: var(--dsw-alias-label-primary);
  background:
    radial-gradient(105% 88% at 6% 0%, color-mix(in srgb, var(--dsw-alias-brand-primary) 14%, transparent), transparent 54%),
    radial-gradient(82% 78% at 100% 100%, color-mix(in srgb, var(--dsw-alias-state-warn-primary) 9%, transparent), transparent 58%),
    linear-gradient(145deg, color-mix(in srgb, var(--dsw-alias-bg-layer-2) 74%, transparent), color-mix(in srgb, var(--dsw-alias-bg-layer-1) 52%, transparent));
  -webkit-backdrop-filter: blur(38px) saturate(180%);
  backdrop-filter: blur(38px) saturate(180%);
  box-shadow:
    0 32px 84px color-mix(in srgb, var(--dsw-alias-label-primary) 20%, transparent),
    0 10px 28px color-mix(in srgb, var(--dsw-alias-label-primary) 10%, transparent),
    inset 0 1px 0 color-mix(in srgb, var(--dsw-alias-bg-layer-2) 84%, transparent),
    inset 0 -1px 0 color-mix(in srgb, var(--dsw-alias-label-primary) 7%, transparent);
  transform-origin: 50% 44%;
  animation: dshenErEnter 240ms cubic-bezier(0.2, 0.8, 0.2, 1);
}
.dshen-er-dialog::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: 0;
  border-radius: inherit;
  pointer-events: none;
  background:
    linear-gradient(136deg, color-mix(in srgb, var(--dsw-alias-bg-layer-2) 44%, transparent) 0%, transparent 28%, transparent 68%, color-mix(in srgb, var(--dsw-alias-brand-primary) 9%, transparent) 100%);
}
.dshen-er-dialog > * {
  position: relative;
  z-index: 1;
}
.dshen-er-dialog:focus {
  outline: none;
}
.dshen-er-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px;
  padding: 22px 24px 12px;
}
.dshen-er-heading {
  flex: 1;
  min-width: 0;
}
.dshen-er-heading-copy {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.dshen-er-title {
  margin: 0;
  color: var(--dsw-alias-label-primary);
  font-size: 18px;
  font-weight: 600;
  line-height: 24px;
  letter-spacing: -0.015em;
}
.dshen-er-description {
  margin: 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 12.5px;
  font-weight: 400;
  line-height: 18px;
}
.dshen-er-close {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  padding: 0;
  border: 1px solid color-mix(in srgb, var(--dsw-alias-label-primary) 12%, transparent);
  border-radius: 50%;
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-2) 42%, transparent);
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
  box-shadow:
    inset 0 1px 0 color-mix(in srgb, var(--dsw-alias-bg-layer-2) 48%, transparent),
    0 1px 2px color-mix(in srgb, var(--dsw-alias-label-primary) 5%, transparent);
  transition: background-color 140ms ease, color 140ms ease, transform 140ms ease;
}
@media (hover: hover) {
  .dshen-er-close:hover:not(:disabled) {
    background: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-2));
    color: var(--dsw-alias-label-primary);
    transform: scale(1.04);
  }
}
.dshen-er-close:disabled {
  cursor: default;
  opacity: 0.4;
}
.dshen-er-body {
  flex: 1 1 auto;
  width: 100%;
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: color-mix(in srgb, var(--dsw-alias-label-primary) 18%, transparent) transparent;
}
.dshen-er-content {
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: 100%;
  padding: 8px 24px 16px;
}
.dshen-er-textarea {
  display: block;
  width: 100%;
  min-height: 112px;
  max-height: 42vh;
  height: auto;
  padding: 15px 16px;
  resize: none;
  overflow-y: auto;
  border: 1px solid color-mix(in srgb, var(--dsw-alias-label-primary) 14%, transparent);
  border-radius: 20px;
  background:
    linear-gradient(180deg, color-mix(in srgb, var(--dsw-alias-bg-base) 48%, transparent), color-mix(in srgb, var(--dsw-alias-bg-layer-1) 58%, transparent));
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 15px;
  line-height: 1.65;
  box-shadow:
    inset 0 1px 2px color-mix(in srgb, var(--dsw-alias-label-primary) 8%, transparent),
    inset 0 1px 0 color-mix(in srgb, var(--dsw-alias-bg-layer-2) 42%, transparent);
  transition: border-color 160ms ease, box-shadow 160ms ease, background-color 160ms ease;
}
.dshen-er-textarea::placeholder {
  color: var(--dsw-alias-label-secondary);
  opacity: 0.62;
}
.dshen-er-textarea:hover:not(:focus):not(:read-only) {
  border-color: color-mix(in srgb, var(--dsw-alias-label-primary) 23%, transparent);
}
.dshen-er-textarea:focus {
  outline: none;
  border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 60%, transparent);
  background:
    linear-gradient(180deg, color-mix(in srgb, var(--dsw-alias-bg-base) 64%, transparent), color-mix(in srgb, var(--dsw-alias-bg-layer-1) 72%, transparent));
  box-shadow:
    0 0 0 4px color-mix(in srgb, var(--dsw-alias-brand-primary) 15%, transparent),
    inset 0 1px 2px color-mix(in srgb, var(--dsw-alias-label-primary) 6%, transparent),
    inset 0 1px 0 color-mix(in srgb, var(--dsw-alias-bg-layer-2) 48%, transparent);
}
.dshen-er-textarea:read-only {
  opacity: 0.78;
}
.dshen-er-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.dshen-er-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  max-width: 100%;
  padding: 5px 11px 5px 9px;
  border: 1px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 18%, transparent);
  border-radius: 999px;
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-2) 44%, transparent);
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
  box-shadow: inset 0 1px 0 color-mix(in srgb, var(--dsw-alias-bg-layer-2) 50%, transparent);
}
.dshen-er-chip svg {
  flex: none;
  color: var(--dsw-alias-brand-primary);
}
.dshen-er-note {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 10px 12px;
  border: 1px solid color-mix(in srgb, var(--dsw-alias-label-primary) 10%, transparent);
  border-radius: 16px;
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 38%, transparent);
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
  box-shadow: inset 0 1px 0 color-mix(in srgb, var(--dsw-alias-bg-layer-2) 42%, transparent);
}
.dshen-er-note-icon {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 9px;
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, transparent);
  color: var(--dsw-alias-brand-primary);
}
.dshen-er-note-icon svg {
  width: 14px;
  height: 14px;
}
.dshen-er-error {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  padding: 10px 12px;
  border: 1px solid color-mix(in srgb, var(--dsw-alias-state-error-primary) 28%, transparent);
  border-radius: 16px;
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 9%, transparent);
  color: var(--dsw-alias-state-error-primary);
  font-size: 13px;
  line-height: 19px;
  overflow-wrap: anywhere;
  box-shadow: inset 0 1px 0 color-mix(in srgb, var(--dsw-alias-bg-layer-2) 24%, transparent);
}
.dshen-er-error-icon {
  flex: none;
  display: inline-flex;
  margin-top: 1px;
}
.dshen-er-error-icon svg {
  width: 15px;
  height: 15px;
}
.dshen-er-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px 16px;
  padding: 14px 24px 20px;
  border-top: 1px solid color-mix(in srgb, var(--dsw-alias-label-primary) 9%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 20%, transparent);
}
.dshen-er-shortcut {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
  white-space: nowrap;
}
.dshen-er-kbd {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 24px;
  padding: 0 8px;
  border: 1px solid color-mix(in srgb, var(--dsw-alias-label-primary) 13%, transparent);
  border-radius: 8px;
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-2) 42%, transparent);
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 11px;
  font-weight: 500;
  line-height: 1;
  letter-spacing: 0.01em;
  box-shadow:
    inset 0 1px 0 color-mix(in srgb, var(--dsw-alias-bg-layer-2) 55%, transparent),
    0 1px 1px color-mix(in srgb, var(--dsw-alias-label-primary) 6%, transparent);
}
.dshen-er-shortcut-plus {
  color: var(--dsw-alias-label-secondary);
  opacity: 0.5;
}
.dshen-er-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-left: auto;
}
.dshen-er-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 38px;
  padding: 0 18px;
  border: 1px solid color-mix(in srgb, var(--dsw-alias-label-primary) 12%, transparent);
  border-radius: 14px;
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-2) 42%, transparent);
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 14px;
  font-weight: 500;
  line-height: 20px;
  white-space: nowrap;
  cursor: pointer;
  box-shadow:
    inset 0 1px 0 color-mix(in srgb, var(--dsw-alias-bg-layer-2) 55%, transparent),
    0 1px 2px color-mix(in srgb, var(--dsw-alias-label-primary) 6%, transparent);
  transition: transform 140ms ease, background-color 140ms ease, border-color 140ms ease, box-shadow 140ms ease;
}
@media (hover: hover) {
  .dshen-er-btn:hover:not(:disabled) {
    border-color: color-mix(in srgb, var(--dsw-alias-label-primary) 20%, transparent);
    background: color-mix(in srgb, var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-2)) 72%, transparent);
  }
  .dshen-er-btn-primary:hover:not(:disabled) {
    border-color: transparent;
    background: var(--dsw-alias-button-primary-hover, var(--dsw-alias-brand-primary));
    box-shadow:
      0 10px 24px color-mix(in srgb, var(--dsw-alias-brand-primary) 28%, transparent),
      inset 0 1px 0 color-mix(in srgb, var(--dsw-alias-bg-layer-2) 38%, transparent);
    transform: translateY(-1px);
  }
}
.dshen-er-btn:active:not(:disabled) {
  transform: translateY(0) scale(0.985);
}
.dshen-er-btn-primary {
  border-color: transparent;
  background: var(--dsw-alias-button-primary-fill, var(--dsw-alias-brand-primary));
  color: var(--dsw-alias-label-primary-foreground, var(--dsw-alias-bg-base));
  font-weight: 600;
  box-shadow:
    0 8px 20px color-mix(in srgb, var(--dsw-alias-brand-primary) 24%, transparent),
    inset 0 1px 0 color-mix(in srgb, var(--dsw-alias-bg-layer-2) 38%, transparent);
}
.dshen-er-btn:disabled {
  cursor: default;
  opacity: 0.46;
  transform: none;
}
.dshen-er-sr {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
@keyframes dshenErEnter {
  from { opacity: 0; transform: translateY(14px) scale(0.965); filter: blur(6px); }
  to { opacity: 1; transform: translateY(0) scale(1); filter: blur(0); }
}
@media (max-width: 520px) {
  .dshen-er-overlay {
    padding-left: 16px;
    padding-right: 16px;
  }
  .dshen-er-dialog {
    border-radius: 24px;
  }
  .dshen-er-header {
    gap: 10px;
    padding: 18px 18px 10px;
  }
  .dshen-er-title {
    font-size: 17px;
    line-height: 23px;
  }
  .dshen-er-description {
    font-size: 12px;
    line-height: 17px;
  }
  .dshen-er-content {
    gap: 10px;
    padding: 8px 18px 14px;
  }
  .dshen-er-textarea {
    padding: 13px 14px;
    border-radius: 17px;
  }
  .dshen-er-footer {
    padding: 12px 18px 16px;
  }
  .dshen-er-shortcut {
    display: none;
  }
  .dshen-er-actions {
    width: 100%;
  }
  .dshen-er-btn {
    flex: 1 1 0;
  }
}
@media (max-height: 560px) {
  .dshen-er-header {
    padding-top: 16px;
    padding-bottom: 8px;
  }
  .dshen-er-title {
    font-size: 17px;
    line-height: 22px;
  }
  .dshen-er-content {
    gap: 10px;
    padding-top: 6px;
    padding-bottom: 12px;
  }
  .dshen-er-textarea {
    min-height: 88px;
    max-height: 32vh;
  }
  .dshen-er-note {
    padding: 8px 10px;
  }
  .dshen-er-footer {
    padding-top: 10px;
    padding-bottom: 14px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .dshen-er-dialog {
    animation: none;
  }
  .dshen-er-action,
  .dshen-er-close,
  .dshen-er-btn,
  .dshen-er-textarea {
    transition: none;
  }
  .dshen-er-close:hover:not(:disabled),
  .dshen-er-btn-primary:hover:not(:disabled) {
    transform: none;
  }
}
`;

    const EditGlyph = h('svg', {
      viewBox: '0 0 16 16', width: 16, height: 16, fill: 'none', stroke: 'currentColor',
      strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
    },
    h('path', { d: 'M9.2 3.2 12.8 6.8' }),
    h('path', { d: 'M4.1 11.9 5 8.6l5.7-5.7 2.4 2.4-5.7 5.7-3.3.9Z' }),
    h('path', { d: 'M3 13.1h4.2' }));

    const CloseGlyph = h('svg', {
      viewBox: '0 0 16 16', width: 14, height: 14, fill: 'none', stroke: 'currentColor',
      strokeWidth: 1.5, strokeLinecap: 'round', 'aria-hidden': true,
    }, h('path', { d: 'm4 4 8 8M12 4l-8 8' }));

    const BranchGlyph = h('svg', {
      viewBox: '0 0 16 16', width: 15, height: 15, fill: 'none', stroke: 'currentColor',
      strokeWidth: 1.4, strokeLinecap: 'round', 'aria-hidden': true,
    }, h('circle', { cx: 4.2, cy: 3.8, r: 1.5 }), h('circle', { cx: 4.2, cy: 12.2, r: 1.5 }),
    h('circle', { cx: 11.8, cy: 8, r: 1.5 }), h('path', { d: 'M5.6 4.6 10.4 7.4' }), h('path', { d: 'M5.6 11.4 10.4 8.6' }));

    const AlertGlyph = h('svg', {
      viewBox: '0 0 16 16', width: 15, height: 15, fill: 'none', stroke: 'currentColor',
      strokeWidth: 1.45, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
    }, h('path', { d: 'M8 2.1 14.1 13H1.9L8 2.1Z' }), h('path', { d: 'M8 6.1v3.3' }),
    h('circle', { cx: 8, cy: 11.2, r: 0.6, fill: 'currentColor', stroke: 'none' }));

    const ImageGlyph = h('svg', {
      viewBox: '0 0 16 16', width: 13, height: 13, fill: 'none', stroke: 'currentColor',
      strokeWidth: 1.25, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
    }, h('rect', { x: 2.2, y: 3, width: 11.6, height: 10, rx: 1.8 }),
    h('circle', { cx: 5.5, cy: 6.2, r: 1.05 }), h('path', { d: 'm2.8 11.3 3-3 2.2 2.2 1.8-1.8 3.4 3.4' }));

    function EditResendAction(props) {
      const t = typeof props.i18n === 'function' ? props.i18n : (key) => key;
      const api = typeof props.apiRequest === 'function'
        ? props.apiRequest
        : async () => ({ version: API_VERSION, ok: false, error: { code: 'host-error', message: 'API unavailable' } });
      const openSession = typeof props.openSession === 'function'
        ? props.openSession
        : () => { throw new Error('openSession is unavailable'); };
      const sessionId = props.sessionId;
      const messageId = props.messageId;
      const Portal = typeof props.useDocumentPortal === 'function' ? props.useDocumentPortal() : React.Fragment;

      const [open, setOpen] = React.useState(false);
      const [phase, setPhase] = React.useState('edit');
      const [original, setOriginal] = React.useState({ text: '', images: [] });
      const [draft, setDraft] = React.useState('');
      const [error, setError] = React.useState('');
      const [busy, setBusy] = React.useState(false);
      const [partial, setPartial] = React.useState(null);
      const triggerRef = React.useRef(null);
      const dialogRef = React.useRef(null);
      const textareaRef = React.useRef(null);
      const aliveRef = React.useRef(true);
      const wasOpenRef = React.useRef(false);
      const skipRestoreRef = React.useRef(false);
      const compositionRef = React.useRef({ composing: false, ended: false });
      const keyHandlerRef = React.useRef(null);

      React.useEffect(() => {
        aliveRef.current = true;
        return () => { aliveRef.current = false; };
      }, []);

      React.useEffect(() => {
        if (!open || typeof document === 'undefined' || typeof document.addEventListener !== 'function') return undefined;
        const state = compositionRef.current;
        state.composing = false;
        state.ended = false;
        const start = () => { state.composing = true; };
        const end = () => { state.composing = false; state.ended = true; };
        const release = () => { state.ended = false; };
        const blur = () => { state.composing = false; state.ended = false; };
        document.addEventListener('compositionstart', start, true);
        document.addEventListener('compositionend', end, true);
        document.addEventListener('keyup', release, true);
        document.defaultView?.addEventListener('blur', blur);
        const keydown = (event) => {
          const dialog = dialogRef.current;
          const target = event.target;
          if (dialog !== null && target !== null && target !== undefined
            && typeof dialog.contains === 'function' && dialog.contains(target)) return;
          if (typeof keyHandlerRef.current === 'function') keyHandlerRef.current(event);
        };
        document.addEventListener('keydown', keydown, true);
        return () => {
          document.removeEventListener('compositionstart', start, true);
          document.removeEventListener('compositionend', end, true);
          document.removeEventListener('keyup', release, true);
          document.defaultView?.removeEventListener('blur', blur);
          document.removeEventListener('keydown', keydown, true);
        };
      }, [open]);

      React.useEffect(() => {
        const dialog = dialogRef.current;
        const active = dialog !== null ? dialog.ownerDocument?.activeElement ?? null : null;
        const focusInside = dialog !== null && active !== null && dialog.contains(active);
        if (open && !busy && phase === 'edit' && textareaRef.current !== null) {
          const textarea = textareaRef.current;
          if (!focusInside) {
            textarea.focus?.();
            try {
              const end = typeof textarea.value === 'string' ? textarea.value.length : 0;
              textarea.setSelectionRange?.(end, end);
            } catch {
              /* selection is a convenience; focus already succeeded */
            }
          }
        } else if (open && !busy && (phase === 'error' || phase === 'partial' || phase === 'open-failed') && dialog !== null) {
          if (!focusInside) dialog.focus?.();
        }
        if (!open && wasOpenRef.current) {
          if (!skipRestoreRef.current && triggerRef.current !== null && triggerRef.current.isConnected !== false) {
            triggerRef.current.focus?.();
          }
          skipRestoreRef.current = false;
        }
        wasOpenRef.current = open;
      }, [open, phase, busy]);

      React.useLayoutEffect(() => {
        if (!open || phase !== 'edit' || textareaRef.current === null) return undefined;
        const textarea = textareaRef.current;
        const fit = () => { fitTextarea(textarea); };
        fit();
        const view = textarea.ownerDocument?.defaultView;
        if (view === undefined || view === null || typeof view.addEventListener !== 'function') return undefined;
        view.addEventListener('resize', fit);
        return () => { view.removeEventListener('resize', fit); };
      }, [open, phase, draft]);

      const closeDialog = () => {
        if (busy) return;
        setOpen(false);
        setError('');
        setPartial(null);
        setPhase('edit');
      };

      const openEditor = async () => {
        if (busy || open) return;
        setBusy(true);
        setError('');
        setPartial(null);
        try {
          const response = await api({ action: 'read', sessionId, messageId });
          if (!aliveRef.current) return;
          if (response === null || typeof response !== 'object' || response.ok !== true) {
            setError(localizedError(t, response && response.error));
            setPhase('error');
            setOpen(true);
            return;
          }
          if (typeof response.text !== 'string') {
            setError(t('invalidResponse'));
            setPhase('error');
            setOpen(true);
            return;
          }
          setOriginal({ text: response.text, images: Array.isArray(response.images) ? response.images : [] });
          setDraft(response.text);
          setPhase('edit');
          setOpen(true);
        } catch (failure) {
          if (!aliveRef.current) return;
          setError(t('connectionLost') + messageOf(failure));
          setPhase('error');
          setOpen(true);
        } finally {
          if (aliveRef.current) setBusy(false);
        }
      };

      const submit = async () => {
        if (busy || phase !== 'edit') return;
        if (draft.trim() === '' && original.images.length === 0) {
          setError(t('emptyError'));
          return;
        }
        setBusy(true);
        setError('');
        try {
          const response = await api({
            action: 'resend',
            sessionId,
            messageId,
            text: draft,
            clientTimeZone: currentTimeZone(),
          });
          if (!aliveRef.current) return;
          if (response === null || typeof response !== 'object' || response.ok !== true) {
            const failure = response !== null && typeof response === 'object' ? response.error : undefined;
            setError(localizedError(t, failure));
            const branch = partialBranchOf(failure);
            if (branch !== undefined) {
              setPartial(branch);
              setPhase('partial');
            }
            return;
          }
          const childId = response.childId;
          if (typeof childId !== 'string' || childId === '') {
            setError(t('invalidResponse'));
            return;
          }
          const branch = {
            childId,
            ...(typeof response.title === 'string' && response.title !== '' ? { title: response.title } : {}),
          };
          skipRestoreRef.current = true;
          setBusy(false);
          setOpen(false);
          setPhase('edit');
          try {
            openSession(childId);
          } catch (failure) {
            if (!aliveRef.current) return;
            skipRestoreRef.current = false;
            setPartial(branch);
            setError(t('openFailed') + messageOf(failure));
            setPhase('open-failed');
            setOpen(true);
          }
        } catch (failure) {
          if (!aliveRef.current) return;
          setError(t('connectionLost') + messageOf(failure));
        } finally {
          if (aliveRef.current) setBusy(false);
        }
      };

      const openPartialBranch = () => {
        if (busy || partial === null || typeof partial.childId !== 'string' || partial.childId === '') return;
        skipRestoreRef.current = true;
        setOpen(false);
        try {
          openSession(partial.childId);
          setError('');
          setPartial(null);
          setPhase('edit');
        } catch (failure) {
          if (!aliveRef.current) return;
          skipRestoreRef.current = false;
          setError(t('openFailed') + messageOf(failure));
          setOpen(true);
        }
      };

      const onDialogKeyDown = (event) => {
        const native = event.nativeEvent;
        const composition = compositionRef.current;
        const guarded = composition.composing || composition.ended
          || (native !== undefined && native !== null && native.isComposing === true)
          || event.isComposing === true || event.keyCode === 229;
        composition.ended = false;
        if (guarded) return;
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation?.();
          if (!busy) closeDialog();
          return;
        }
        if (event.key === 'Tab') {
          event.stopPropagation?.();
          const dialog = dialogRef.current;
          if (dialog === null) return;
          const items = Array.from(dialog.querySelectorAll('button:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'));
          if (items.length === 0) return;
          const active = dialog.ownerDocument?.activeElement;
          const first = items[0];
          const last = items[items.length - 1];
          const activeIndex = items.indexOf(active);
          if (activeIndex === -1) {
            event.preventDefault();
            (event.shiftKey ? last : first).focus?.();
            return;
          }
          if (event.shiftKey) {
            if (activeIndex === 0) {
              event.preventDefault();
              last.focus?.();
            }
          } else if (activeIndex === items.length - 1) {
            event.preventDefault();
            first.focus?.();
          }
          return;
        }
        if ((event.ctrlKey || event.metaKey) && event.key === 'Enter' && phase === 'edit' && !busy) {
          event.preventDefault();
          event.stopPropagation?.();
          void submit();
          return;
        }
        event.stopPropagation?.();
      };
      keyHandlerRef.current = onDialogKeyDown;

      const dialogTitle = phase === 'error'
        ? t('errorTitle')
        : (phase === 'partial' ? t('partialTitle') : (phase === 'open-failed' ? t('openFailedTitle') : t('dialogTitle')));
      const dialogSubtitle = phase === 'edit'
        ? t('dialogDescription')
        : (phase === 'error' ? t('errorSubtitle') : '');
      const errorAlert = (message) => h('div', { className: 'dshen-er-error', role: 'alert' },
        h('span', { className: 'dshen-er-error-icon' }, AlertGlyph),
        h('span', null, message));

      const editBody = h('div', { className: 'dshen-er-body' },
        h('div', { className: 'dshen-er-content' },
          h('textarea', {
          ref: textareaRef,
          className: 'dshen-er-textarea',
          'aria-label': t('editLabel'),
          placeholder: t('placeholder'),
          value: draft,
          readOnly: busy,
          spellCheck: false,
          onChange: (event) => {
            if (busy) return;
            setDraft(event.target.value);
            if (error !== '') setError('');
          },
          }),
          original.images.length > 0
            ? h('div', { className: 'dshen-er-meta' },
              h('span', {
                className: 'dshen-er-chip',
                title: original.images.map((image) => image && image.name).filter(Boolean).join(', '),
              }, ImageGlyph, h('span', null, t('imagesKept').replace('{n}', String(original.images.length)))))
            : null,
          h('div', { className: 'dshen-er-note' },
            h('span', { className: 'dshen-er-note-icon' }, BranchGlyph),
            h('span', null, t('branchNote'))),
          error !== '' ? errorAlert(error) : null));

      const errorBody = h('div', { className: 'dshen-er-body' },
        h('div', { className: 'dshen-er-content' },
          errorAlert(error === '' ? t('failed') : error)));

      const partialBody = h('div', { className: 'dshen-er-body' },
        h('div', { className: 'dshen-er-content' },
          error !== '' ? errorAlert(error) : null,
          partial !== null && typeof partial.title === 'string' && partial.title !== ''
            ? h('div', { className: 'dshen-er-meta' },
              h('span', { className: 'dshen-er-chip', title: partial.title },
                BranchGlyph, h('span', null, t('partialBranch').replace('{title}', partial.title))))
            : null,
          h('div', { className: 'dshen-er-note' },
            h('span', { className: 'dshen-er-note-icon' }, BranchGlyph),
            h('span', null, phase === 'open-failed' ? t('openFailedNote') : t('partialNote')))));

      const closeOnlyFooter = h('div', { className: 'dshen-er-footer' },
        h('div', { className: 'dshen-er-actions' },
          h('button', {
            type: 'button',
            className: 'dshen-er-btn dshen-er-btn-primary',
            onClick: closeDialog,
          }, t('close'))));

      const branchRecoveryFooter = h('div', { className: 'dshen-er-footer' },
        h('div', { className: 'dshen-er-actions' },
          h('button', {
            type: 'button',
            className: 'dshen-er-btn',
            onClick: closeDialog,
          }, t('close')),
          h('button', {
            type: 'button',
            className: 'dshen-er-btn dshen-er-btn-primary',
            onClick: openPartialBranch,
          }, t('openNewBranch'))));

      const footer = phase === 'error'
        ? closeOnlyFooter
        : (phase === 'partial' || phase === 'open-failed')
          ? branchRecoveryFooter
        : h('div', { className: 'dshen-er-footer' },
          h('span', { className: 'dshen-er-shortcut' },
            h('kbd', { className: 'dshen-er-kbd' }, t('shortcutKey')),
            h('span', { className: 'dshen-er-shortcut-plus', 'aria-hidden': 'true' }, t('shortcutPlus')),
            h('kbd', { className: 'dshen-er-kbd' }, t('shortcutEnter')),
            h('span', { className: 'dshen-er-shortcut-tail' }, t('shortcutTail'))),
          h('div', { className: 'dshen-er-actions' },
            h('button', {
              type: 'button',
              className: 'dshen-er-btn',
              disabled: busy,
              onClick: closeDialog,
            }, t('cancel')),
            h('button', {
              type: 'button',
              className: 'dshen-er-btn dshen-er-btn-primary',
              disabled: busy,
              onClick: () => { void submit(); },
            }, busy ? t('resending') : t('resend'))));

      const dialog = h('div', { className: 'dshen-er-overlay', role: 'presentation', onKeyDown: onDialogKeyDown },
        h('div', {
          className: 'dshen-er-mask',
          'data-dshen-er-mask': '',
          'aria-hidden': 'true',
          onClick: () => { if (!busy) closeDialog(); },
        }),
        h('div', {
          ref: dialogRef,
          className: 'dshen-er-dialog',
          role: 'dialog',
          'aria-modal': 'true',
          'aria-labelledby': 'dshen-er-title',
          'aria-busy': busy ? 'true' : undefined,
          tabIndex: -1,
        },
        h('div', { className: 'dshen-er-header' },
          h('div', { className: 'dshen-er-heading' },
            h('div', { className: 'dshen-er-heading-copy' },
              h('h2', { id: 'dshen-er-title', className: 'dshen-er-title' }, dialogTitle),
              dialogSubtitle !== ''
                ? h('p', { className: 'dshen-er-description' }, dialogSubtitle)
                : null)),
          h('button', {
            type: 'button',
            className: 'dshen-er-close',
            'aria-label': t('close'),
            title: t('close'),
            disabled: busy,
            onClick: closeDialog,
          }, CloseGlyph)),
        phase === 'error' ? errorBody : ((phase === 'partial' || phase === 'open-failed') ? partialBody : editBody),
        footer));

      return h(React.Fragment, null,
        h('button', {
          ref: triggerRef,
          type: 'button',
          className: 'dshen-er-action',
          title: busy ? t('loading') : t('actionTitle'),
          'aria-label': t('actionTitle'),
          'aria-haspopup': 'dialog',
          'aria-expanded': open ? 'true' : 'false',
          'aria-busy': busy ? 'true' : undefined,
          'data-action-ongoing': (busy || open) ? '' : undefined,
          disabled: busy || open,
          onClick: () => { void openEditor(); },
        }, EditGlyph),
        busy && !open ? h('span', { className: 'dshen-er-sr', role: 'status' }, t('loading')) : null,
        open ? h(Portal, null, dialog) : null);
    }

    return {
      inject: ['slots', 'uiWorkspace', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, 'zh', zh), 'edit-resend: zh dictionary');
        ctx.effect(() => ctx.locale.register(NS, 'en', en), 'edit-resend: en dictionary');
        ctx.effect(() => {
          const element = document.createElement('style');
          element.setAttribute('data-dsh-edit-resend', 'styles');
          element.textContent = STYLE_TEXT;
          document.head.appendChild(element);
          return () => { element.remove(); };
        }, 'edit-resend: styles');

        const t = ctx.locale.bind(NS);
        const callApi = async (payload) => {
          let response;
          try {
            const url = new URL(API_ROUTE, document.baseURI).toString();
            response = await fetch(url, {
              method: 'POST',
              credentials: 'same-origin',
              headers: { 'content-type': 'application/json', accept: 'application/json' },
              body: JSON.stringify({ version: API_VERSION, ...payload }),
            });
          } catch (failure) {
            throw new Error(messageOf(failure));
          }
          let body;
          try {
            body = await response.json();
          } catch {
            throw new Error(`HTTP ${response.status}`);
          }
          if (body === null || typeof body !== 'object' || Array.isArray(body)) {
            throw new Error(`HTTP ${response.status}`);
          }
          return body;
        };

        ctx.slots.inject('conversation.chat.user-actions', () => ctx.slots.register({
          name: 'conversation.chat.user-actions',
          id: 'dshen-edit-resend',
          order: 20,
          locale: NS,
          inject: () => ({
            i18n: t,
            apiRequest: callApi,
            openSession: (sessionId) => { ctx.uiWorkspace.openSession(sessionId); },
          }),
        }, EditResendAction));
      },
    };
  },
});
