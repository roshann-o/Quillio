import { useEffect } from 'react';

function setMetaTag(selector, attr, content) {
  if (!content) return;
  let el = document.querySelector(selector);
  if (!el) {
    el = document.createElement('meta');
    const [key, value] = attr;
    el.setAttribute(key, value);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function useDocumentMeta({ title, description, image, type = 'website' }) {
  useEffect(() => {
    const fullTitle = title ? `${title} — quillio.` : 'quillio. — Your thoughts. Beautifully written.';
    document.title = fullTitle;

    if (description) {
      setMetaTag('meta[name="description"]', ['name', 'description'], description);
      setMetaTag('meta[property="og:description"]', ['property', 'og:description'], description);
    }
    setMetaTag('meta[property="og:title"]', ['property', 'og:title'], fullTitle);
    setMetaTag('meta[property="og:type"]', ['property', 'og:type'], type);
    if (image) {
      setMetaTag('meta[property="og:image"]', ['property', 'og:image'], image);
    }
  }, [title, description, image, type]);
}
