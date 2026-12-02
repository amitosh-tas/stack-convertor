import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Download, Eye, LayoutTemplate, Monitor, Redo2, Smartphone, Tablet, Undo2 } from 'lucide-react';
import EditorCanvas from './EditorCanvas.jsx';
import EditorSidebar from './EditorSidebar.jsx';
import PropertyInspector from './PropertyInspector.jsx';
import { downloadProject } from './exportProject.js';
import { useCapturedFrame } from './useCapturedFrame.js';
import { createEditorHistory, handleHistoryShortcut } from './editorHistory.js';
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
  const [history] = useState(createEditorHistory);
  const [, setHistoryVersion] = useState(0);
  const [frameVersion, setFrameVersion] = useState(0);
  const [isExporting, setIsExporting] = useState(false);
  const [notice, setNotice] = useState('');
  const restoreSelection = useRef(null);
  const shortcut = useRef(null);
  const noticeTimer = useRef(null);
  const source = pages[pageIndex];
  const isReady = readyPage === pageIndex;
  const { canUndo, canRedo } = history.availability(pageIndex);
  const hasEdits = history.hasChanges();

  useEffect(() => () => clearTimeout(noticeTimer.current), []);

  const selectPage = useCallback(index => {
    if (index === pageIndex || !pages[index]?.html) return;
    history.endGroup(pageIndex);
    restoreSelection.current = null;
    setSelection(null);
    setTree(null);
    setReadyPage(null);
    setPageIndex(index);
  }, [history, pageIndex, pages]);

  const recordEdit = useCallback((snapshot, transaction) => {
    if (history.record(pageIndex, snapshot, transaction)) setHistoryVersion(version => version + 1);
  }, [history, pageIndex]);

  const endEdit = useCallback(() => history.endGroup(pageIndex), [history, pageIndex]);

  const moveHistory = useCallback(direction => {
    if (isPreview || !isReady || !history.move(pageIndex, direction)) return false;
    restoreSelection.current = selection?.id ?? null;
    setReadyPage(null);
    setFrameVersion(version => version + 1);
    return true;
  }, [history, isPreview, isReady, pageIndex, selection]);

  useLayoutEffect(() => {
    shortcut.current = event => handleHistoryShortcut(event, moveHistory);
  }, [moveHistory]);

  const onHistoryKey = useCallback(event => shortcut.current?.(event), []);
  useEffect(() => {
    window.addEventListener('keydown', onHistoryKey);
    return () => window.removeEventListener('keydown', onHistoryKey);
  }, [onHistoryKey]);

  const { frame, addBlock, updateText, setReadOnly, selectElement } = useCapturedFrame({
    pages, pageIndex, frameVersion, history, restoreSelection, onSelectPage: selectPage, onSelection: setSelection,
    onTree: setTree, onEdit: recordEdit, onEndEdit: endEdit, onHistoryKey, onReady: setReadyPage,
  });

  const togglePreview = useCallback(() => {
    endEdit();
    restoreSelection.current = null;
    setReadOnly(!isPreview);
    setSelection(null);
    setIsPreview(!isPreview);
  }, [endEdit, isPreview, setReadOnly]);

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
      html: history.current(index)?.exportHtml ?? page.html,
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
            <button className="editor-icon" aria-label="Undo" title="Undo (Ctrl/⌘+Z)" disabled={isPreview || !isReady || !canUndo} onClick={() => moveHistory(-1)}><Undo2 aria-hidden="true"/></button>
            <button className="editor-icon" aria-label="Redo" title="Redo (Ctrl/⌘+Shift+Z or Ctrl+Y)" disabled={isPreview || !isReady || !canRedo} onClick={() => moveHistory(1)}><Redo2 aria-hidden="true"/></button>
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
          frameKey={pageIndex + ':' + frameVersion}
          frame={frame}
          device={device}
          isReady={isReady}
          onZoomChange={setZoom}
          onAddBlock={isPreview || !isReady ? null : addBlock}
        />
        {!isPreview && (
          <PropertyInspector selection={selection} tree={tree} onSelect={selectElement} onChange={updateText} onBlur={endEdit}/>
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
