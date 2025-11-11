'use client';

export { BlogPostViewer } from './blog-post-viewer';

import { useEffect, useState, useRef, useCallback } from 'react';

import { Extension } from '@tiptap/core';
import Link from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import Subscript from '@tiptap/extension-subscript';
import Superscript from '@tiptap/extension-superscript';
import { TextStyleKit } from '@tiptap/extension-text-style';
import Underline from '@tiptap/extension-underline';
import { Mathematics } from '@tiptap/extension-mathematics';
import Details, {
  DetailsContent,
  DetailsSummary,
} from '@tiptap/extension-details';
import Emoji, { gitHubEmojis } from '@tiptap/extension-emoji';
import { Table } from '@tiptap/extension-table';
import { TableRow } from '@tiptap/extension-table-row';
import { TableHeader } from '@tiptap/extension-table-header';
import { TableCell } from '@tiptap/extension-table-cell';
import Youtube from '@tiptap/extension-youtube';
import CodeBlockShiki from 'tiptap-extension-code-block-shiki';
import { DOMParser as ProseMirrorDOMParser } from '@tiptap/pm/model';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import { useEditor, EditorContent, Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { Markdown } from 'tiptap-markdown';
import { TaskList } from '@tiptap/extension-task-list';
import { TaskItem } from '@tiptap/extension-task-item';
import '~/components/dashboard/editor/tiptap-node/list-node/list-node.scss';
import '~/components/dashboard/editor/tiptap-node/details-node/details-node.scss';
import 'katex/dist/katex.min.css';

import { Button } from '~/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '~/components/ui/dialog';
import { Input } from '~/components/ui/input';
import { Textarea } from '~/components/ui/textarea';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
  PopoverAnchor,
} from '~/components/ui/popover';
import { ScrollArea, ScrollBar } from '~/components/ui/scroll-area';
import { cn } from '~/lib/utils';

import IconBold from '~icons/lucide/bold.jsx';
import IconCode from '~icons/lucide/code.jsx';
import IconSquareCode from '~icons/lucide/square-code.jsx';
import IconHeading1 from '~icons/lucide/heading-1.jsx';
import IconHeading2 from '~icons/lucide/heading-2.jsx';
import IconHeading3 from '~icons/lucide/heading-3.jsx';
import IconHighlighter from '~icons/lucide/highlighter.jsx';
import IconItalic from '~icons/lucide/italic.jsx';
import IconLink from '~icons/lucide/link.jsx';
import IconListOrdered from '~icons/lucide/list-ordered.jsx';
import IconList from '~icons/lucide/list.jsx';
import IconMinus from '~icons/lucide/minus.jsx';
import IconPilcrow from '~icons/lucide/pilcrow.jsx';
import IconQuote from '~icons/lucide/quote.jsx';
import IconRedo from '~icons/lucide/redo.jsx';
import IconCheckSquare from '~icons/lucide/check-square.jsx';
import IconRemoveFormatting from '~icons/lucide/remove-formatting.jsx';
import IconStrikethrough from '~icons/lucide/strikethrough.jsx';
import IconSubscript from '~icons/lucide/subscript.jsx';
import IconSuperscript from '~icons/lucide/superscript.jsx';
import IconUnderline from '~icons/lucide/underline.jsx';
import IconUndo from '~icons/lucide/undo.jsx';
import IconCalculator from '~icons/lucide/calculator.jsx';
import IconChevronRight from '~icons/lucide/chevron-right.jsx';
import IconTable from '~icons/lucide/table.jsx';
import IconTableProperties from '~icons/lucide/table-properties.jsx';
import IconColumns from '~icons/lucide/columns-3.jsx';
import IconRows from '~icons/lucide/rows-3.jsx';
import IconTrash from '~icons/lucide/trash-2.jsx';
import IconPlus from '~icons/lucide/plus.jsx';
import IconYoutube from '~icons/lucide/youtube.jsx';
import IconX from '~icons/lucide/x.jsx';

const availableEmojis = gitHubEmojis.filter((emoji) => {
  if (!emoji.emoji) return false;
  if (emoji.name.startsWith('regional_indicator_')) return false;
  return true;
});

const convertMarkdownToHTML = (content: string): string => {
  const tempEditor = new Editor({
    extensions: [
      StarterKit,
      TaskList,
      TaskItem.configure({
        nested: true,
      }),
      Placeholder.configure({
        placeholder: 'Start typing...',
      }),
      Markdown.configure({
        html: true,
        transformCopiedText: true,
        transformPastedText: true,
        linkify: true,
        breaks: true,
      }),
    ],
  });

  tempEditor.commands.setContent(content);
  const html = tempEditor.getHTML();
  tempEditor.destroy();

  return html;
};

// Detects if plain text likely contains Markdown syntax.
// Covers headings, lists (including task lists), blockquotes, code blocks/inline code,
// links (inline and reference-style), images, tables, horizontal rules, emphasis, strikethrough,
// footnotes, HTML comments, and YAML front matter.
const containsMarkdown = (text: string): boolean => {
  if (!text) return false;

  const patterns: RegExp[] = [
    /^#{1,6}\s+/m, // headings
    /^\s*[-*+]\s+\[[ xX]\]/m, // task list
    /^\s*[-*+]\s+/m, // unordered list
    /^\s*\d+\.\s+/m, // ordered list
    /^\s*>+/m, // blockquote
    /(^|\n)```/, // fenced code block
    /`[^`\n]+`/, // inline code
    /!\[[^\]]*\]\([^\)]+\)/, // image
    /\[[^\]]+\]\([^\)]+\)/, // link
    /^ {0,3}\[[^\]]+\]:\s+\S+/m, // reference-style link definition
    /\[\^[^\]]+\]/, // footnote marker
    /^ {0,3}\[\^[^\]]+\]:\s+/m, // footnote definition
    /^\s*\|.*\|/m, // table row
    /^\s*([-*_]){3,}\s*$/m, // horizontal rule
    /~~[^~]+~~/, // strikethrough
    /(^|\W)\*\*[^\s*][\s\S]*?\*\*($|\W)/, // bold **text**
    /(^|\W)__[^\s_][\s\S]*?__($|\W)/, // bold __text__
    /(^|\W)\*[^\s*][\s\S]*?\*($|\W)/, // italic *text*
    /(^|\W)_[^\s_][\s\S]*?_($|\W)/, // italic _text_
    /<!--[\s\S]*?-->/, // HTML comment
    /^---\s*[\r\n]/m, // YAML front matter start
  ];

  return patterns.some((re) => re.test(text));
};

