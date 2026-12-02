import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDownToLine, Check, ChevronRight, Eye, Layers, Plus, Redo2, Undo2 } from 'lucide-react';
import EditorCanvas from './EditorCanvas.jsx';
import EditorSidebar from './EditorSidebar.jsx';
import { downloadProject } from './exportProject.js';
import { useCapturedFrame } from './useCapturedFrame.js';

function StructureRail({ onOpenSettings, onAddText }) {
  // The existing shortcuts open Settings. They do not represent the imported DOM.
  const [activeShortcut, setActiveShortcut] = useState('01');

  return (
    <aside className="rail">
      <small>PAGE<br/>STRUCTURE</small>
      {['01', '02', '03', '04'].map(shortcut => (
        <button key={shortcut} className={activeShortcut === shortcut ? 'on' : ''} onClick={() => {
          setActiveShortcut(shortcut);
          onOpenSettings();
        }}>{shortcut}</button>
      ))}
      <button onClick={onAddText}><Plus/></button>
    </aside>
  );
}

export default function EditorWorkspace({ project, onClose }) {
  const { pages, host } = project;
  const [pageIndex, setPageIndex] = useState(0);
  const [selectedText, setSelectedText] = useState(null);
  const [tab, setTab] = useState('blocks');
  const [sidebarVisible, setSidebarVisible] = useState(true);
  const [hasEdits, setHasEdits] = useState(false);
  const [notice, setNotice] = useState('');
  const editedPages = useRef(new Map());
  const noticeTimer = useRef(null);
  const source = pages[pageIndex];

  useEffect(() => () => clearTimeout(noticeTimer.current), []);

  const selectPage = useCallback(index => {
    if (index === pageIndex || !pages[index]?.html) return;
    setSelectedText(null);
    setPageIndex(index);
  }, [pageIndex, pages]);

  const selectText = useCallback(text => {
    setSelectedText(text);
    setTab('settings');
  }, []);

  const recordEdit = useCallback(html => {
    editedPages.current.set(pageIndex, html);
    setHasEdits(true);
  }, [pageIndex]);

  const { frame, addBlock, updateText } = useCapturedFrame({
    pages, pageIndex, editedPages, onSelectPage: selectPage, onSelectText: selectText,
    onChangeText: setSelectedText, onEdit: recordEdit,
  });

  function openSource() {
    window.open(source.url, '_blank', 'noopener,noreferrer');
  }

  async function exportProject() {
    const captured = pages.map((page, index) => ({
      ...page,
      html: editedPages.current.get(index) ?? page.html,
    }));
    try {
      await downloadProject(host, captured);
      setNotice('Your React project with the captured pages is ready.');
    } catch {
      setNotice('Could not prepare the ZIP. Start the app server and try again.');
    }
    clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setNotice(''), 3500);
  }

  return (
    <div className="editor">
      <header className="editor-top">
        <a className="brand" onClick={onClose}>
          <span className="brand-mark"><Layers size={18}/></span> stack<span className="dot">.</span>
        </a>
        <span className="crumb">
          <ChevronRight/>{host}<span className="saved"><Check/> {hasEdits ? 'Session edits' : 'Source captured'}</span>
        </span>
        <div className="grow"/>
        <button className="icon" aria-label="Undo" disabled><Undo2/></button>
        <button className="icon" aria-label="Redo" disabled><Redo2/></button>
        <span className="vline"/>
        <button className="outline" onClick={openSource}><Eye/> View source</button>
        <button className="download" onClick={exportProject}><ArrowDownToLine/> Download React ZIP</button>
      </header>
      <div className="edit-layout">
        <EditorSidebar
          visible={sidebarVisible}
          onClose={() => setSidebarVisible(false)}
          tab={tab}
          onTabChange={setTab}
          pages={pages}
          pageIndex={pageIndex}
          onSelectPage={selectPage}
          onAddBlock={addBlock}
          selectedText={selectedText}
          onEditText={updateText}
        />
        <EditorCanvas
          source={source}
          pageIndex={pageIndex}
          frame={frame}
          sidebarVisible={sidebarVisible}
          onShowSidebar={() => setSidebarVisible(true)}
          onOpenSource={openSource}
          onAddBlock={addBlock}
        />
        <StructureRail onOpenSettings={() => setTab('settings')} onAddText={() => addBlock('text')}/>
      </div>
      <footer className="edit-foot">
        <span><i/> {hasEdits ? 'CHANGES KEPT FOR THIS SESSION' : 'NO SESSION EDITS'}</span>
        <span>BUILDING WITH BLOCKS ✳</span>
        <span>PAGE {String(pageIndex + 1).padStart(2, '0')} OF {String(pages.length).padStart(2, '0')}</span>
      </footer>
      {notice && <div className="notice"><Check/>{notice}</div>}
    </div>
  );
}
