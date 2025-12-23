(function () {
  'use strict';

  function getToken() {
    const match = window.location.pathname.match(/\/s\/([^/]+)/);
    return match ? match[1] : null;
  }

  function getDir() {
    const params = new URLSearchParams(window.location.search);
    let dir = params.get('dir') || '';
    if (dir.startsWith('/')) dir = dir.substring(1);
    return decodeURIComponent(dir);
  }

  function buildLink(token, filename) {
    const dir = getDir();
    let path = '';
    if (dir) {
      path = dir
        .split('/')
        .map(segment => encodeURIComponent(segment).replace(/%20/g, '%20'))
        .join('/') + '/';
    }
    const encoded = encodeURIComponent(filename).replace(/%20/g, '%20');
    return `${location.origin}/public.php/dav/files/${token}/${path}${encoded}`;
  }

  function copyToClipboard(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    } else {
      window.prompt('Copy this link:', text);
      return Promise.reject();
    }
  }

  function showToast(message, type = 'success') {
    const existing = document.querySelector('.direct-link-toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.className = 'direct-link-toast';
    toast.textContent = message;
    toast.style.position = 'fixed';
    toast.style.top = '16px';
    toast.style.left = '16px';
    toast.style.zIndex = '10000';
    toast.style.padding = '10px 16px';
    toast.style.borderRadius = '8px';
    toast.style.color = '#fff';
    toast.style.backgroundColor = type === 'success' ? '#28a745' : '#dc3545';
    toast.style.boxShadow = '0 4px 8px rgba(0,0,0,0.1)';
    toast.style.fontSize = '14px';
    toast.style.fontWeight = 'bold';
    document.body.appendChild(toast);

    setTimeout(() => toast.remove(), 3000);
  }

  function injectButtons() {
    const token = getToken();
    if (!token) return;

    document.querySelectorAll('tr.files-list__row').forEach(row => {
      if (row.dataset.directLinkInjected) return;

      const mimeSpan = row.querySelector('td.files-list__row-mime span');
      if (mimeSpan) {
        const mimeText = mimeSpan.textContent.trim().toLowerCase();
        if (mimeText === 'folder' || mimeText === 'directory') return;
      }

      const nameCell = row.querySelector('td.files-list__row-name');
      if (!nameCell) return;
      const nameContainer = nameCell.querySelector('.files-list__row-name-text');
      if (!nameContainer) return;
      const baseName = nameContainer.querySelector('.files-list__row-name-');
      const extName = nameContainer.querySelector('.files-list__row-name-ext');
      if (!baseName || !extName) return;
      const filename = `${baseName.textContent.trim()}${extName.textContent.trim()}`;

      const link = buildLink(token, filename);
      const button = document.createElement('button');
      button.setAttribute('type', 'button');
      button.title = 'Copy direct link';
      button.style.display = 'inline-flex';
      button.style.alignItems = 'center';
      button.style.background = 'transparent';
      button.style.border = 'none';
      button.style.cursor = 'pointer';
      button.style.marginLeft = '8px';
      button.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M10.59 13.41l-1.42 1.42-3.59-3.59a2 2 0 010-2.83l2.83-2.83a2 2 0 012.83 0l.59.59a1 1 0 11-1.41 1.41l-.59-.59a.5.5 0 00-.71 0L6.59 9.41a.5.5 0 000 .71l3.59 3.59zm2.82-2.82l1.42-1.42 3.59 3.59a2 2 0 010 2.83l-2.83 2.83a2 2 0 01-2.83 0l-.59-.59a1 1 0 111.41-1.41l.59.59a.5.5 0 00.71 0l2.83-2.83a.5.5 0 000-.71l-3.59-3.59z"></path></svg><span style="margin-left:4px;">Copy Link</span>`;
      button.addEventListener('click', ev => {
        ev.preventDefault();
        ev.stopPropagation();
        copyToClipboard(link)
          .then(() => showToast('Link copied!', 'success'))
          .catch(() => showToast('Failed to copy', 'error'));
      });

      const actionsCell = row.querySelector('td.files-list__row-actions');
      if (actionsCell) {
        actionsCell.prepend(button);
      } else {
        nameCell.appendChild(button);
      }
      row.dataset.directLinkInjected = 'true';
    });
  }

  function insertGlobalCopyButton() {
    if (document.getElementById('copy-all-direct-links')) return;
    const wrapper = document.querySelector('.public-page-menu__wrapper');
    if (!wrapper) return;

    const linkButton = document.createElement('a');
    linkButton.id = 'copy-all-direct-links';
    linkButton.href = '#';
    linkButton.setAttribute('role', 'button');
    linkButton.title = 'Copy all direct links';
    linkButton.className =
      'public-page-menu__primary button-vue button-vue--size-normal button-vue--icon-and-text button-vue--vue-secondary';
    linkButton.setAttribute(
      'style',
      'display: flex;justify-content: center;align-items: center;background-color: var(--color-main-background);margin: 8px;border-radius: 8px;padding: 8px;'
    );
    linkButton.innerHTML = `
      <span class="button-vue__wrapper" style="display: flex;justify-content: center;align-items: center;align-self: center;gap: 8px;">
        <span aria-hidden="true" class="button-vue__icon">
          <div class="icon icon-link public-page-menu__secondary-icon"></div>
        </span>
        <span class="button-vue__text">Copy All Links</span>
      </span>`;

    linkButton.addEventListener('click', ev => {
      ev.preventDefault();
      ev.stopPropagation();
      const token = getToken();
      if (!token) return;
      const links = [];
      document.querySelectorAll('tr.files-list__row').forEach(row => {
        const mimeSpan = row.querySelector('td.files-list__row-mime span');
        if (mimeSpan) {
          const mimeText = mimeSpan.textContent.trim().toLowerCase();
          if (mimeText === 'folder' || mimeText === 'directory') return;
        }
        const nameCell = row.querySelector('td.files-list__row-name');
        if (!nameCell) return;
        const nameContainer = nameCell.querySelector('.files-list__row-name-text');
        if (!nameContainer) return;
        const baseName = nameContainer.querySelector('.files-list__row-name-');
        const extName = nameContainer.querySelector('.files-list__row-name-ext');
        if (!baseName || !extName) return;
        const filename = `${baseName.textContent.trim()}${extName.textContent.trim()}`;
        links.push(buildLink(token, filename));
      });
      if (links.length > 0) {
        copyToClipboard(links.join('\n'))
          .then(() => showToast('All links copied!', 'success'))
          .catch(() => showToast('Failed to copy links', 'error'));
      }
    });

    const downloadAnchor = wrapper.querySelector('a.button-vue--vue-primary');
    if (downloadAnchor) {
      wrapper.insertBefore(linkButton, downloadAnchor);
    } else {
      wrapper.appendChild(linkButton);
    }
  }

  window.addEventListener('load', () => {
    injectButtons();
    insertGlobalCopyButton();
    const observer = new MutationObserver(injectButtons);
    observer.observe(document.body, { childList: true, subtree: true });
  });
})();