const createMarkdownPasteExtension = (maxLength?: number) =>
  Extension.create({
    name: 'markdownPaste',

    addProseMirrorPlugins() {
      return [
        new Plugin({
          key: new PluginKey('markdownPaste'),
          props: {
            handlePaste: (view, event) => {
              const text = event.clipboardData?.getData('text/plain') || '';

              if (!text) return false;

              const hasMarkdownSyntax = containsMarkdown(text);

              if (!hasMarkdownSyntax) {
                return false;
              }

              const processedText = text.replace(/\\n/g, '\n');
              const htmlContent = convertMarkdownToHTML(processedText);

              event.preventDefault();

              if (maxLength) {
                const browserParser = new window.DOMParser();
                const tempDoc = browserParser.parseFromString(
                  htmlContent,
                  'text/html',
                );
                const tempSlice = ProseMirrorDOMParser.fromSchema(
                  view.state.schema,
                ).parseSlice(tempDoc.body);
                const newTextLength = tempSlice.content
                  .textBetween(0, tempSlice.content.size, '\n')
                  .length;
                const { from, to } = view.state.selection;
                const currentLength = view.state.doc.textContent.length;
                const delta = newTextLength - (to - from);

                if (currentLength + delta > maxLength) {
                  const allowed = Math.max(
                    0,
                    maxLength - (currentLength - (to - from)),
                  );
                  if (allowed <= 0) return true;

                  const truncatedText = processedText.slice(0, allowed);
                  const truncatedHtml = convertMarkdownToHTML(truncatedText);

                  const browserParser = new window.DOMParser();
                  const doc = browserParser.parseFromString(
                    truncatedHtml,
                    'text/html',
                  );
                  const slice = ProseMirrorDOMParser.fromSchema(
                    view.state.schema,
                  ).parseSlice(doc.body);
                  view.dispatch(view.state.tr.replaceSelection(slice));
                  return true;
                }
              }

              const browserParser = new window.DOMParser();
              const doc = browserParser.parseFromString(
                htmlContent,
                'text/html',
              );
              const slice = ProseMirrorDOMParser.fromSchema(
                view.state.schema,
              ).parseSlice(doc.body);
              view.dispatch(view.state.tr.replaceSelection(slice));
              return true;
            },
          },
        }),
      ];
    },
  });

interface TiptapEditorProps {
  content?: string;
  onChange?: (content: string) => void;
  onMarkdownChange?: (markdown: string) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  maxLength?: number;
  id?: string;
  onClose?: () => void;
}

