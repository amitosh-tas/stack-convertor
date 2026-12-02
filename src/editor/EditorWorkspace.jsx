import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Download, Eye, LayoutTemplate, Monitor, Redo2, Smartphone, Tablet, Undo2 } from 'lucide-react';
import EditorCanvas from './EditorCanvas.jsx';
import EditorSidebar from './EditorSidebar.jsx';
import PropertyInspector from './PropertyInspector.jsx';
import { downloadProject } from './exportProject.js';
import { useCapturedFrame } from './useCapturedFrame.js';
import './editor.css';

const devices = [
  { name: 'Desktop', Icon: Monitor, width: 1440, height: 900 },
  { name: 'Tablet', Icon: Tablet, width: 768, height: 1024 },
  { name: 'Mobile', Icon: Smartphone, width: 390, height: 844 },
];

export default function EditorWorkspace({ project, onClose }) {
  const { pages, host } = project;
  const [pageIndex, setPageIndex] = useState(0);
  const [readyPage, setReadyPage] = useState(null);
  const [selection, setSelection] = useState(null);
  const [tree, setTree] = useState(null);
  const [device, setDevice] = useState(devices[0]);
  const [zoom, setZoom] = useState(1);
  const [isPreview, setIsPreview] = useState(false);
  const [hasEdits, setHasEdits] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [notice, setNotice] = useState('');
  const snapshots = useRef(new Map());
  const noticeTimer = useRef(null);
  const source = pages[pageIndex];
  const isReady = readyPage === pageIndex;

  useEffect(() => () => clearTimeout(noticeTimer.current), []);

  const selectPage = useCallback(index => {
    if (index === pageIndex || !pages[index]?.html) return;
    setSelection(null);
    setTree(null);
    setReadyPage(null);
    setPageIndex(index);
  }, [pageIndex, pages]);

  const recordEdit = useCallback(snapshot => {
    snapshots.current.set(pageIndex, snapshot);
    setHasEdits(true);
  }, [pageIndex]);

  const { frame, addBlock, updateText, setReadOnly, selectElement } = useCapturedFrame({
    pages, pageIndex, snapshots, onSelectPage: selectPage, onSelection: setSelection,
    onTree: setTree, onEdit: recordEdit, onReady: setReadyPage,
  });

  const togglePreview = useCallback(() => {
    setReadOnly(!isPreview);
    setSelection(null);
    setIsPreview(!isPreview);
  }, [isPreview, setReadOnly]);

  useEffect(() => {
    if (!isPreview) return;
    function exitPreview(event) {
      if (event.key === 'Escape') togglePreview();
    }
    window.addEventListener('keydown', exitPreview);
    return () => window.removeEventListener('keydown', exitPreview);
  }, [isPreview, togglePreview]);

  async function exportProject() {
    setIsExporting(true);
    const captured = pages.map((page, index) => ({
      ...page,
      html: snapshots.current.get(index)?.exportHtml ?? page.html,
    }));
    try {
      await downloadProject(host, captured);
      setNotice('Your React project with the captured pages is ready.');
    } catch {
      setNotice('Could not prepare the ZIP. Start the app server and try again.');
    } finally {
      setIsExporting(false);
    }
    clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setNotice(''), 3500);
  }

  return (
    <div className={isPreview ? 'editor editor-preview-mode' : 'editor'}>
      <header className="editor-top">
        <div className="editor-project">
          <button className="editor-brand" aria-label="Back to import" title="Back to import" onClick={onClose}>
            <LayoutTemplate aria-hidden="true"/>
          </button>
          <span className="editor-project-name" title={host}>{host}</span>
          <div className="editor-history" role="group" aria-label="Edit history">
            <button className="editor-icon" aria-label="Undo" title="Undo is unavailable for imported pages" disabled><Undo2 aria-hidden="true"/></button>
            <button className="editor-icon" aria-label="Redo" title="Redo is unavailable for imported pages" disabled><Redo2 aria-hidden="true"/></button>
          </div>
        </div>

        <div className="devices" role="group" aria-label="Viewport">
          {devices.map(({ name, Icon, width, height }, index) => (
            <button
              key={name}
              className="editor-icon"
              aria-pressed={device.name === name}
              aria-label={name + ' viewport'}
              title={name + ' · ' + width + ' × ' + height}
              onClick={() => setDevice(devices[index])}
            ><Icon aria-hidden="true"/></button>
          ))}
        </div>

        <div className="editor-actions">
          <button className="editor-button" aria-pressed={isPreview} onClick={togglePreview}>
            <Eye aria-hidden="true"/> {isPreview ? 'Exit preview' : 'Preview'}
          </button>
          <button className="editor-button editor-primary" aria-label="Export React ZIP" title="Download React ZIP" onClick={exportProject} disabled={isExporting}>
            <Download aria-hidden="true"/> {isExporting ? 'Exporting…' : 'Export'}
          </button>
        </div>
      </header>

      <div className="edit-layout">
        <div className="editor-sidebar-slot" hidden={isPreview}>
          <EditorSidebar
            pages={pages} pageIndex={pageIndex} onSelectPage={selectPage} onAddBlock={addBlock}
            canInsert={isReady} tree={tree} selectedId={selection?.id} onSelectElement={selectElement}
          />
        </div>
        <EditorCanvas
          source={source}
          pageIndex={pageIndex}
          frame={frame}
          device={device}
          isReady={isReady}
          onZoomChange={setZoom}
          onAddBlock={isPreview || !isReady ? null : addBlock}
        />
        {!isPreview && (
          <PropertyInspector selection={selection} tree={tree} onSelect={selectElement} onChange={updateText}/>
        )}
      </div>

      <footer className="edit-foot">
        <span role="status"><i className={hasEdits ? 'has-edits' : ''}/> {hasEdits ? 'Changes kept for this session' : 'No session edits'}</span>
        <span className="editor-page-count">Page {pageIndex + 1} of {pages.length}</span>
        <span className="editor-metrics">{device.width} × {device.height} <span>·</span> {Math.round(zoom * 100)}%</span>
      </footer>
      {notice && <p className="editor-notice" role="status">{notice}</p>}
    </div>
  );
}
