"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AlignCenter, AlignLeft, AlignRight, Bold, Check, Code, Heading1, Heading2, Highlighter, Italic, Link2, List, ListOrdered, Mic, MicOff, Pilcrow, Quote, Redo2, RemoveFormatting, Strikethrough, Underline, Undo2 } from "lucide-react";
import { cn, stripHtml } from "@/lib/utils";
import { IconButton } from "./ui";

function EditorTool({ icon, label, action, active = false }: { icon: React.ReactNode; label: string; action: () => void; active?: boolean }) {
  return <IconButton label={label} className={cn("editor-tool", active && "editor-tool-active")} onMouseDown={(event) => event.preventDefault()} onClick={action}>{icon}</IconButton>;
}

const subscribeNoop = () => () => {};

function getSpeechSupported() {
  return typeof window !== "undefined" && Boolean((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);
}

export function RichTextEditor({ value, resetKey, onChange, onTranscript }: { value: string; resetKey: string; onChange: (html: string) => void; onTranscript?: (text: string) => void }) {
  const editorRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);
  const [listening, setListening] = useState(false);
  const speechSupported = useSyncExternalStore(subscribeNoop, getSpeechSupported, () => false);

  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== value) editorRef.current.innerHTML = value || "";
    // The reset key intentionally controls when external content replaces the editor.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetKey]);

  useEffect(() => {
    return () => { try { recognitionRef.current?.stop(); } catch {} };
  }, []);

  function sync() {
    if (editorRef.current) onChange(editorRef.current.innerHTML);
  }

  function command(name: string, argument?: string) {
    editorRef.current?.focus();
    document.execCommand(name, false, argument);
    sync();
  }

  function makeLink() {
    const url = window.prompt("Paste a link");
    if (url) command("createLink", url);
  }

  function toggleSpeech() {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const Recognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!Recognition) return;
    const recognition = new Recognition();
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.lang = navigator.language || "en-US";
    recognition.onresult = (event: any) => {
      let transcript = "";
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        if (event.results[index].isFinal) transcript += event.results[index][0].transcript;
      }
      if (transcript) {
        editorRef.current?.focus();
        document.execCommand("insertText", false, `${transcript.trim()} `);
        sync();
        onTranscript?.(transcript.trim());
      }
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    recognition.start();
    setListening(true);
  }

  return <div className="rich-editor">
    <div className="editor-toolbar" aria-label="Text formatting toolbar">
      <div className="tool-group"><EditorTool icon={<Undo2 size={16} />} label="Undo" action={() => command("undo")} /><EditorTool icon={<Redo2 size={16} />} label="Redo" action={() => command("redo")} /></div>
      <div className="tool-group">
        <select className="editor-select" aria-label="Paragraph style" onChange={(event) => command("formatBlock", event.target.value)} defaultValue="p">
          <option value="p">Normal</option><option value="h1">Heading 1</option><option value="h2">Heading 2</option><option value="h3">Heading 3</option><option value="blockquote">Quote</option>
        </select>
        <select className="editor-select font-select" aria-label="Font" onChange={(event) => command("fontName", event.target.value)} defaultValue="Georgia">
          <option value="Georgia">Serif</option><option value="Arial">Sans</option><option value="Courier New">Mono</option>
        </select>
      </div>
      <div className="tool-group"><EditorTool icon={<Bold size={16} />} label="Bold" action={() => command("bold")} /><EditorTool icon={<Italic size={16} />} label="Italic" action={() => command("italic")} /><EditorTool icon={<Underline size={16} />} label="Underline" action={() => command("underline")} /><EditorTool icon={<Strikethrough size={16} />} label="Strikethrough" action={() => command("strikeThrough")} /></div>
      <div className="tool-group"><EditorTool icon={<Pilcrow size={16} />} label="Normal text" action={() => command("formatBlock", "p")} /><EditorTool icon={<Heading1 size={16} />} label="Heading 1" action={() => command("formatBlock", "h1")} /><EditorTool icon={<Heading2 size={16} />} label="Heading 2" action={() => command("formatBlock", "h2")} /><EditorTool icon={<Quote size={16} />} label="Block quote" action={() => command("formatBlock", "blockquote")} /></div>
      <div className="tool-group"><EditorTool icon={<List size={16} />} label="Bulleted list" action={() => command("insertUnorderedList")} /><EditorTool icon={<ListOrdered size={16} />} label="Numbered list" action={() => command("insertOrderedList")} /><EditorTool icon={<AlignLeft size={16} />} label="Align left" action={() => command("justifyLeft")} /><EditorTool icon={<AlignCenter size={16} />} label="Align center" action={() => command("justifyCenter")} /><EditorTool icon={<AlignRight size={16} />} label="Align right" action={() => command("justifyRight")} /></div>
      <div className="tool-group"><EditorTool icon={<Highlighter size={16} />} label="Highlight" action={() => command("hiliteColor", "#F7E8B5")} /><EditorTool icon={<Link2 size={16} />} label="Add link" action={makeLink} /><EditorTool icon={<Code size={16} />} label="Code block" action={() => command("formatBlock", "pre")} /><EditorTool icon={<RemoveFormatting size={16} />} label="Clear formatting" action={() => command("removeFormat")} /></div>
      <div className="tool-group toolbar-end"><EditorTool icon={listening ? <MicOff size={16} /> : <Mic size={16} />} label={speechSupported ? (listening ? "Stop voice typing" : "Start voice typing") : "Voice typing is not supported in this browser"} action={toggleSpeech} active={listening} /></div>
    </div>
    {listening && <div className="listening-bar"><span className="recording-dot" /> Listening… speak naturally, and your words will appear on the page.</div>}
    <div
      ref={editorRef}
      className="editor-canvas"
      contentEditable
      suppressContentEditableWarning
      role="textbox"
      aria-multiline="true"
      aria-label="Journal entry"
      data-placeholder="Begin anywhere. This page is yours…"
      onInput={sync}
      onBlur={sync}
      spellCheck
    />
    <div className="editor-status"><span>{stripHtml(value).trim() ? `${stripHtml(value).trim().split(/\s+/).length} words` : "A fresh page"}</span><span>{speechSupported ? "Voice typing ready" : "Use Chrome or Edge for voice typing"}</span></div>
  </div>;
}