export function TiptapEditor({
  content = '',
  onChange,
  onMarkdownChange,
  placeholder = 'Start typing...',
  className,
  disabled = false,
  maxLength,
  id,
  onClose,
}: TiptapEditorProps) {
  const [linkDialogOpen, setLinkDialogOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [charCount, setCharCount] = useState(0);
  const [mathDialogOpen, setMathDialogOpen] = useState(false);
  const [mathType, setMathType] = useState<'inline' | 'block'>('inline');
  const [mathLatex, setMathLatex] = useState('');
  const [editingMathPos, setEditingMathPos] = useState<number | null>(null);
  const [emojiPickerOpen, setEmojiPickerOpen] = useState(false);
  const [emojiSearch, setEmojiSearch] = useState('');
  const [emojiSuggestOpen, setEmojiSuggestOpen] = useState(false);
  const [emojiQuery, setEmojiQuery] = useState('');
  const [emojiPosition, setEmojiPosition] = useState({ top: 0, left: 0 });
  const [selectedEmojiIndex, setSelectedEmojiIndex] = useState(0);
  const emojiQueryStartRef = useRef<number>(0);
  const filteredEmojisRef = useRef<typeof availableEmojis>([]);
  const [tableRows, setTableRows] = useState(3);
  const [tableCols, setTableCols] = useState(3);
  const editorWrapperRef = useRef<HTMLDivElement>(null);
  const [mergePopoverOpen, setMergePopoverOpen] = useState(false);
  const [mergePopoverPos, setMergePopoverPos] = useState<{
    top: number;
    left: number;
  }>({ top: 0, left: 0 });
  const [youtubeDialogOpen, setYoutubeDialogOpen] = useState(false);
  const [youtubeUrl, setYoutubeUrl] = useState('');
  // Track last emitted HTML to avoid resetting editor on internal echoes.
  const lastEmittedHtmlRef = useRef<string>('');
  // Throttle expensive HTML serialization and upstream change propagation.
  const lastEditorRef = useRef<Editor | null>(null);
  const lastSerializedHtmlRef = useRef<string>('');
  const lastSerializedMarkdownRef = useRef<string>('');
  const serializeTimeoutRef = useRef<number | null>(null);
  const htmlSerializeThrottleMs = 150;

  useEffect(() => {
    return () => {
      if (serializeTimeoutRef.current != null) {
        window.clearTimeout(serializeTimeoutRef.current);
        serializeTimeoutRef.current = null;
      }
    };
  }, []);

  // Set example math content in development mode
  useEffect(() => {
    if (
      process.env.NODE_ENV === 'development' &&
      mathDialogOpen &&
      !mathLatex
    ) {
      if (mathType === 'inline') {
        setMathLatex('\\frac{a}{b}');
      } else {
        setMathLatex('\\sum_{n=1}^{\\infty} \\frac{1}{n^2}');
      }
    }
  }, [mathDialogOpen, mathType, mathLatex]);

  const isValidHttpUrl = (value: string) => {
    if (!value || typeof value !== 'string') return false;
    const trimmed = value.trim();
    if (!trimmed) return false;
    if (trimmed.startsWith('//')) return false;
    if (/^(javascript|data|vbscript|file|blob):/i.test(trimmed)) return false;
    if (/[\r\n]/.test(trimmed) || /%0a|%0d|%00/i.test(trimmed)) return false;
    try {
      const url = new URL(trimmed);
      if (!(url.protocol === 'http:' || url.protocol === 'https:')) return false;
      if (url.username || url.password) return false;
      const host = url.hostname;
      if (!host) return false;
      const isIPv4 = /^\d{1,3}(?:\.\d{1,3}){3}$/.test(host);
      const isIPv6 = /:/.test(host);
      if (isIPv4 || isIPv6) return false;
      const isLocalhost = host === 'localhost' || host.endsWith('.localhost');
      const hasDot = host.includes('.');
      if (!isLocalhost && !hasDot) return false;
      return true;
    } catch {
      return false;
    }
  };

  const isValidYoutubeUrl = (value: string) => {
    try {
      const url = new URL(value);
      // Allow youtube.com, youtube-nocookie.com, and youtu.be (convert to nocookie automatically)
      return (
        (url.hostname === 'youtube.com' ||
          url.hostname === 'www.youtube.com' ||
          url.hostname === 'youtube-nocookie.com' ||
          url.hostname === 'www.youtube-nocookie.com' ||
          url.hostname === 'youtu.be') &&
        (url.protocol === 'http:' || url.protocol === 'https:')
      );
    } catch {
      return false;
    }
  };

  const convertToNocookieUrl = (url: string) => {
    try {
      const urlObj = new URL(url);

      // Handle youtu.be short URLs - convert to youtube-nocookie.com format
      if (urlObj.hostname === 'youtu.be') {
        const videoId = urlObj.pathname.slice(1); // Remove leading slash
        return `https://www.youtube-nocookie.com/watch?v=${videoId}`;
      }

      // Convert youtube.com to youtube-nocookie.com
      if (
        urlObj.hostname === 'youtube.com' ||
        urlObj.hostname === 'www.youtube.com'
      ) {
        urlObj.hostname = 'www.youtube-nocookie.com';
        return urlObj.toString();
      }

      return url;
    } catch {
      return url;
    }
  };

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        codeBlock: false,
        link: false,
        underline: false,
      }),
      CodeBlockShiki.configure({
        defaultTheme: 'github-light',
        themes: {
          light: 'github-light',
          dark: 'github-dark',
        },
        defaultLanguage: 'typescript',
      }),
      TextStyleKit,
      Underline,
      Subscript,
      Superscript,
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          style: 'color:#e10071;text-decoration:underline;',
        },
      }),
      TaskList,
      TaskItem.configure({
        nested: true,
      }),
      Details.configure({
        persist: true,
        HTMLAttributes: {
          class: 'details-node',
        },
      }),
      DetailsSummary,
      DetailsContent,
      Emoji.configure({
        emojis: availableEmojis,
        enableEmoticons: true,
      }),
      Mathematics.configure({
        inlineOptions: {
          onClick: (node, pos) => {
            setMathType('inline');
            setMathLatex(node.attrs.latex || '');
            setEditingMathPos(pos);
            setMathDialogOpen(true);
          },
        },
        blockOptions: {
          onClick: (node, pos) => {
            setMathType('block');
            setMathLatex(node.attrs.latex || '');
            setEditingMathPos(pos);
            setMathDialogOpen(true);
          },
        },
        katexOptions: {
          throwOnError: false,
          macros: {
            '\\R': '\\mathbb{R}',
            '\\N': '\\mathbb{N}',
          },
        },
      }),
      Table.configure({
        resizable: true,
        HTMLAttributes: {
          class: 'tiptap-table',
        },
      }),
      TableRow,
      TableHeader,
      TableCell,
      Markdown.configure({
        html: true,
        transformPastedText: true,
        transformCopiedText: false,
        linkify: true,
        breaks: true,
      }),
      Youtube.configure({
        width: 800,
        height: 450,
        controls: true,
        nocookie: true,
        allowFullscreen: true,
        origin: '42websites.com',
      }),
      createMarkdownPasteExtension(maxLength),
    ],
    content,
    immediatelyRender: false,
    editable: !disabled,
    onUpdate: ({ editor }) => {
      // Update character count immediately for live feedback.
      setCharCount(editor.state.doc.textContent.length);
      // Defer HTML serialization and change propagation to avoid blocking typing.
      lastEditorRef.current = editor;
      if (serializeTimeoutRef.current == null) {
        serializeTimeoutRef.current = window.setTimeout(() => {
          serializeTimeoutRef.current = null;
          const ed = lastEditorRef.current;
          if (!ed) return;
          let html = ed.getHTML();
          html = html
            .replace(/^\s+|\s+$/g, '')
            .replace(/^(?:<p>(?:&nbsp;|\s|<br\s*\/?>)*<\/p>)+/i, '')
            .replace(/(?:<p>(?:&nbsp;|\s|<br\s*\/?>)*<\/p>)+$/i, '')
            .trim();
          if (html !== lastSerializedHtmlRef.current) {
            lastSerializedHtmlRef.current = html;
            lastEmittedHtmlRef.current = html;
            onChange?.(html);
          }

          try {
            const markdown = (ed.storage as any)?.markdown?.getMarkdown?.() ?? '';
            if (markdown !== lastSerializedMarkdownRef.current) {
              lastSerializedMarkdownRef.current = markdown;
              onMarkdownChange?.(markdown);
            }
          } catch (_) {
            // ignore if markdown extension storage is unavailable
          }
        }, htmlSerializeThrottleMs);
      }
    },
    editorProps: {
      attributes: {
        class: cn(
          'tiptap prose prose-sm sm:prose-base max-w-none focus:outline-none min-h-[100px]',
          'prose-headings:font-semibold prose-headings:text-foreground',
          'prose-p:text-foreground prose-p:leading-relaxed',
          'prose-strong:text-foreground prose-strong:font-semibold',
          'prose-em:text-foreground prose-em:italic',
          'prose-ul:text-foreground prose-ol:text-foreground',
          'prose-ul:my-0 prose-ol:my-0',
          'prose-li:text-foreground prose-li:marker:text-muted-foreground prose-li:my-0',
          '[&_ul>li>p]:my-0 [&_ol>li>p]:my-0',
          '[&_li[data-type="taskItem"][data-checked="true"]]:opacity-75',
          '[&_li[data-type="taskItem"][data-checked="true"]>div]:line-through [&_li[data-type="taskItem"][data-checked="true"]>div>p]:line-through',
          'prose-blockquote:text-muted-foreground prose-blockquote:border-l-border',
          'prose-code:text-foreground prose-code:bg-muted prose-code:px-1 prose-code:py-0.5 prose-code:rounded',
          'prose-pre:bg-muted prose-pre:text-foreground',
          'prose-hr:border-border',
          'prose-hr:border-t-[3px] prose-hr:my-4',
          '[&_hr]:border-t-[3px]',
          // Math styling
          '[&_span[data-type="inline-math"]]:inline-block [&_span[data-type="inline-math"]]:mx-1',
          '[&_div[data-type="block-math"]]:my-4 [&_div[data-type="block-math"]]:text-center',
          '[&_div[data-type="block-math"]]:p-4 [&_div[data-type="block-math"]]:border [&_div[data-type="block-math"]]:border-border [&_div[data-type="block-math"]]:rounded-md [&_div[data-type="block-math"]]:bg-muted/30',
          '[&.tiptap-mathematics-render]:text-foreground',
          '[&_iframe[data-youtube-video]]:w-full [&_iframe[data-youtube-video]]:h-auto [&_iframe[data-youtube-video]]:aspect-video [&_iframe[data-youtube-video]]:rounded-md [&_iframe[data-youtube-video]]:border [&_iframe[data-youtube-video]]:border-border [&_iframe[data-youtube-video]]:max-w-none',
          '[&_div[data-youtube-video]]:w-full [&_div[data-youtube-video]]:relative [&_div[data-youtube-video]]:pb-[56.25%] [&_div[data-youtube-video]]:overflow-hidden [&_div[data-youtube-video]]:rounded-md',
          '[&_div[data-youtube-video]>iframe]:absolute [&_div[data-youtube-video]>iframe]:top-0 [&_div[data-youtube-video]>iframe]:left-0 [&_div[data-youtube-video]>iframe]:w-full [&_div[data-youtube-video]>iframe]:h-full',
        ),
        'data-placeholder': placeholder,
      },
      handleDOMEvents: {
        compositionend(view, _event) {
          if (!maxLength) return false;
          const currentLength = view.state.doc.textContent.length;
          if (currentLength <= maxLength) return false;
          const excess = currentLength - maxLength;
          const { to } = view.state.selection;
          const start = Math.max(0, to - excess);
          view.dispatch(view.state.tr.delete(start, to));
          return true;
        },
      },
      handleTextInput(view, from, to, text) {
        if (!maxLength) return false;
        const currentLength = view.state.doc.textContent.length;
        const delta = text.length - (to - from);
        if (currentLength + delta <= maxLength) return false;
        const allowed = Math.max(0, maxLength - (currentLength - (to - from)));
        if (allowed <= 0) return true;
        const truncated = text.slice(0, allowed);
        view.dispatch(view.state.tr.insertText(truncated, from, to));
        return true;
      },
      handlePaste(view, event) {
        // Handle max length for regular text paste (fallback)
        const text = event.clipboardData?.getData('text/plain') || '';
        if (!maxLength) return false;
        if (!text) return false;
        const { from, to } = view.state.selection;
        const currentLength = view.state.doc.textContent.length;
        const delta = text.length - (to - from);
        if (currentLength + delta <= maxLength) return false;
        event.preventDefault();
        const allowed = Math.max(0, maxLength - (currentLength - (to - from)));
        const truncated = text.slice(0, allowed);
        view.dispatch(view.state.tr.insertText(truncated, from, to));
        return true;
      },
    },
  });

  useEffect(() => {
    if (editor && typeof content === 'string') {
      // Only set content if it's different from current editor content
      // Don't process as Markdown here - let paste handler and autofill handle that
      const currentHTML = editor.getHTML();

      // Normalize both for comparison
      const normalizeHTML = (html: string) =>
        html
          .replace(/^\s+|\s+$/g, '')
          .replace(/^(?:<p>(?:&nbsp;|\s|<br\s*\/?\>)*<\/p>)+/i, '')
          .replace(/(?:<p>(?:&nbsp;|\s|<br\s*\/?\>)*<\/p>)+$/i, '')
          .trim();

      const normalizedCurrent = normalizeHTML(currentHTML);
      const normalizedContent = normalizeHTML(content);
      const isInternalEcho = normalizedContent === lastEmittedHtmlRef.current;

      if (!isInternalEcho && !editor.isFocused && normalizedContent !== normalizedCurrent) {
        // For autofill content, check if it contains markdown and process accordingly
        const hasMarkdownSyntax = containsMarkdown(content);

        if (hasMarkdownSyntax) {
          // This is likely autofill content with markdown - process it
          const htmlContent = convertMarkdownToHTML(content);
          const normalized = normalizeHTML(htmlContent);
          editor.commands.setContent(normalized || '<p></p>');
        } else {
          // Regular content - set as-is
          editor.commands.setContent(normalizedContent || '<p></p>');
        }
      }

      setCharCount(editor.state.doc.textContent.length);
    }
  }, [content, editor]);

  useEffect(() => {
    if (editor) {
      editor.setEditable(!disabled);
    }
  }, [disabled, editor]);

  const handleEmojiInsert = useCallback(
    (emoji: (typeof availableEmojis)[0]) => {
      if (!editor || !emoji.emoji) return;

      const { from } = editor.state.selection;
      const queryStart = emojiQueryStartRef.current;

      editor
        .chain()
        .focus()
        .deleteRange({ from: queryStart, to: from })
        .insertContent(emoji.emoji + ' ')
        .run();

      setEmojiSuggestOpen(false);
      setEmojiQuery('');
      setSelectedEmojiIndex(0);
    },
    [editor],
  );

  // Ensure Enter while emoji suggest is open never creates a new paragraph
  useEffect(() => {
    if (!editor) return;
    const dom = editor.view.dom as HTMLElement;

    const onKeyDown = (e: KeyboardEvent) => {
      if (!emojiSuggestOpen) return;
      if (e.key !== 'Enter') return;

      e.preventDefault();
      // Stop any ProseMirror keymap handlers
      (e as any).stopImmediatePropagation?.();
      e.stopPropagation();

      const filtered = filteredEmojisRef.current;
      if (!filtered.length) return;
      const selected = filtered[selectedEmojiIndex] ?? filtered[0];
      if (selected) {
        handleEmojiInsert(selected);
      }
    };

    dom.addEventListener('keydown', onKeyDown, { capture: true });
    return () =>
      dom.removeEventListener('keydown', onKeyDown, { capture: true });
  }, [editor, emojiSuggestOpen, selectedEmojiIndex, handleEmojiInsert]);

  useEffect(() => {
    if (!editor) return;

    const handleUpdate = () => {
      const { state } = editor;
      const { from } = state.selection;
      const textBefore = state.doc.textBetween(
        Math.max(0, from - 50),
        from,
        '\n',
      );

      const colonMatch = textBefore.match(/:(\w*)$/);

      if (colonMatch) {
        const query = colonMatch[1];
        const queryChanged = query !== emojiQuery;

        setEmojiQuery(query);

        if (!emojiSuggestOpen) {
          emojiQueryStartRef.current = from - query.length - 1;
          setEmojiSuggestOpen(true);
          setSelectedEmojiIndex(0);
        } else if (queryChanged) {
          setSelectedEmojiIndex(0);
        }

        const coords = editor.view.coordsAtPos(from);
        setEmojiPosition({
          top: coords.top + 24,
          left: coords.left,
        });
      } else {
        setEmojiSuggestOpen(false);
        setEmojiQuery('');
        setSelectedEmojiIndex(0);
      }
    };

    editor.on('update', handleUpdate);
    editor.on('selectionUpdate', handleUpdate);

    return () => {
      editor.off('update', handleUpdate);
      editor.off('selectionUpdate', handleUpdate);
    };
  }, [editor, emojiSuggestOpen, emojiQuery]);

  useEffect(() => {
    if (!emojiSuggestOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const filteredEmojis = filteredEmojisRef.current;

      if (filteredEmojis.length === 0) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        e.stopPropagation();
        setSelectedEmojiIndex((prev) => {
          const newIndex = (prev + 8) % filteredEmojis.length;
          return newIndex >= filteredEmojis.length
            ? filteredEmojis.length - 1
            : newIndex;
        });
        return;
      }

      if (e.key === 'ArrowUp') {
        e.preventDefault();
        e.stopPropagation();
        setSelectedEmojiIndex((prev) => {
          const newIndex =
            (prev - 8 + filteredEmojis.length) % filteredEmojis.length;
          return newIndex;
        });
        return;
      }

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        e.stopPropagation();
        setSelectedEmojiIndex((prev) => (prev + 1) % filteredEmojis.length);
        return;
      }

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        e.stopPropagation();
        setSelectedEmojiIndex(
          (prev) => (prev - 1 + filteredEmojis.length) % filteredEmojis.length,
        );
        return;
      }

      if (e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        const selectedEmoji = filteredEmojis[selectedEmojiIndex];
        if (selectedEmoji) {
          handleEmojiInsert(selectedEmoji);
        }
        return;
      }

      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setEmojiSuggestOpen(false);
        setEmojiQuery('');
        setSelectedEmojiIndex(0);
        return;
      }
    };

    window.addEventListener('keydown', handleKeyDown, { capture: true });
    return () =>
      window.removeEventListener('keydown', handleKeyDown, { capture: true });
  }, [emojiSuggestOpen, selectedEmojiIndex, handleEmojiInsert]);

  // ProseMirror-level Enter intercept while emoji suggest is open
  useEffect(() => {
    if (!editor) return;

    const pluginKey = new PluginKey('emoji-enter-intercept');
    const plugin = new Plugin({
      key: pluginKey,
      props: {
        handleKeyDown(_view, event) {
          if (!emojiSuggestOpen) return false;
          if (event.key !== 'Enter') return false;
          event.preventDefault();
          event.stopPropagation();
          const filtered = filteredEmojisRef.current;
          if (!filtered.length) return true;
          const selected = filtered[selectedEmojiIndex] ?? filtered[0];
          if (selected) {
            handleEmojiInsert(selected);
          }
          return true;
        },
      },
    });

    editor.registerPlugin(plugin);
    return () => {
      editor.unregisterPlugin('emoji-enter-intercept');
    };
  }, [editor, emojiSuggestOpen, selectedEmojiIndex, handleEmojiInsert]);

  // Add code block language labels using Tiptap decorations
  useEffect(() => {
    if (!editor) return;

    const createDecorations = (state: any) => {
      const decorations: Decoration[] = [];

      state.doc.descendants((node: any, pos: number) => {
        if (node.type.name === 'codeBlock') {
          const language = node.attrs.language || 'text';

          const decoration = Decoration.widget(pos + 1, () => {
            const container = document.createElement('div');
            container.style.position = 'relative';
            container.style.width = '100%';
            container.style.height = '0';
            container.style.overflow = 'visible';

            const label = document.createElement('div');
            label.className = 'code-language-label';
            label.textContent = language;

            container.appendChild(label);
            return container;
          });

          decorations.push(decoration);
        }
        return true;
      });

      return DecorationSet.create(state.doc, decorations);
    };

    const codeLanguagePlugin = new Plugin({
      key: new PluginKey('codeLanguageLabels'),
      state: {
        init: (_, state) => createDecorations(state),
        apply: (tr, set/* , oldState */, state) => {
          // Update decorations if document changed or if any steps were applied (including attribute changes)
          if (tr.docChanged) {
            return createDecorations(state);
          }
          return set.map(tr.mapping, tr.doc);
        },
      },
      props: {
        decorations: (state): DecorationSet | null =>
          codeLanguagePlugin.getState(state) || null,
      },
    });

    editor.registerPlugin(codeLanguagePlugin);

    return () => {
      editor.unregisterPlugin('codeLanguageLabels');
    };
  }, [editor]);

  useEffect(() => {
    if (!editor) return;

    const root = editor.view.dom as HTMLElement;

    const computeAndShowPopover = () => {
      const container = editorWrapperRef.current;
      if (!container) return;

      const selectedCells = Array.from(
        root.querySelectorAll('td.selectedCell, th.selectedCell'),
      ) as HTMLElement[];

      const canMerge = !!editor?.can().chain().focus().mergeCells().run();
      const canSplit = !!editor?.can().chain().focus().splitCell().run();

      if (selectedCells.length === 0 || (!canMerge && !canSplit)) {
        setMergePopoverOpen(false);
        return;
      }

      let minTop = Number.POSITIVE_INFINITY;
      let minLeft = Number.POSITIVE_INFINITY;
      let maxRight = Number.NEGATIVE_INFINITY;
      let maxBottom = Number.NEGATIVE_INFINITY;

      for (const el of selectedCells) {
        const r = el.getBoundingClientRect();
        if (r.top < minTop) minTop = r.top;
        if (r.left < minLeft) minLeft = r.left;
        if (r.right > maxRight) maxRight = r.right;
        if (r.bottom > maxBottom) maxBottom = r.bottom;
      }

      const containerRect = container.getBoundingClientRect();
      const top = Math.round(maxBottom - containerRect.top + 4);
      const left = Math.round(maxRight - containerRect.left - 8);

      setMergePopoverPos({ top, left });
      setMergePopoverOpen(true);
    };

    const onPointerUp = () => {
      // Defer to allow selection to finalize
      setTimeout(computeAndShowPopover, 0);
    };

    root.addEventListener('pointerup', onPointerUp, { capture: true });
    root.addEventListener('mouseup', onPointerUp, { capture: true });

    const onSelectionUpdate = () => {
      const selectedCells = Array.from(
        root.querySelectorAll('td.selectedCell, th.selectedCell'),
      ) as HTMLElement[];
      if (selectedCells.length === 0) {
        setMergePopoverOpen(false);
      }
    };

    editor.on('selectionUpdate', onSelectionUpdate);

    return () => {
      root.removeEventListener('pointerup', onPointerUp, {
        capture: true,
      } as any);
      root.removeEventListener('mouseup', onPointerUp, {
        capture: true,
      } as any);
      editor.off('selectionUpdate', onSelectionUpdate);
    };
  }, [editor]);

  if (!editor) {
    return (
      <div
        className={cn(
          'border-input bg-background flex h-full flex-col rounded-md border-l border-r p-3',
          className,
        )}
      >
        <div className="border-input bg-background flex shrink-0 items-center gap-1 p-2">
          {/* Empty toolbar space */}
        </div>
        <div className="flex flex-1 items-center justify-center">
          <div className="text-muted-foreground">Loading editor...</div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        'border-input bg-background flex h-full flex-col rounded-md border-l border-r min-h-0',
        className,
      )}
    >
      <ScrollArea className="border-input bg-background sticky top-0 z-10 border-b">
        <div className="flex shrink-0 items-center gap-1 p-2 w-max">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => editor?.chain().focus().toggleBold().run()}
            disabled={!editor?.can().chain().focus().toggleBold().run()}
            className={cn(
              'h-8 w-8 p-0',
              editor?.isActive('bold') && 'bg-accent text-accent-foreground',
            )}>
            <IconBold className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => editor?.chain().focus().toggleItalic().run()}
            disabled={!editor?.can().chain().focus().toggleItalic().run()}
            className={cn(
              'h-8 w-8 p-0',
              editor?.isActive('italic') && 'bg-accent text-accent-foreground',
            )}
          >
            <IconItalic className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => editor?.chain().focus().toggleUnderline().run()}
            disabled={!editor?.can().chain().focus().toggleUnderline().run()}
            className={cn(
              'h-8 w-8 p-0',
              editor?.isActive('underline') && 'bg-accent text-accent-foreground',
            )}
          >
            <IconUnderline className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => editor?.chain().focus().toggleStrike().run()}
            disabled={!editor?.can().chain().focus().toggleStrike().run()}
            className={cn(
              'h-8 w-8 p-0',
              editor?.isActive('strike') && 'bg-accent text-accent-foreground',
            )}
          >
            <IconStrikethrough className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => editor?.chain().focus().toggleCode().run()}
            disabled={!editor?.can().chain().focus().toggleCode().run()}
            className={cn(
              'h-8 w-8 p-0',
              editor?.isActive('code') && 'bg-accent text-accent-foreground',
            )}
          >
            <IconCode className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => editor?.chain().focus().toggleCodeBlock().run()}
            disabled={!editor?.can().chain().focus().toggleCodeBlock().run()}
            className={cn(
              'h-8 w-8 p-0',
              editor?.isActive('codeBlock') && 'bg-accent text-accent-foreground',
            )}
          >
            <IconSquareCode className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              const isActive = editor?.isActive('textStyle', {
                color: '#f5d701',
              });
              if (isActive) {
                editor?.chain().focus().unsetColor().run();
              } else {
                editor?.chain().focus().setColor('#f5d701').run();
              }
            }}
            className={cn(
              'h-8 w-8 p-0',
              editor?.isActive('textStyle', { color: '#f5d701' }) &&
              'bg-accent text-accent-foreground',
            )}
          >
            <IconHighlighter className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => editor?.chain().focus().toggleSubscript().run()}
            disabled={!editor?.can().chain().focus().toggleSubscript().run()}
            className={cn(
              'h-8 w-8 p-0',
              editor?.isActive('subscript') && 'bg-accent text-accent-foreground',
            )}
          >
            <IconSubscript className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => editor?.chain().focus().toggleSuperscript().run()}
            disabled={!editor?.can().chain().focus().toggleSuperscript().run()}
            className={cn(
              'h-8 w-8 p-0',
              editor?.isActive('superscript') &&
              'bg-accent text-accent-foreground',
            )}
          >
            <IconSuperscript className="h-4 w-4" />
          </Button>
          <Dialog
            open={linkDialogOpen}
            onOpenChange={(open) => {
              if (open) {
                const existing = editor?.getAttributes('link')?.href as
                  | string
                  | undefined;
                setLinkUrl(existing ?? '');
              }
              setLinkDialogOpen(open);
            }}
          >
            <DialogTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className={cn(
                  'h-8 w-8 p-0',
                  editor?.isActive('link') && 'bg-accent text-accent-foreground',
                )}
              >
                <IconLink className="h-4 w-4" />
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Add Link</DialogTitle>
                <DialogDescription>
                  Enter the URL you want to link to.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <Input
                  placeholder="https://example.com"
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  type="url"
                  inputMode="url"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      if (isValidHttpUrl(linkUrl)) {
                        editor?.chain().focus().setLink({ href: linkUrl }).run();
                        setLinkDialogOpen(false);
                        setLinkUrl('');
                      }
                    }
                  }}
                />
              </div>
              <DialogFooter>
                {editor?.isActive('link') && (
                  <Button
                    variant="destructive"
                    onClick={() => {
                      editor?.chain().focus().unsetLink().run();
                      setLinkDialogOpen(false);
                      setLinkUrl('');
                    }}
                  >
                    Remove Link
                  </Button>
                )}
                <Button
                  variant="outline"
                  onClick={() => {
                    setLinkDialogOpen(false);
                    setLinkUrl('');
                  }}
                >
                  Cancel
                </Button>
                <Button
                  onClick={() => {
                    if (isValidHttpUrl(linkUrl)) {
                      editor?.chain().focus().setLink({ href: linkUrl }).run();
                      setLinkDialogOpen(false);
                      setLinkUrl('');
                    }
                  }}
                  disabled={!isValidHttpUrl(linkUrl)}
                >
                  Add Link
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Dialog
            open={mathDialogOpen}
            onOpenChange={(open) => {
              if (open) {
                const { state } = editor;
                const { from } = state.selection;
                const node = state.doc.nodeAt(from);
                if (
                  node &&
                  (node.type.name === 'inlineMath' ||
                    node.type.name === 'blockMath')
                ) {
                  setMathType(
                    node.type.name === 'blockMath' ? 'block' : 'inline',
                  );
                  setMathLatex(node.attrs.latex || '');
                }
              } else {
                setEditingMathPos(null);
              }
              setMathDialogOpen(open);
            }}
          >
            <DialogTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="h-8 w-8 p-0"
                onClick={() => {
                  setMathType('inline');
                  setMathLatex('');
                  setEditingMathPos(null);
                }}
              >
                <IconCalculator className="h-4 w-4" />
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>
                  {editingMathPos !== null
                    ? 'Edit Math Formula'
                    : 'Add Math Formula'}
                </DialogTitle>
                <DialogDescription>
                  Enter LaTeX code for your math formula.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Formula Type</label>
                  <div className="flex gap-2 mt-1">
                    <Button
                      variant={mathType === 'inline' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setMathType('inline')}
                    >
                      Inline
                    </Button>
                    <Button
                      variant={mathType === 'block' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setMathType('block')}
                    >
                      Block
                    </Button>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">LaTeX Code</label>
                  {mathType === 'inline' ? (
                    <Input
                      placeholder="e.g., \frac{a}{b}, x^2 + 2x + 1"
                      value={mathLatex}
                      onChange={(e) => setMathLatex(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          if (mathLatex.trim()) {
                            if (editingMathPos !== null) {
                              const node =
                                editor?.state.doc.nodeAt(editingMathPos);
                              if (node) {
                                const tr = editor.state.tr;
                                tr.delete(
                                  editingMathPos,
                                  editingMathPos + node.nodeSize,
                                );
                                const mathNode =
                                  editor.state.schema.nodes.inlineMath.create({
                                    latex: mathLatex,
                                  });
                                const spaceNode = editor.state.schema.text(' ');
                                tr.insert(editingMathPos, [mathNode, spaceNode]);
                                editor.view.dispatch(tr);
                                editor.commands.focus();
                              }
                            } else {
                              const { from } = editor.state.selection;
                              const tr = editor.state.tr;
                              const mathNode =
                                editor.state.schema.nodes.inlineMath.create({
                                  latex: mathLatex,
                                });
                              const spaceNode = editor.state.schema.text(' ');
                              tr.insert(from, [mathNode, spaceNode]);
                              editor.view.dispatch(tr);
                              editor.commands.focus();
                            }
                            setMathDialogOpen(false);
                            setMathLatex('');
                            setEditingMathPos(null);
                          }
                        }
                      }}
                    />
                  ) : (
                    <Textarea
                      placeholder="e.g., \sum_{n=1}^{\infty} \frac{1}{n^2}"
                      value={mathLatex}
                      onChange={(e) => setMathLatex(e.target.value)}
                      className="min-h-[100px] resize-none"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                          e.preventDefault();
                          if (mathLatex.trim()) {
                            if (editingMathPos !== null) {
                              const node =
                                editor?.state.doc.nodeAt(editingMathPos);
                              if (node) {
                                editor
                                  ?.chain()
                                  .focus()
                                  .deleteRange({
                                    from: editingMathPos,
                                    to: editingMathPos + node.nodeSize,
                                  })
                                  .insertBlockMath({ latex: mathLatex })
                                  .run();
                              }
                            } else {
                              editor
                                ?.chain()
                                .focus()
                                .insertBlockMath({ latex: mathLatex })
                                .run();
                            }
                            setMathDialogOpen(false);
                            setMathLatex('');
                            setEditingMathPos(null);
                          }
                        }
                      }}
                    />
                  )}
                  {mathType === 'block' && (
                    <p className="text-muted-foreground text-xs">
                      Tip: Use Ctrl+Enter (Cmd+Enter on Mac) to insert the formula
                    </p>
                  )}
                </div>
              </div>
              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => {
                    setMathDialogOpen(false);
                    setMathLatex('');
                  }}
                >
                  Cancel
                </Button>
                <Button
                  onClick={() => {
                    if (mathLatex.trim()) {
                      if (editingMathPos !== null) {
                        const node = editor?.state.doc.nodeAt(editingMathPos);
                        if (node && editor) {
                          if (mathType === 'inline') {
                            const tr = editor.state.tr;
                            tr.delete(
                              editingMathPos,
                              editingMathPos + node.nodeSize,
                            );
                            const mathNode =
                              editor.state.schema.nodes.inlineMath.create({
                                latex: mathLatex,
                              });
                            const spaceNode = editor.state.schema.text(' ');
                            tr.insert(editingMathPos, [mathNode, spaceNode]);
                            editor.view.dispatch(tr);
                            editor.commands.focus();
                          } else {
                            editor
                              .chain()
                              .focus()
                              .deleteRange({
                                from: editingMathPos,
                                to: editingMathPos + node.nodeSize,
                              })
                              .insertBlockMath({ latex: mathLatex })
                              .run();
                          }
                        }
                      } else {
                        if (mathType === 'inline' && editor) {
                          const { from } = editor.state.selection;
                          const tr = editor.state.tr;
                          const mathNode =
                            editor.state.schema.nodes.inlineMath.create({
                              latex: mathLatex,
                            });
                          const spaceNode = editor.state.schema.text(' ');
                          tr.insert(from, [mathNode, spaceNode]);
                          editor.view.dispatch(tr);
                          editor.commands.focus();
                        } else {
                          editor
                            ?.chain()
                            .focus()
                            .insertBlockMath({ latex: mathLatex })
                            .run();
                        }
                      }
                      setMathDialogOpen(false);
                      setMathLatex('');
                      setEditingMathPos(null);
                    }
                  }}
                  disabled={!mathLatex.trim()}
                >
                  {editingMathPos !== null ? 'Update Formula' : 'Insert Formula'}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Popover open={emojiPickerOpen} onOpenChange={setEmojiPickerOpen}>
            <PopoverTrigger asChild>
              <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                <span className="text-base">😀</span>
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-80 p-0" align="start">
              <div className="border-b p-3">
                <Input
                  placeholder="Search emojis..."
                  value={emojiSearch}
                  onChange={(e) => setEmojiSearch(e.target.value)}
                  className="h-8"
                />
              </div>
              <ScrollArea className="h-64">
                <div className="grid grid-cols-8 gap-1 p-2">
                  {availableEmojis
                    .filter((emoji) => {
                      if (!emojiSearch) return true;
                      const search = emojiSearch.toLowerCase();
                      return (
                        emoji.name.toLowerCase().includes(search) ||
                        emoji.shortcodes.some((code) =>
                          code.toLowerCase().includes(search),
                        ) ||
                        emoji.tags?.some((tag) =>
                          tag.toLowerCase().includes(search),
                        )
                      );
                    })
                    .map((emoji) => (
                      <button
                        key={emoji.name}
                        className="hover:bg-accent flex h-8 w-8 items-center justify-center rounded text-lg transition-colors"
                        onClick={() => {
                          if (emoji.emoji) {
                            editor
                              ?.chain()
                              .focus()
                              .insertContent(emoji.emoji + ' ')
                              .run();
                            setEmojiPickerOpen(false);
                            setEmojiSearch('');
                          }
                        }}
                        title={`:${emoji.shortcodes[0]}:`}
                        type="button"
                      >
                        {emoji.emoji}
                      </button>
                    ))}
                </div>
              </ScrollArea>
            </PopoverContent>
          </Popover>

          <div className="bg-border mx-1 h-6 w-px" />

          <Button
            variant="ghost"
            size="sm"
            onClick={() => editor?.chain().focus().setParagraph().run()}
            className={cn(
              'h-8 w-8 p-0',
              editor?.isActive('paragraph') && 'bg-accent text-accent-foreground',
            )}
          >
            <IconPilcrow className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              editor?.chain().focus().toggleHeading({ level: 1 }).run()
            }
            className={cn(
              'h-8 w-8 p-0',
              editor?.isActive('heading', { level: 1 }) &&
              'bg-accent text-accent-foreground',
            )}
          >
            <IconHeading1 className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              editor?.chain().focus().toggleHeading({ level: 2 }).run()
            }
            className={cn(
              'h-8 w-8 p-0',
              editor?.isActive('heading', { level: 2 }) &&
              'bg-accent text-accent-foreground',
            )}
          >
            <IconHeading2 className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              editor?.chain().focus().toggleHeading({ level: 3 }).run()
            }
            className={cn(
              'h-8 w-8 p-0',
              editor?.isActive('heading', { level: 3 }) &&
              'bg-accent text-accent-foreground',
            )}
          >
            <IconHeading3 className="h-4 w-4" />
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              editor?.chain().focus().clearNodes().unsetAllMarks().run()
            }
            className="h-8 w-8 p-0"
          >
            <IconRemoveFormatting className="h-4 w-4" />
          </Button>

          <div className="bg-border mx-1 h-6 w-px" />

          <Button
            variant="ghost"
            size="sm"
            onClick={() => editor?.chain().focus().toggleBulletList().run()}
            className={cn(
              'h-8 w-8 p-0',
              editor?.isActive('bulletList') &&
              'bg-accent text-accent-foreground',
            )}
          >
            <IconList className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => editor?.chain().focus().toggleOrderedList().run()}
            className={cn(
              'h-8 w-8 p-0',
              editor?.isActive('orderedList') &&
              'bg-accent text-accent-foreground',
            )}
          >
            <IconListOrdered className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => editor?.chain().focus().toggleTaskList().run()}
            className={cn(
              'h-8 w-8 p-0',
              editor?.isActive('taskList') && 'bg-accent text-accent-foreground',
            )}
          >
            <IconCheckSquare className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => editor?.chain().focus().toggleBlockquote().run()}
            className={cn(
              'h-8 w-8 p-0',
              editor?.isActive('blockquote') &&
              'bg-accent text-accent-foreground',
            )}
          >
            <IconQuote className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => editor?.chain().focus().setHorizontalRule().run()}
            className="h-8 w-8 p-0"
          >
            <IconMinus className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              if (editor?.isActive('details')) {
                editor?.chain().focus().unsetDetails().run();
              } else {
                editor?.chain().focus().setDetails().run();
              }
            }}
            className={cn(
              'h-8 w-8 p-0',
              editor?.isActive('details') && 'bg-accent text-accent-foreground',
            )}
          >
            <IconChevronRight className="h-4 w-4" />
          </Button>

          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className={cn(
                  'h-8 w-8 p-0',
                  editor?.isActive('table') && 'bg-accent text-accent-foreground',
                )}
              >
                <IconTable className="h-4 w-4" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-64 p-2" align="start">
              <div className="space-y-2">
                {!editor?.isActive('table') ? (
                  <>
                    <div className="mb-2 text-sm font-medium">Insert Table</div>
                    <div className="space-y-2">
                      <div className="flex gap-2">
                        <div className="flex-1">
                          <label className="text-muted-foreground text-xs">
                            Rows
                          </label>
                          <Input
                            type="number"
                            min="1"
                            max="20"
                            value={tableRows}
                            onChange={(e) =>
                              setTableRows(
                                Math.max(
                                  1,
                                  Math.min(20, parseInt(e.target.value) || 1),
                                ),
                              )
                            }
                            className="h-8"
                          />
                        </div>
                        <div className="flex-1">
                          <label className="text-muted-foreground text-xs">
                            Columns
                          </label>
                          <Input
                            type="number"
                            min="1"
                            max="20"
                            value={tableCols}
                            onChange={(e) =>
                              setTableCols(
                                Math.max(
                                  1,
                                  Math.min(20, parseInt(e.target.value) || 1),
                                ),
                              )
                            }
                            className="h-8"
                          />
                        </div>
                      </div>
                      <Button
                        variant="default"
                        size="sm"
                        className="w-full"
                        onClick={() => {
                          editor
                            ?.chain()
                            .focus()
                            .insertTable({
                              rows: tableRows,
                              cols: tableCols,
                              withHeaderRow: true,
                            })
                            .run();
                        }}
                        disabled={tableRows < 1 || tableCols < 1}
                      >
                        <IconPlus className="mr-2 h-4 w-4" />
                        Insert Table
                      </Button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="mb-2 text-sm font-medium">Table Options</div>
                    <div className="grid grid-cols-2 gap-1">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          editor?.chain().focus().addColumnBefore().run()
                        }
                      >
                        <IconColumns className="mr-1 h-4 w-4" />
                        Col Before
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          editor?.chain().focus().addColumnAfter().run()
                        }
                      >
                        <IconColumns className="mr-1 h-4 w-4" />
                        Col After
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          editor?.chain().focus().addRowBefore().run()
                        }
                      >
                        <IconRows className="mr-1 h-4 w-4" />
                        Row Before
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          editor?.chain().focus().addRowAfter().run()
                        }
                      >
                        <IconRows className="mr-1 h-4 w-4" />
                        Row After
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          editor?.chain().focus().deleteColumn().run()
                        }
                      >
                        <IconTrash className="mr-1 h-4 w-4" />
                        Del Col
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => editor?.chain().focus().deleteRow().run()}
                      >
                        <IconTrash className="mr-1 h-4 w-4" />
                        Del Row
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          editor?.chain().focus().toggleHeaderRow().run()
                        }
                        className="col-span-2"
                      >
                        <IconTableProperties className="mr-1 h-4 w-4" />
                        Toggle Header Row
                      </Button>
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            size="sm"
                            className="col-span-2"
                          >
                            <IconTableProperties className="mr-1 h-4 w-4" />
                            Merge
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-56 p-2" align="start">
                          <div className="flex flex-col gap-1">
                            <Button
                              variant="default"
                              size="sm"
                              onClick={() =>
                                editor?.chain().focus().mergeCells().run()
                              }
                              disabled={
                                !editor?.can().chain().focus().mergeCells().run()
                              }
                            >
                              Merge selected cells
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                editor?.chain().focus().splitCell().run()
                              }
                              disabled={
                                !editor?.can().chain().focus().splitCell().run()
                              }
                            >
                              Split cell
                            </Button>
                          </div>
                        </PopoverContent>
                      </Popover>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() =>
                          editor?.chain().focus().deleteTable().run()
                        }
                        className="col-span-2"
                      >
                        <IconTrash className="mr-1 h-4 w-4" />
                        Delete Table
                      </Button>
                    </div>
                  </>
                )}
              </div>
            </PopoverContent>
          </Popover>

          <Dialog
            open={youtubeDialogOpen}
            onOpenChange={(open) => {
              if (open) {
                setYoutubeUrl('');
              }
              setYoutubeDialogOpen(open);
            }}
          >
            <DialogTrigger asChild>
              <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                <IconYoutube className="h-4 w-4" />
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Embed YouTube Video</DialogTitle>
                <DialogDescription>
                  Enter the URL of the YouTube video you want to embed.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <Input
                  placeholder="https://www.youtube.com/watch?v=..."
                  value={youtubeUrl}
                  onChange={(e) => setYoutubeUrl(e.target.value)}
                  type="url"
                  inputMode="url"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      if (youtubeUrl.trim() && isValidYoutubeUrl(youtubeUrl)) {
                        const nocookieUrl = convertToNocookieUrl(youtubeUrl);
                        editor
                          ?.chain()
                          .focus()
                          .setYoutubeVideo({
                            src: nocookieUrl,
                          })
                          .run();
                        setYoutubeDialogOpen(false);
                        setYoutubeUrl('');
                      }
                    }
                  }}
                />
              </div>
              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => {
                    setYoutubeDialogOpen(false);
                    setYoutubeUrl('');
                  }}
                >
                  Cancel
                </Button>
                <Button
                  onClick={() => {
                    if (youtubeUrl.trim() && isValidYoutubeUrl(youtubeUrl)) {
                      const nocookieUrl = convertToNocookieUrl(youtubeUrl);
                      editor
                        ?.chain()
                        .focus()
                        .setYoutubeVideo({
                          src: nocookieUrl,
                        })
                        .run();
                      setYoutubeDialogOpen(false);
                      setYoutubeUrl('');
                    }
                  }}
                  disabled={!youtubeUrl.trim() || !isValidYoutubeUrl(youtubeUrl)}
                >
                  Embed Video
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <div className="bg-border mx-1 h-6 w-px" />

          <Button
            variant="ghost"
            size="sm"
            onClick={() => editor?.chain().focus().undo().run()}
            disabled={!editor?.can().chain().focus().undo().run()}
            className="h-8 w-8 p-0"
          >
            <IconUndo className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => editor?.chain().focus().redo().run()}
            disabled={!editor?.can().chain().focus().redo().run()}
            className="h-8 w-8 p-0"
          >
            <IconRedo className="h-4 w-4" />
          </Button>
          <div className="bg-border mx-1 h-6 w-px" />
          <div className="ml-auto flex items-center gap-2">
            {typeof maxLength === 'number' && (
              <div className="text-xs tabular-nums">
                {(() => {
                  const cls =
                    charCount >= (maxLength || 0)
                      ? 'text-destructive'
                      : charCount >= Math.floor((maxLength || 0) * 0.5)
                        ? 'text-orange-400'
                        : 'text-muted-foreground';
                  return (
                    <span className={cn(cls)}>
                      {charCount}/{maxLength}
                    </span>
                  );
                })()}
              </div>
            )}
            <Button
              variant="ghost"
              size="sm"
              aria-label="Close editor"
              className="h-8 w-8 p-0"
              onClick={() => onClose?.()}
            >
              <IconX className="h-4 w-4" />
            </Button>
          </div>
        </div>
        <ScrollBar orientation="horizontal" />
      </ScrollArea>

      <ScrollArea className="flex-1 min-h-0">
        <div
          className={cn(
            'relative p-3 focus-within:outline-none',
            disabled && 'cursor-not-allowed opacity-50',
          )}
          ref={editorWrapperRef}
          onClick={(e) => {
            if (editor && !disabled) {
              const target = e.target as HTMLElement;
              if (target.matches('input[type="checkbox"]')) {
                return;
              }
              e.preventDefault();
              editor.commands.focus();
            }
          }}
        >
          <EditorContent editor={editor} id={id} />

          {/* Auto-merge popover anchored to the selection bounds */}
          <Popover open={mergePopoverOpen} onOpenChange={setMergePopoverOpen}>
            <PopoverAnchor asChild>
              <div
                style={{
                  position: 'absolute',
                  top: `${mergePopoverPos.top}px`,
                  left: `${mergePopoverPos.left}px`,
                  width: 1,
                  height: 1,
                }}
              />
            </PopoverAnchor>
            <PopoverContent className="w-56 p-2" align="start">
              <div className="flex flex-col gap-1">
                <Button
                  variant="default"
                  size="sm"
                  onClick={() => {
                    editor?.chain().focus().mergeCells().run();
                    setMergePopoverOpen(false);
                  }}
                  disabled={!editor?.can().chain().focus().mergeCells().run()}
                >
                  Merge selected cells
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    editor?.chain().focus().splitCell().run();
                    setMergePopoverOpen(false);
                  }}
                  disabled={!editor?.can().chain().focus().splitCell().run()}
                >
                  Split cell
                </Button>
              </div>
            </PopoverContent>
          </Popover>
        </div>
      </ScrollArea>

      {emojiSuggestOpen &&
        (() => {
          const filteredEmojis = availableEmojis
            .filter((emoji) => {
              if (!emojiQuery) return true;
              const search = emojiQuery.toLowerCase();
              return (
                emoji.name.toLowerCase().includes(search) ||
                emoji.shortcodes.some((code) =>
                  code.toLowerCase().includes(search),
                ) ||
                emoji.tags?.some((tag) => tag.toLowerCase().includes(search))
              );
            })
            .slice(0, 80);

          filteredEmojisRef.current = filteredEmojis;

          return (
            <div
              className="bg-popover text-popover-foreground fixed z-50 w-80 overflow-hidden rounded-md border shadow-md"
              style={{
                top: `${emojiPosition.top}px`,
                left: `${emojiPosition.left}px`,
              }}
            >
              <ScrollArea className="h-64">
                <div className="grid grid-cols-8 gap-1 p-2">
                  {filteredEmojis.map((emoji, index) => (
                    <button
                      key={emoji.name}
                      className={cn(
                        'hover:bg-accent flex h-8 w-8 items-center justify-center rounded text-lg transition-colors',
                        index === selectedEmojiIndex && 'bg-accent',
                      )}
                      onClick={() => handleEmojiInsert(emoji)}
                      title={`:${emoji.shortcodes[0]}:`}
                      type="button"
                    >
                      {emoji.emoji}
                    </button>
                  ))}
                </div>
              </ScrollArea>
            </div>
          );
        })()}
    </div>
  );
}
