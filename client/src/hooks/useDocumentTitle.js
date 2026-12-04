import { useEffect } from 'react';

/** Sets the browser tab title – screen readers announce it when the page changes. */
export function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | CareConnect` : 'CareConnect – Senior Care Made Simple';
  }, [title]);
}
