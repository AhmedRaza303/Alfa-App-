import React, { useState, useRef, useMemo, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import {
  Send,
  Layers,
  UserCheck,
  Users,
  ImagePlus,
  X,
  Smile,
  Search,
  Check,
  RotateCcw,
  Sparkles,
  ShieldAlert,
  ChevronDown,
  Info,
  Clock,
  Eye,
  CheckCircle2,
  AlertCircle,
  Pencil,
  FileText,
  Radio,
  ArrowRight,
  MessageSquare,
  Video,
  CalendarDays,
  CalendarClock
} from 'lucide-react';
import { ContentCategory } from '../../types';
import { L } from '../../utils/ui';
import { useShellLayout } from '../../context/ShellLayoutContext';
import {
  FLYER_MAX_IMAGES,
  PERSONALIZED_MAX_IMAGES,
  PERSONALIZED_MAX_VIDEOS
} from '../../utils/mediaStorage';

/** Local datetime-local value, default +1 hour from now (rounded to next 5 min). */
function defaultScheduleLocalValue(): string {
  const d = new Date(Date.now() + 60 * 60 * 1000);
  d.setMinutes(Math.ceil(d.getMinutes() / 5) * 5, 0, 0);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function localInputToIso(localValue: string): string {
  const d = new Date(localValue);
  return Number.isNaN(d.getTime()) ? '' : d.toISOString();
}

// Common business and marketing emojis
const MARKETING_EMOJIS = [
  '🚀', '📢', '🎯', '🔥', '✨', '💼', '📈', '💡', '📅', '🏷️',
  '📦', '👏', '👍', '🎉', '⭐', '💰', '📊', '⚡', '📝', '📣',
  '🤝', '🏆', '🕒', '🎨', '💬', '🔔', '📌', '🌟', '💯', '📱',
  '🌐', '🛍️', '💎', '⏳', '✅', '❤️'
];

export const BulkContentSenderView: React.FC = () => {
  const {
    currentUser,
    conversations,
    sendBulkMessage,
    scheduleBulkSend,
    upcomingScheduledCount,
    setActiveTab,
    showToast,
    language
  } = useApp();
  const ui = L(language);
  const { isExpandedShell } = useShellLayout();

  // Core Form State (hooks before any early return)
  const [contentType, setContentType] = useState<ContentCategory>('flyer');
  const [isAllMarketers, setIsAllMarketers] = useState<boolean>(true);
  const [selectedConversationIds, setSelectedConversationIds] = useState<string[]>([]);
  const [dropdownOpen, setDropdownOpen] = useState<boolean>(false);
  const [marketerSearch, setMarketerSearch] = useState<string>('');

  const [title, setTitle] = useState<string>('');
  const [messageText, setMessageText] = useState<string>('');
  const [showEmojiPicker, setShowEmojiPicker] = useState<boolean>(false);

  const [attachedImages, setAttachedImages] = useState<string[]>([]);
  const [attachedVideos, setAttachedVideos] = useState<string[]>([]);
  const [attachError, setAttachError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState<boolean>(false);
  const [scheduleAt, setScheduleAt] = useState<string>(() => defaultScheduleLocalValue());
  const [showSchedulePanel, setShowSchedulePanel] = useState<boolean>(false);

  // Phone-shell tab switcher: composer | preview (tablet shows both)
  const [mobileTab, setMobileTab] = useState<'composer' | 'preview'>('composer');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const emojiPickerRef = useRef<HTMLDivElement>(null);

  // Eligible marketers list derived directly from project conversations
  const marketerList = useMemo(() => {
    return conversations.map((c) => ({
      conversationId: c.id,
      marketerId: c.senderId,
      name: c.senderName,
      avatar: c.senderAvatar,
      role: c.senderRole || 'Marketer',
      company: c.senderCompany || 'Marketing Agency',
      isOnline: c.isOnline
    }));
  }, [conversations]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
      if (emojiPickerRef.current && !emojiPickerRef.current.contains(e.target as Node)) {
        setShowEmojiPicker(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Filtered marketers for search in dropdown
  const filteredMarketers = useMemo(() => {
    if (!marketerSearch.trim()) return marketerList;
    const q = marketerSearch.toLowerCase().trim();
    return marketerList.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.role.toLowerCase().includes(q) ||
        m.company.toLowerCase().includes(q)
    );
  }, [marketerList, marketerSearch]);

  // Recipient resolution
  const resolvedRecipients = useMemo(() => {
    if (isAllMarketers) {
      return marketerList;
    }
    return marketerList.filter((m) => selectedConversationIds.includes(m.conversationId));
  }, [isAllMarketers, selectedConversationIds, marketerList]);

  // Dropdown selection handlers
  const handleSelectAll = () => {
    setIsAllMarketers(true);
    setSelectedConversationIds([]);
  };

  const handleClearSelection = () => {
    setIsAllMarketers(false);
    setSelectedConversationIds([]);
  };

  const handleToggleMarketer = (convId: string) => {
    if (isAllMarketers) {
      // Switching from All Marketers to specific marketer
      setIsAllMarketers(false);
      setSelectedConversationIds([convId]);
    } else {
      setSelectedConversationIds((prev) => {
        if (prev.includes(convId)) {
          return prev.filter((id) => id !== convId);
        } else {
          const next = [...prev, convId];
          // If all individual marketers are selected, switch back to All Marketers mode
          if (next.length === marketerList.length) {
            setIsAllMarketers(true);
            return [];
          }
          return next;
        }
      });
    }
  };

  const handleRemoveChip = (convId: string) => {
    if (isAllMarketers) {
      // Switch to specific selection excluding this marketer
      setIsAllMarketers(false);
      setSelectedConversationIds(
        marketerList.filter((m) => m.conversationId !== convId).map((m) => m.conversationId)
      );
    } else {
      setSelectedConversationIds((prev) => prev.filter((id) => id !== convId));
    }
  };

  // Insert emoji at cursor position
  const handleInsertEmoji = (emoji: string) => {
    if (!textareaRef.current) {
      setMessageText((prev) => prev + emoji);
      setShowEmojiPicker(false);
      return;
    }

    const start = textareaRef.current.selectionStart || 0;
    const end = textareaRef.current.selectionEnd || 0;
    const nextText =
      messageText.substring(0, start) + emoji + messageText.substring(end);
    setMessageText(nextText);

    setTimeout(() => {
      if (textareaRef.current) {
        textareaRef.current.focus();
        textareaRef.current.setSelectionRange(start + emoji.length, start + emoji.length);
      }
    }, 10);
    setShowEmojiPicker(false);
  };

  const maxImages =
    contentType === 'personalized' ? PERSONALIZED_MAX_IMAGES : FLYER_MAX_IMAGES;

  // Image attachment handler (object URLs — avoids localStorage quota)
  const handleFileAttach = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setAttachError(null);

    const fileList = Array.from(files);
    if (attachedImages.length + fileList.length > maxImages) {
      setAttachError(`Maximum ${maxImages} image attachments allowed.`);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    const objectUrls: string[] = [];
    for (const file of fileList) {
      if (!file.type.startsWith('image/')) {
        setAttachError('Only image formats (JPEG, PNG, WebP) are supported.');
        if (fileInputRef.current) fileInputRef.current.value = '';
        return;
      }
      if (file.size > 8 * 1024 * 1024) {
        setAttachError('Each image must be under 8MB.');
        if (fileInputRef.current) fileInputRef.current.value = '';
        return;
      }
      objectUrls.push(URL.createObjectURL(file));
    }

    setAttachedImages((prev) => [...prev, ...objectUrls].slice(0, maxImages));
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleRemoveImage = (index: number) => {
    setAttachedImages((prev) => {
      const removed = prev[index];
      if (removed?.startsWith('blob:')) URL.revokeObjectURL(removed);
      return prev.filter((_, idx) => idx !== index);
    });
    setAttachError(null);
  };

  const handleVideoAttach = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setAttachError(null);

    const fileList = Array.from(files);
    if (attachedVideos.length + fileList.length > PERSONALIZED_MAX_VIDEOS) {
      setAttachError(`Maximum ${PERSONALIZED_MAX_VIDEOS} videos allowed for Personalized.`);
      if (videoInputRef.current) videoInputRef.current.value = '';
      return;
    }

    const objectUrls: string[] = [];
    for (const file of fileList) {
      if (!file.type.startsWith('video/')) {
        setAttachError('Only video files (MP4, WebM) are supported for Personalized.');
        if (videoInputRef.current) videoInputRef.current.value = '';
        return;
      }
      if (file.size > 25 * 1024 * 1024) {
        setAttachError('Each video must be under 25MB.');
        if (videoInputRef.current) videoInputRef.current.value = '';
        return;
      }
      objectUrls.push(URL.createObjectURL(file));
    }

    setAttachedVideos((prev) =>
      [...prev, ...objectUrls].slice(0, PERSONALIZED_MAX_VIDEOS)
    );
    if (videoInputRef.current) videoInputRef.current.value = '';
  };

  const handleRemoveVideo = (index: number) => {
    setAttachedVideos((prev) => {
      const removed = prev[index];
      if (removed?.startsWith('blob:')) URL.revokeObjectURL(removed);
      return prev.filter((_, idx) => idx !== index);
    });
    setAttachError(null);
  };

  // Validation
  const hasContent = Boolean(
    title.trim() ||
      messageText.trim() ||
      attachedImages.length > 0 ||
      attachedVideos.length > 0
  );
  const hasRecipients = resolvedRecipients.length > 0;
  const canSend = hasContent && hasRecipients && !isSending;

  const recipientLabel = isAllMarketers
    ? `All marketers (${marketerList.length})`
    : resolvedRecipients.length === 1
      ? resolvedRecipients[0]?.name || '1 marketer'
      : `${resolvedRecipients.length} marketers`;

  const clearComposeForm = () => {
    attachedImages.forEach((img) => {
      if (img.startsWith('blob:')) URL.revokeObjectURL(img);
    });
    attachedVideos.forEach((vid) => {
      if (vid.startsWith('blob:')) URL.revokeObjectURL(vid);
    });
    setTitle('');
    setMessageText('');
    setAttachedImages([]);
    setAttachedVideos([]);
    setAttachError(null);
    setIsAllMarketers(true);
    setSelectedConversationIds([]);
    setScheduleAt(defaultScheduleLocalValue());
    setShowSchedulePanel(false);
    setMobileTab('composer');
  };

  // Reset draft
  const handleClearDraft = () => {
    clearComposeForm();
    showToast('Draft cleared', 'info');
  };

  // Send content handler
  const handleSend = () => {
    if (!canSend) return;
    setIsSending(true);

    const recipientIds = isAllMarketers
      ? ['all']
      : selectedConversationIds;

    const result = sendBulkMessage({
      category: contentType,
      title: title.trim(),
      text: messageText.trim(),
      images: attachedImages,
      videos: contentType === 'personalized' ? attachedVideos : undefined,
      recipientConversationIds: recipientIds
    });

    if (result.success) {
      clearComposeForm();
    }

    setIsSending(false);
  };

  const handleSchedule = () => {
    if (!canSend) return;
    const iso = localInputToIso(scheduleAt);
    if (!iso) {
      showToast('Pick a valid date and time', 'error');
      return;
    }

    const result = scheduleBulkSend({
      category: contentType,
      title: title.trim(),
      text: messageText.trim(),
      images: attachedImages,
      videos: contentType === 'personalized' ? attachedVideos : undefined,
      recipientConversationIds: isAllMarketers ? ['all'] : selectedConversationIds,
      recipientLabel,
      scheduledFor: iso
    });

    if (result.success) {
      clearComposeForm();
      setActiveTab('content_calendar');
    } else if (result.message) {
      showToast(result.message, 'error');
    }
  };

  // Effective preview title and recipient label
  const previewTitle =
    title.trim() ||
    (contentType === 'flyer'
      ? 'Weekly Campaign Creatives'
      : contentType === 'personalized'
        ? 'Personalized Deliverable'
        : 'Normal Message');

  // Role Protection: Only Admin may access this page
  if (currentUser?.role !== 'Admin') {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center bg-slate-50">
        <div className="w-14 h-14 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600 mb-3 shadow-xs">
          <ShieldAlert className="w-7 h-7" />
        </div>
        <h2 className="text-base font-bold text-slate-800 mb-1">Access Restricted</h2>
        <p className="text-xs text-slate-500 max-w-xs mb-4">
          Only authorized Alfa Operations administrators have permission to access the Bulk Content Sender.
        </p>
        <button
          type="button"
          onClick={() => setActiveTab('conversations')}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer"
        >
          Return to Conversations
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full min-h-0 bg-slate-50 overflow-y-auto">
      <div
        className={`w-full mx-auto p-3 space-y-3 ${
          isExpandedShell ? 'max-w-4xl p-4 space-y-4' : 'max-w-md'
        }`}
      >
        {/* Compact toolbar (shell Header already shows page title) */}
        <header className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 flex-wrap min-w-0">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <Users className="w-3 h-3" />
                <span>{marketerList.length} Marketers</span>
              </span>
              {isExpandedShell && (
                <span className="text-[10px] text-slate-400 font-medium inline-flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-amber-500" />
                  Cross-Marketer Distribution
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab('content_calendar')}
                className="relative text-[11px] font-semibold text-slate-700 hover:text-blue-700 bg-slate-50 hover:bg-blue-50 border border-slate-200 hover:border-blue-200 px-2.5 py-1.5 rounded-xl transition-colors cursor-pointer flex items-center gap-1"
                title="Content Calendar"
              >
                <CalendarDays className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Calendar</span>
                {upcomingScheduledCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-amber-500 text-white text-[9px] font-bold flex items-center justify-center">
                    {upcomingScheduledCount > 9 ? '9+' : upcomingScheduledCount}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('conversations')}
                className="text-[11px] font-semibold text-blue-600 hover:text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-1.5 rounded-xl transition-colors cursor-pointer flex items-center gap-1"
              >
                <span>Conversations</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Phone shell: Compose / Preview tabs (same pattern as other screens) */}
          {!isExpandedShell && (
            <div className="mt-2.5 pt-2.5 border-t border-slate-100 flex items-center gap-1">
              <button
                type="button"
                onClick={() => setMobileTab('composer')}
                className={`flex-1 py-1.5 rounded-xl text-xs font-bold transition-all text-center cursor-pointer ${
                  mobileTab === 'composer'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                Compose
              </button>
              <button
                type="button"
                onClick={() => setMobileTab('preview')}
                className={`flex-1 py-1.5 rounded-xl text-xs font-bold transition-all text-center cursor-pointer flex items-center justify-center gap-1.5 ${
                  mobileTab === 'preview'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>{ui.preview}</span>
                {hasContent && <span className="w-2 h-2 rounded-full bg-emerald-500" />}
              </button>
            </div>
          )}
        </header>

        <div
          className={`grid gap-3 items-start ${
            isExpandedShell ? 'grid-cols-12 gap-4' : 'grid-cols-1'
          }`}
        >
          <div
            className={`space-y-3 ${
              isExpandedShell ? 'col-span-7 space-y-4' : ''
            } ${
              isExpandedShell || mobileTab === 'composer' ? 'block' : 'hidden'
            }`}
          >
            {/* Step 1: Content Category Selector */}
            <section className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-700 text-xs font-extrabold flex items-center justify-center shrink-0">
                    1
                  </span>
                  <label className="text-xs font-bold text-slate-800 uppercase tracking-wider truncate">
                    Content Type <span className="text-rose-500">*</span>
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    {
                      key: 'flyer' as const,
                      label: 'Flyer',
                      Icon: Layers,
                      active: 'border-blue-500 bg-blue-50 ring-1 ring-blue-400/30',
                      iconBox: 'bg-blue-600',
                      check: 'border-blue-600 bg-blue-600'
                    },
                    {
                      key: 'personalized' as const,
                      label: 'Personalized',
                      Icon: UserCheck,
                      active: 'border-purple-500 bg-purple-50 ring-1 ring-purple-400/30',
                      iconBox: 'bg-purple-600',
                      check: 'border-purple-600 bg-purple-600'
                    },
                    {
                      key: 'normal' as const,
                      label: 'Normal',
                      Icon: MessageSquare,
                      active: 'border-slate-500 bg-slate-50 ring-1 ring-slate-400/30',
                      iconBox: 'bg-slate-600',
                      check: 'border-slate-600 bg-slate-600'
                    }
                  ] as const
                ).map((opt) => {
                  const selected = contentType === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => {
                        setContentType(opt.key);
                        if (opt.key !== 'personalized') {
                          setAttachedVideos((prev) => {
                            prev.forEach((v) => {
                              if (v.startsWith('blob:')) URL.revokeObjectURL(v);
                            });
                            return [];
                          });
                          setAttachedImages((prev) => {
                            if (prev.length <= FLYER_MAX_IMAGES) return prev;
                            prev.slice(FLYER_MAX_IMAGES).forEach((img) => {
                              if (img.startsWith('blob:')) URL.revokeObjectURL(img);
                            });
                            return prev.slice(0, FLYER_MAX_IMAGES);
                          });
                        }
                      }}
                      className={`p-2.5 rounded-xl border-2 transition-all cursor-pointer flex flex-col items-center gap-1.5 text-center ${
                        selected
                          ? opt.active
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center text-white ${opt.iconBox}`}
                      >
                        <opt.Icon className="w-4 h-4" />
                      </div>
                      <span className="text-[11px] font-bold text-slate-800 leading-tight">
                        {opt.label}
                      </span>
                      <div
                        className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                          selected ? `${opt.check} text-white` : 'border-slate-300 bg-white'
                        }`}
                      >
                        {selected && <Check className="w-2 h-2 stroke-[3]" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Step 2: Marketer Recipient Dropdown with Multi-Selection */}
            <section className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-700 text-xs font-extrabold flex items-center justify-center">
                    2
                  </span>
                  <label className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                    Send To (Recipients) <span className="text-rose-500">*</span>
                  </label>
                </div>
                <div className="flex items-center gap-2 select-none">
                  <button
                    type="button"
                    onClick={handleSelectAll}
                    className={`text-[11px] font-bold transition-colors cursor-pointer ${
                      isAllMarketers ? 'text-blue-700' : 'text-slate-500 hover:text-blue-600'
                    }`}
                  >
                    Select All
                  </button>
                  <span className="text-slate-300">•</span>
                  <button
                    type="button"
                    onClick={handleClearSelection}
                    className="text-[11px] font-medium text-slate-500 hover:text-rose-600 transition-colors cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
              </div>

              {/* Recipient Dropdown trigger */}
              <div className="relative" ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() => setDropdownOpen(!dropdownOpen)}
                  className="w-full flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-slate-50/80 hover:bg-slate-100/70 text-left transition-colors cursor-pointer text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Users className="w-4 h-4 text-blue-600 shrink-0" />
                    <span className="font-semibold text-slate-800 truncate">
                      {isAllMarketers
                        ? `All Marketers (${marketerList.length} active team members)`
                        : resolvedRecipients.length === 0
                        ? 'Select specific marketers...'
                        : `${resolvedRecipients.length} marketer${resolvedRecipients.length > 1 ? 's' : ''} selected`}
                    </span>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-400 transition-transform duration-200 shrink-0 ${
                      dropdownOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {/* Dropdown Menu Popover */}
                {dropdownOpen && (
                  <div className="absolute top-full left-0 right-0 mt-1.5 z-40 bg-white rounded-xl shadow-xl border border-slate-200/90 py-2 text-xs overflow-hidden animate-in fade-in-50 zoom-in-95">
                    {/* Search inside dropdown */}
                    <div className="px-3 pb-2 border-b border-slate-100">
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={marketerSearch}
                          onChange={(e) => setMarketerSearch(e.target.value)}
                          placeholder="Search marketer by name or role..."
                          className="w-full pl-8 pr-2.5 py-1.5 bg-slate-100 rounded-lg text-xs text-slate-800 placeholder-slate-400 outline-none focus:bg-white focus:ring-1 focus:ring-blue-400"
                        />
                      </div>
                    </div>

                    {/* Option 1: All Marketers */}
                    <div className="p-1 border-b border-slate-100">
                      <div
                        onClick={handleSelectAll}
                        className={`flex items-center justify-between p-2 rounded-lg cursor-pointer transition-colors ${
                          isAllMarketers
                            ? 'bg-blue-50 text-blue-800 font-bold'
                            : 'hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg bg-blue-100 flex items-center justify-center text-blue-700">
                            <Users className="w-3.5 h-3.5" />
                          </div>
                          <div>
                            <span className="font-bold block">All Marketers</span>
                            <span className="text-[10px] text-slate-400 block font-normal">
                              Broadcast to all {marketerList.length} marketers
                            </span>
                          </div>
                        </div>
                        <div
                          className={`w-4 h-4 rounded-md border flex items-center justify-center ${
                            isAllMarketers
                              ? 'border-blue-600 bg-blue-600 text-white'
                              : 'border-slate-300 bg-white'
                          }`}
                        >
                          {isAllMarketers && <Check className="w-3 h-3 stroke-[3]" />}
                        </div>
                      </div>
                    </div>

                    {/* Individual Marketers List */}
                    <div className="max-h-56 overflow-y-auto p-1 divide-y divide-slate-50">
                      {filteredMarketers.length === 0 ? (
                        <div className="p-3 text-center text-slate-400 text-xs">
                          No marketers found matching "{marketerSearch}".
                        </div>
                      ) : (
                        filteredMarketers.map((m) => {
                          const isSelected =
                            isAllMarketers || selectedConversationIds.includes(m.conversationId);
                          return (
                            <div
                              key={m.conversationId}
                              onClick={() => handleToggleMarketer(m.conversationId)}
                              className={`flex items-center justify-between p-2 rounded-lg cursor-pointer transition-colors ${
                                isSelected && !isAllMarketers
                                  ? 'bg-purple-50 text-purple-900 font-semibold'
                                  : 'hover:bg-slate-50 text-slate-700'
                              }`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <div className="relative shrink-0">
                                  <img
                                    src={m.avatar}
                                    alt={m.name}
                                    className="w-7 h-7 rounded-full object-cover border border-slate-200"
                                    referrerPolicy="no-referrer"
                                  />
                                  {m.isOnline && (
                                    <span className="absolute bottom-0 right-0 w-2 h-2 bg-emerald-500 rounded-full border border-white" />
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <span className="font-bold block truncate">{m.name}</span>
                                  <span className="text-[10px] text-slate-400 block truncate">
                                    {m.role} • {m.company}
                                  </span>
                                </div>
                              </div>
                              <div
                                className={`w-4 h-4 rounded-md border flex items-center justify-center shrink-0 ml-2 ${
                                  isSelected
                                    ? isAllMarketers
                                      ? 'border-blue-600 bg-blue-600 text-white'
                                      : 'border-purple-600 bg-purple-600 text-white'
                                    : 'border-slate-300 bg-white'
                                }`}
                              >
                                {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Selected Recipients Display */}
              {isAllMarketers ? (
                <div className="flex items-center gap-2.5 p-3 rounded-xl bg-blue-50/80 border border-blue-200/80 text-xs text-blue-900">
                  <div className="w-7 h-7 rounded-lg bg-blue-100 flex items-center justify-center text-blue-700 shrink-0">
                    <Users className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-bold flex items-center gap-1.5">
                      <span>All Marketers selected</span>
                      <span className="px-1.5 py-0.2 rounded-full bg-blue-200 text-blue-800 text-[10px]">
                        {marketerList.length} recipients
                      </span>
                    </div>
                    <div className="text-[11px] text-blue-700 mt-0.5">
                      Content will appear in every marketer's conversation ({marketerList.map((m) => m.name.split(' ')[0]).join(', ')}).
                    </div>
                  </div>
                </div>
              ) : (
                <div>
                  {selectedConversationIds.length === 0 ? (
                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>Select at least one marketer to deliver this content to.</span>
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <div className="text-[11px] text-slate-500 font-medium flex items-center justify-between">
                        <span>Selected recipients ({resolvedRecipients.length}):</span>
                        <span className="text-[10.5px] text-purple-600 font-semibold">
                          Click × to remove
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {resolvedRecipients.map((m) => (
                          <span
                            key={m.conversationId}
                            className="inline-flex items-center gap-1.5 pl-1.5 pr-2 py-1 rounded-full text-xs font-semibold bg-white border border-slate-200 text-slate-800 shadow-3xs group hover:border-purple-300"
                          >
                            <img
                              src={m.avatar}
                              alt={m.name}
                              className="w-4 h-4 rounded-full object-cover"
                              referrerPolicy="no-referrer"
                            />
                            <span className="truncate max-w-[130px]">{m.name}</span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleRemoveChip(m.conversationId);
                              }}
                              className="w-3.5 h-3.5 rounded-full hover:bg-slate-200 text-slate-400 hover:text-rose-600 flex items-center justify-center transition-colors cursor-pointer ml-0.5"
                              title={`Remove ${m.name}`}
                            >
                              <X className="w-2.5 h-2.5" />
                            </button>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </section>

            {/* Step 3: Content Composer */}
            <section className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-4 sm:p-5 space-y-3.5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-700 text-xs font-extrabold flex items-center justify-center">
                    3
                  </span>
                  <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                    Content Composer
                  </h2>
                </div>
                <span className="text-[11px] text-slate-400 font-medium">
                  Multiline text, emojis & creatives
                </span>
              </div>

              {/* Title Input */}
              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                  Content Title <span className="text-slate-400 font-normal lowercase">(optional)</span>
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Enter content title... (e.g. Autumn Brand Launch, VIP Affiliate Push)"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all"
                />
              </div>

              {/* Message Input with Emoji Button */}
              <div className="relative">
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                    Message or Instructions
                  </label>
                  <div className="relative" ref={emojiPickerRef}>
                    <button
                      type="button"
                      onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                      className="flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 px-2 py-0.5 rounded-lg border border-blue-200 transition-colors cursor-pointer select-none"
                      title="Insert emoji"
                    >
                      <Smile className="w-3.5 h-3.5" />
                      <span>Add Emoji</span>
                    </button>

                    {/* Emoji Picker Popover */}
                    {showEmojiPicker && (
                      <div className="absolute right-0 top-full mt-1.5 z-50 bg-white rounded-xl shadow-xl border border-slate-200 p-2.5 w-64 animate-in fade-in-50 zoom-in-95">
                        <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                          Marketing & Action Emojis
                        </div>
                        <div className="grid grid-cols-6 gap-1.5 max-h-44 overflow-y-auto">
                          {MARKETING_EMOJIS.map((emoji) => (
                            <button
                              key={emoji}
                              type="button"
                              onClick={() => handleInsertEmoji(emoji)}
                              className="w-8 h-8 rounded-lg hover:bg-slate-100 flex items-center justify-center text-lg transition-transform active:scale-90 cursor-pointer"
                            >
                              {emoji}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <textarea
                  ref={textareaRef}
                  rows={4}
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  placeholder="Write your campaign message, task instructions, or distribution notes... Line breaks are preserved."
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all resize-y min-h-[105px] max-h-[240px]"
                />
              </div>

              {/* Attachments Section */}
              <div className="space-y-2 pt-1 border-t border-slate-100">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div>
                    <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block">
                      {contentType === 'personalized'
                        ? `Attachments (max ${PERSONALIZED_MAX_IMAGES} images · ${PERSONALIZED_MAX_VIDEOS} videos)`
                        : `Flyer Attachments (Max ${FLYER_MAX_IMAGES} Images)`}
                    </span>
                    <span className="text-[10.5px] text-slate-400">
                      {attachedImages.length}/{maxImages} images
                      {contentType === 'personalized'
                        ? ` · ${attachedVideos.length}/${PERSONALIZED_MAX_VIDEOS} videos · MP4/WebM up to 25MB`
                        : ' · JPEG, PNG, WebP up to 8MB'}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <label
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer select-none ${
                        attachedImages.length >= maxImages
                          ? 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200'
                          : 'bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 shadow-3xs'
                      }`}
                      title="Attach images"
                    >
                      <ImagePlus className="w-4 h-4 text-blue-600" />
                      <span>Images</span>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        multiple
                        disabled={attachedImages.length >= maxImages}
                        onChange={handleFileAttach}
                        className="hidden"
                      />
                    </label>

                    {contentType === 'personalized' && (
                      <label
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer select-none ${
                          attachedVideos.length >= PERSONALIZED_MAX_VIDEOS
                            ? 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200'
                            : 'bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 shadow-3xs'
                        }`}
                        title="Attach videos (Personalized)"
                      >
                        <Video className="w-4 h-4 text-purple-600" />
                        <span>Video</span>
                        <input
                          ref={videoInputRef}
                          type="file"
                          accept="video/mp4,video/webm,video/*"
                          multiple
                          disabled={attachedVideos.length >= PERSONALIZED_MAX_VIDEOS}
                          onChange={handleVideoAttach}
                          className="hidden"
                        />
                      </label>
                    )}
                  </div>
                </div>

                {/* Previews Grid */}
                {attachedImages.length > 0 && (
                  <div className="grid grid-cols-3 gap-2 sm:gap-3 pt-1">
                    {attachedImages.map((img, idx) => (
                      <div
                        key={idx}
                        className="relative w-full aspect-4/3 rounded-xl overflow-hidden border border-slate-200 bg-slate-100 shadow-2xs group"
                      >
                        <img
                          src={img}
                          alt={`Attached creative ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveImage(idx)}
                          className="absolute top-1 right-1 w-5 h-5 bg-slate-900/80 hover:bg-rose-600 text-white rounded-full flex items-center justify-center text-xs transition-colors cursor-pointer"
                          title="Remove image"
                        >
                          <X className="w-3 h-3" />
                        </button>
                        <div className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded-md bg-black/60 text-white text-[9px] font-bold">
                          Flyer {idx + 1}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {attachedVideos.length > 0 && (
                  <div className="pt-1 space-y-2">
                    {attachedVideos.map((vid, idx) => (
                      <div
                        key={idx}
                        className="relative w-full rounded-xl overflow-hidden border border-purple-200 bg-slate-900 shadow-2xs"
                      >
                        <video
                          src={vid}
                          controls
                          playsInline
                          preload="metadata"
                          className="w-full max-h-[180px] bg-black"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveVideo(idx)}
                          className="absolute top-2 right-2 w-6 h-6 bg-slate-900/80 hover:bg-rose-600 text-white rounded-full flex items-center justify-center cursor-pointer"
                          title="Remove video"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Attach Error Notice */}
                {attachError && (
                  <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-600 font-medium flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                    <span>{attachError}</span>
                  </div>
                )}
              </div>
            </section>
          </div>

          {/* ======================================================================= */}
          {/* RIGHT COLUMN: LIVE PREVIEW & SEND SUMMARY (Cols 8-12 on desktop)         */}
          {/* ======================================================================= */}
          <div
            className={`space-y-3 ${
              isExpandedShell ? 'col-span-5 space-y-4 sticky top-3' : ''
            } ${
              isExpandedShell || mobileTab === 'preview' ? 'block' : 'hidden'
            }`}
          >
            {/* Live Message Preview Card */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <div className="flex items-center gap-1.5">
                  <Eye className="w-4 h-4 text-blue-600" />
                  <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                    Recipient Feed Preview
                  </h2>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200 uppercase">
                  Live Preview
                </span>
              </div>

              {/* Preview matches ContentMessageCard: icon + title only */}
              <div className="p-3 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-2.5 text-left">
                <div className="flex items-start gap-2.5">
                  <div
                    className={`w-7 h-7 rounded-lg flex items-center justify-center text-white shrink-0 shadow-2xs mt-0.5 ${
                      contentType === 'flyer'
                        ? 'bg-blue-600'
                        : contentType === 'personalized'
                          ? 'bg-purple-600'
                          : 'bg-slate-600'
                    }`}
                    title={
                      contentType === 'flyer'
                        ? 'Flyer'
                        : contentType === 'personalized'
                          ? 'Personalized'
                          : 'Normal'
                    }
                  >
                    {contentType === 'flyer' ? (
                      <Layers className="w-4 h-4" />
                    ) : contentType === 'personalized' ? (
                      <UserCheck className="w-4 h-4" />
                    ) : (
                      <MessageSquare className="w-4 h-4" />
                    )}
                  </div>
                  <h3 className="text-[13px] font-bold text-slate-900 leading-snug tracking-tight pt-1 min-w-0">
                    {previewTitle}
                  </h3>
                </div>

                {attachedImages.length > 0 && (
                  <div
                    className={`grid gap-1.5 ${
                      attachedImages.length === 1
                        ? 'grid-cols-1'
                        : attachedImages.length === 2
                          ? 'grid-cols-2'
                          : 'grid-cols-3'
                    }`}
                  >
                    {attachedImages.map((img, idx) => (
                      <div
                        key={idx}
                        className="relative aspect-4/3 rounded-lg overflow-hidden bg-slate-100 border border-slate-200"
                      >
                        <img
                          src={img}
                          alt={`Attachment ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ))}
                  </div>
                )}

                {attachedVideos.length > 0 && (
                  <div className="space-y-2">
                    {attachedVideos.map((vid, idx) => (
                      <video
                        key={idx}
                        src={vid}
                        controls
                        playsInline
                        preload="metadata"
                        className="w-full max-h-[160px] rounded-lg bg-black border border-slate-200"
                      />
                    ))}
                  </div>
                )}

                {messageText.trim() ? (
                  <p className="text-[13px] text-slate-800 leading-relaxed whitespace-pre-wrap">
                    {messageText.trim()}
                  </p>
                ) : null}

                {(contentType === 'flyer' ||
                  (contentType === 'personalized' &&
                    (attachedImages.length > 0 || attachedVideos.length > 0))) && (
                  <div className="bg-[#fff7ed] border border-amber-100 rounded-xl px-2.5 py-2 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Clock className="w-4 h-4 text-amber-500 shrink-0" />
                      <span className="text-[11px] font-bold text-amber-950">Pending</span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <span className="px-2 py-0.5 bg-emerald-600 text-white rounded-md text-[10.5px] font-bold">
                        Post
                      </span>
                      <span className="px-2 py-0.5 bg-white text-amber-800 border border-amber-200 rounded-md text-[10.5px] font-semibold">
                        Edit
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Distribution Summary & Action Controls */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-4 sm:p-5 space-y-4">
              <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider border-b border-slate-100 pb-2 flex items-center justify-between">
                <span>Delivery Summary</span>
                <span className="text-blue-600 font-semibold text-[11px]">
                  Ready to Distribute
                </span>
              </h2>

              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between py-1 border-b border-slate-50">
                  <span className="text-slate-500 font-medium">Category:</span>
                  <span className="font-bold text-slate-800 capitalize">
                    {contentType === 'normal' ? 'Normal Message' : `${contentType} Campaign`}
                  </span>
                </div>

                <div className="flex items-center justify-between py-1 border-b border-slate-50">
                  <span className="text-slate-500 font-medium">Audience:</span>
                  <span className="font-bold text-slate-800">
                    {isAllMarketers
                      ? `All Marketers (${marketerList.length})`
                      : `${resolvedRecipients.length} Selected`}
                  </span>
                </div>

                <div className="flex items-center justify-between py-1 border-b border-slate-50">
                  <span className="text-slate-500 font-medium">Attached Creatives:</span>
                  <span className="font-bold text-slate-800">
                    {attachedImages.length} image{attachedImages.length !== 1 ? 's' : ''}
                    {attachedVideos.length > 0
                      ? ` · ${attachedVideos.length} video`
                      : ''}
                  </span>
                </div>

                <div className="flex items-center justify-between py-1">
                  <span className="text-slate-500 font-medium">Delivery Channels:</span>
                  <span className="text-slate-700 font-semibold text-[11px]">
                    Direct Feed & Alerts
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-2 border-t border-slate-100 space-y-2">
                <button
                  type="button"
                  onClick={handleSend}
                  disabled={!canSend}
                  className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer active:scale-98"
                >
                  <Send className="w-4 h-4" />
                  <span>
                    {isSending
                      ? 'Distributing Content...'
                      : isAllMarketers
                      ? `Broadcast ${
                          contentType === 'flyer'
                            ? 'Flyer'
                            : contentType === 'personalized'
                              ? 'Personalized'
                              : 'Normal'
                        } to All (${marketerList.length})`
                      : resolvedRecipients.length > 0
                      ? `Send to ${resolvedRecipients.length} Marketer${resolvedRecipients.length > 1 ? 's' : ''}`
                      : 'Select Marketers to Send'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowSchedulePanel((v) => !v)}
                  disabled={!canSend}
                  className="w-full py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed text-slate-700 text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <CalendarClock className="w-4 h-4 text-blue-600" />
                  Schedule for later
                </button>

                {showSchedulePanel && (
                  <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-3 space-y-2.5">
                    <label className="block">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        Send at
                      </span>
                      <input
                        type="datetime-local"
                        value={scheduleAt}
                        min={defaultScheduleLocalValue()}
                        onChange={(e) => setScheduleAt(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
                      />
                    </label>
                    <p className="text-[10px] text-slate-500 leading-relaxed">
                      Queues this {contentType === 'flyer' ? 'flyer' : 'content'} on the calendar.
                      It will auto-send at the chosen time while the app is open.
                    </p>
                    <button
                      type="button"
                      onClick={handleSchedule}
                      disabled={!canSend || !scheduleAt}
                      className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors"
                    >
                      <CalendarDays className="w-3.5 h-3.5" />
                      Add to calendar
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleClearDraft}
                  className="w-full py-2 rounded-xl text-xs font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Clear Draft</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
