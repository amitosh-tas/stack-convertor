import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, ChevronRight, Layers, Monitor, Smartphone, Tablet } from 'lucide-react';

const devices = [
  ['desktop', Monitor, 1440, 900],
  ['tablet', Tablet, 768, 1024],
  ['mobile', Smartphone, 390, 844],
];

export default function EditorCanvas({
  source, pageIndex, frame, sidebarVisible, onShowSidebar, onOpenSource, onAddBlock,
}) {
  const [device, setDevice] = useState('desktop');
  const preview = useRef(null);

  useEffect(() => {
    const container = preview.current;
    const iframe = frame.current;
    const [, , width, height] = devices.find(([name]) => name === device);
    function fit() {
      const scale = Math.min(1, container.clientWidth / width);
      iframe.style.width = width + 'px';
      iframe.style.height = height + 'px';
      iframe.style.transformOrigin = 'top left';
      iframe.style.transform = `scale(${scale})`;
      container.style.height = (height * scale + 29) + 'px';
    }

    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(container);
    return () => observer.disconnect();
  }, [device, frame, pageIndex]);

  function dropBlock(event) {
    event.preventDefault();
    const type = event.dataTransfer.getData('type');
    if (type) onAddBlock(type);
  }

  return (
    <main className="workspace">
      <div className="toolbar">
        {!sidebarVisible && <button className="icon" onClick={onShowSidebar}><Layers/></button>}
        <span className="live">
          <i/> LIVE PREVIEW <ChevronRight/> {source.title || 'Home page'}
          <span className="preview-hint">Scroll inside preview · links navigate · double-click text to edit</span>
        </span>
        <div className="devices">
          {devices.map(([name, Icon]) => (
            <button key={name} className={device === name ? 'active' : ''} onClick={() => setDevice(name)}><Icon/></button>
          ))}
        </div>
        <button className="icon" onClick={onOpenSource}><ArrowUpRight/></button>
      </div>
      <div className="canvas" onDragOver={event => event.preventDefault()} onDrop={dropBlock}>
        <div className={'preview ' + device} ref={preview}>
          <div className="browser-bar"><i/><i/><i/><span>{source.url.replace(/^https?:\/\//, '')}</span></div>
          <iframe
            key={pageIndex}
            ref={frame}
            title="Crawled WordPress preview"
            sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"
          />
        </div>
      </div>
    </main>
  );
}
