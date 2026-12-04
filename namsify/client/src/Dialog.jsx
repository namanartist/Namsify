import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

export default function Dialog({ title, close, children }) {
  const dialog = useRef(null);
  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);
  return <dialog ref={dialog} className="ns-dialog" aria-label={title}
    onCancel={event => { event.preventDefault(); close(); }}
    onClick={event => { if (event.target === dialog.current) close(); }}>
    <div className="dialog-body">
      <div className="ns-sectionhead"><h2>{title}</h2><button className="ns-icon" aria-label={'Close ' + title.toLowerCase()} onClick={close}><X size={20} /></button></div>
      {children}
    </div>
  </dialog>;
}
