// Runs before popup controllers. Translate marked interface text only.
(() => {
  const language = chrome.i18n.getUILanguage().split('-')[0];
  const root = document.documentElement;
  root.lang = language === 'fa' ? 'fa' : 'en';
  root.dir = root.lang === 'fa' ? 'rtl' : 'ltr';
  for (const element of document.querySelectorAll('[data-msg]')) {
    const message = chrome.i18n.getMessage(element.dataset.msg);
    if (message) element.textContent = message;
  }
  for (const attribute of ['placeholder', 'aria-label', 'title']) {
    const key = 'data-msg-' + attribute;
    for (const element of document.querySelectorAll('[' + key + ']')) {
      const message = chrome.i18n.getMessage(element.getAttribute(key));
      if (message) element.setAttribute(attribute, message);
    }
  }
})();
