import { useCallback, useContext, useEffect, useState, useRef } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import axios from 'axios'
import { toast } from 'react-toastify'
import {
  ChevronRight,
  CircleHelp,
  FileText,
  Folder,
  FolderOpen,
  HardDrive,
  LibraryBig,
  LogIn,
  LogOut,
  MessagesSquare,
  NotebookText,
  PanelLeftClose,
  Plus,
  RefreshCw,
  Trash2,
  UserRound,
  Upload,
  X,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { Conversation } from '../types/Conversation'
import { AppContext } from '../context/AppContextDefinition'
import { assets } from '../assets/assets'
import UploadFilesModal from './UploadFilesModal'
import {
  connectGoogleDrive,
  getGoogleDriveStatus,
} from '../services/googleDriveService'

type FileNode = {
  id: string
  name: string
  file_type: string
}

type SubdomainNode = {
  id: string
  name: string
  files: FileNode[]
  subdomains: SubdomainNode[]
}

type DomainNode = {
  id: string
  name: string
  files: FileNode[]
  subdomains: SubdomainNode[]
}

type NoteSummary = {
  id: number
  title: string
}

type SidebarProps = {
  collapsed: boolean
  mobileOpen: boolean
  onToggle: () => void
  onMobileClose: () => void
  onNewChat: () => void
  onExploreQuestAI: () => void
  onSelectConversation: (conversationId: string) => void
  onDeleteConversation: (conversationId: string) => Promise<void>
  refreshStudyDataKey: number
  refreshChatHistoryKey: number
}

const navigationItems = [
  { label: 'New Chat', icon: Plus },
  { label: 'Chat History', icon: MessagesSquare },
  { label: 'My Domains', icon: LibraryBig },
  { label: 'Upload Files', icon: Upload },
  { label: 'My Notes', icon: NotebookText },
  { label: 'Google Drive', icon: HardDrive },
  { label: 'Explore QuestAI', icon: CircleHelp },
]

/** Provides the main application navigation, resource lists, and account actions. */
const Sidebar = ({
  collapsed,
  mobileOpen,
  onToggle,
  onMobileClose,
  onNewChat,
  onExploreQuestAI,
  onSelectConversation,
  onDeleteConversation,
  refreshStudyDataKey,
  refreshChatHistoryKey,
}: SidebarProps) => {
  const [activeItem, setActiveItem] = useState('New Chat')
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [showChatHistory, setShowChatHistory] = useState(true)

  const [showDomains, setShowDomains] = useState(false)
  const [domains, setDomains] = useState<DomainNode[]>([])
  const [domainsLoading, setDomainsLoading] = useState(false)
  const [domainsError, setDomainsError] = useState('')
  const [expandedNodes, setExpandedNodes] = useState<Record<string, boolean>>({})
  const [refreshDomainsKey, setRefreshDomainsKey] = useState(0)

  const [showNotes, setShowNotes] = useState(false)
  const [notes, setNotes] = useState<NoteSummary[]>([])
  const [notesLoading, setNotesLoading] = useState(false)
  const [notesError, setNotesError] = useState('')
  const [refreshNotesKey, setRefreshNotesKey] = useState(0)
  const [showUploadModal, setShowUploadModal] = useState(false)
  const [showDriveConfirmation, setShowDriveConfirmation] = useState(false)
  const [driveConnecting, setDriveConnecting] = useState(false)
  const [driveConnected, setDriveConnected] = useState(false)
  const [showAccountMenu, setShowAccountMenu] = useState(false)
  const [refreshDriveStatusKey, setRefreshDriveStatusKey] = useState(0)

  const accountMenuRef = useRef<HTMLDivElement>(null)
  


  const navigate = useNavigate()
  const context = useContext(AppContext)
  const location = useLocation()


  if (!context) {
    throw new Error('Sidebar must be used inside AppContextProvider')
  }

  const {
    backendUrl,
    isLoggedIn,
    isGuest,
    setIsLoggedIn,
    setUserData,
    userData,
    endGuestSession,
  } = context

  const displayName = userData?.name?.trim()
  const initial = displayName?.charAt(0).toUpperCase() || '?'
  const canAccessStudyData = isLoggedIn || isGuest

  // Handle the Google Drive OAuth result returned through the URL query.
  useEffect(() => {
    const params = new URLSearchParams(location.search)
    const driveStatus = params.get('drive')

    if (!driveStatus) return

    if (driveStatus === 'connected') {
      setDriveConnected(true)
      setActiveItem('Google Drive')
      setRefreshDriveStatusKey((previous) => previous + 1)
      toast.success('Google Drive connected successfully.')
    } else if (driveStatus === 'error') {
      toast.error('Google Drive connection failed.')
    }

    params.delete('drive')

    navigate(
      {
        pathname: location.pathname,
        search: params.toString() ? `?${params.toString()}` : '',
      },
      { replace: true },
    )
  }, [location.pathname, location.search, navigate])

  // Close the account menu when clicking outside it or pressing Escape.
  useEffect(() => {
    if (!showAccountMenu) return

    const handleOutsideClick = (event: PointerEvent) => {
      if (
        accountMenuRef.current &&
        !accountMenuRef.current.contains(event.target as Node)
      ) {
        setShowAccountMenu(false)
      }
    }

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowAccountMenu(false)
      }
    }

    document.addEventListener('pointerdown', handleOutsideClick)
    document.addEventListener('keydown', handleEscape)

    return () => {
      document.removeEventListener('pointerdown', handleOutsideClick)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [showAccountMenu])

  useEffect(() => {
    if (collapsed) {
      setShowAccountMenu(false)
    }
  }, [collapsed])


  const handleGoogleDriveClick = () => {
    setActiveItem('Google Drive')
    setShowDriveConfirmation(true)
    onMobileClose()
  }

  // Start Google Drive authorization or handle an existing connection.
  const handleConnectGoogleDrive = async () => {
    try {
      setDriveConnecting(true)

      const result = await connectGoogleDrive(backendUrl)

      if (result.status === 'authorization_required') {
        window.location.assign(result.authorization_url)
        return
      }

      if (result.status === 'already_connected') {
        setDriveConnected(true)
      }
    } catch (error) {
      console.error('Google Drive connection failed:', error)
      toast.error('Unable to connect Google Drive.')
    } finally {
      setDriveConnecting(false)
    }
  }

  // Load the user's domain hierarchy and handle loading, errors, and cancellation.
  useEffect(() => {
    let cancelled = false

    const loadDomains = async () => {
      if (!canAccessStudyData) {
        setDomains([])
        setDomainsError('')
        setDomainsLoading(false)
        setExpandedNodes({})
        return
      }

      setDomainsLoading(true)
      setDomainsError('')

      try {
        const { data } = await axios.get(
          `${backendUrl}/api/studyquest/domains/tree`,
          { withCredentials: true },
        )

        if (cancelled) return

        setDomains(data.domains ?? [])
      } catch (error) {
        if (cancelled) return

        console.error('Failed to load domain tree:', error)
        setDomainsError('Unable to load your domains.')
      } finally {
        if (!cancelled) {
          setDomainsLoading(false)
        }
      }
    }

    void loadDomains()

    return () => {
      cancelled = true
    }
  }, [backendUrl, canAccessStudyData, refreshDomainsKey, refreshStudyDataKey])

  // Load the user's saved notes and handle loading, errors, and cancellation.
  useEffect(() => {
    let cancelled = false

    const loadNotes = async () => {
      if (!canAccessStudyData) {
        setNotes([])
        setNotesError('')
        setNotesLoading(false)
        return
      }

      setNotesLoading(true)
      setNotesError('')

      try {
        const { data } = await axios.get(
          `${backendUrl}/api/studyquest/notes`,
          { withCredentials: true },
        )

        if (cancelled) return

        setNotes(data.notes ?? [])
      } catch (error) {
        if (cancelled) return

        console.error('Failed to load notes:', error)
        setNotesError('Unable to load your notes.')
      } finally {
        if (!cancelled) {
          setNotesLoading(false)
        }
      }
    }

    void loadNotes()

    return () => {
      cancelled = true
    }
  }, [backendUrl, canAccessStudyData, refreshNotesKey, refreshStudyDataKey])

  // Retrieve the conversation history for the current authenticated or guest session.
  const fetchConversations = useCallback(async () => {
  try {
    const { data } = await axios.get(
      `${backendUrl}/api/studyquest/chat/history`,
      { withCredentials: true },
    )

    setConversations(data.conversations ?? [])
  } catch (error) {
    console.error('Failed to load chat history:', error)
    toast.error('Unable to load chat history.')
  }
}, [backendUrl])

  useEffect(() => {
    if (isLoggedIn || isGuest) {
      void fetchConversations()
    } else {
      setConversations([])
    }
  }, [isLoggedIn, isGuest, fetchConversations, refreshChatHistoryKey])


  useEffect(() => {
    let isMounted = true

    const checkGoogleDriveStatus = async () => {
      if (!isLoggedIn && !isGuest) {
        setDriveConnected(false)
        return
      }

      try {
        const { connected } = await getGoogleDriveStatus(backendUrl)

        if (isMounted) {
          setDriveConnected(connected)
        }
      } catch (error) {
        console.error('Google Drive status check failed:', error)

        if (isMounted) {
          setDriveConnected(false)
        }
      }
    }

    checkGoogleDriveStatus()

    return () => {
      isMounted = false
    }
  }, [backendUrl, isLoggedIn, isGuest, refreshDriveStatusKey])


  const handleLogout = async () => {
    try {
      const { data } = await axios.post(
        `${backendUrl}/api/auth/logout`,
        {},
        { withCredentials: true },
      )

      if (!data.success) {
        toast.error(data.message || 'Unable to log out.')
        return
      }

      setIsLoggedIn(false)
      setUserData(null)
      setActiveItem('New Chat')
      setShowDomains(false)
      setDomains([])
      setShowNotes(false)
      setNotes([])
      navigate('/login', { replace: true })
    } catch {
      toast.error('Logout failed. Please try again.')
    }
  }

  const handleSendVerificationOtp = async () => {
    try {
      const { data } = await axios.post(
        `${backendUrl}/api/auth/send-verify-otp`,
        {},
        { withCredentials: true },
      )

      if (data.success) {
        setShowAccountMenu(false)
        toast.success(data.message)
        onMobileClose()
        navigate('/email-verify')
      } else {
        toast.error(data.message || 'Unable to send verification code.')
      }
    } catch (error) {
      console.error('Failed to send verification OTP:', error)
      toast.error('Unable to send verification code.')
    }
  }

  const handleExitGuestMode = async () => {
    const success = await endGuestSession()

    if (success) {
      navigate('/login', { replace: true })
    }
  }

  const handleDeleteConversation = async (conversationId: string) => {
    const conversation = conversations.find(
      (item) => item.id === conversationId,
    )

    if (!conversation) return

    if (
      !window.confirm(
        `Delete "${conversation.title}"? This cannot be undone.`,
      )
    ) {
      return
    }

    try {
      await onDeleteConversation(conversationId)

      setConversations((previous) =>
        previous.filter((item) => item.id !== conversationId),
      )

      toast.success('Conversation deleted.')
    } catch (error) {
      console.error('Failed to delete conversation:', error)
      toast.error('Unable to delete conversation.')
    }
  }

  const toggleNode = (nodeId: string) => {
    setExpandedNodes((previous) => ({
      ...previous,
      [nodeId]: !previous[nodeId],
    }))
  }

  const renderItem = (
    label: string,
    Icon: LucideIcon,
    onClick?: () => void,
  ) => (
    <button
      key={label}
      type="button"
      onClick={() => {
        setActiveItem(label)
        onClick?.()

        if (onClick) {
          onMobileClose()
        }
      }}
      title={collapsed ? label : undefined}
      aria-current={activeItem === label ? 'page' : undefined}
      className={`flex h-10 w-full items-center gap-3 rounded-lg
        text-sm transition-colors
        ${collapsed ? 'justify-center px-0' : 'px-3'}
        ${
          activeItem === label
            ? 'bg-zinc-800 font-medium text-teal-300'
            : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100'
        }`}
    >
      <Icon
        size={19}
        strokeWidth={1.8}
        className="shrink-0"
        aria-hidden="true"
      />

      {!collapsed && <span>{label}</span>}
    </button>
  )

  const renderFile = (file: FileNode) => (
    <div
      key={file.id}
      title={file.name}
      className="flex min-w-0 items-center gap-2 rounded-md px-2 py-1.5 text-xs text-zinc-500"
    >
      <FileText
        size={14}
        strokeWidth={1.7}
        className="shrink-0"
        aria-hidden="true"
      />
      <span className="min-w-0 truncate">{file.name}</span>
    </div>
  )

  // Recursively render nested subdomains and their files.
  const renderSubdomain = (subdomain: SubdomainNode): React.ReactNode => {
    const isExpanded = Boolean(expandedNodes[subdomain.id])
    const hasChildren =
      subdomain.subdomains.length > 0 || subdomain.files.length > 0

    return (
      <div key={subdomain.id} className="min-w-0">
        <button
          type="button"
          onClick={() => toggleNode(subdomain.id)}
          aria-expanded={isExpanded}
          title={subdomain.name}
          className="flex min-w-0 w-full items-center gap-1.5 rounded-md px-1.5 py-1.5 text-left text-xs text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-100"
        >
          <ChevronRight
            size={15}
            strokeWidth={1.8}
            className={`shrink-0 transition-transform duration-200 ${
              isExpanded ? 'rotate-90' : ''
            }`}
          />

          {isExpanded ? (
            <FolderOpen size={15} className="shrink-0 text-teal-300" />
          ) : (
            <Folder size={15} className="shrink-0 text-teal-300" />
          )}

          <span className="min-w-0 flex-1 truncate">{subdomain.name}</span>
        </button>

        {isExpanded && hasChildren && (
          <div className="ml-3 border-l border-zinc-800 pl-2">
            {subdomain.files.map(renderFile)}
            {subdomain.subdomains.map(renderSubdomain)}
          </div>
        )}
      </div>
    )
  }

  // Render a domain and its expandable resource hierarchy.
  const renderDomain = (domain: DomainNode) => {
    const isExpanded = Boolean(expandedNodes[domain.id])
    const hasChildren =
      domain.subdomains.length > 0 || domain.files.length > 0

    return (
      <div key={domain.id} className="min-w-0">
        <button
          type="button"
          onClick={() => toggleNode(domain.id)}
          aria-expanded={isExpanded}
          title={domain.name}
          className="flex min-w-0 w-full items-center gap-1.5 rounded-lg px-2 py-2 text-left text-sm text-zinc-300 transition-colors hover:bg-zinc-800 hover:text-zinc-100"
        >
          <ChevronRight
            size={15}
            strokeWidth={1.8}
            className={`shrink-0 transition-transform duration-200 ${
              isExpanded ? 'rotate-90' : ''
            }`}
          />

          {isExpanded ? (
            <FolderOpen size={16} className="shrink-0 text-teal-300" />
          ) : (
            <Folder size={16} className="shrink-0 text-teal-300" />
          )}

          <span className="min-w-0 flex-1 truncate">{domain.name}</span>
        </button>

        {isExpanded && hasChildren && (
          <div className="ml-3 border-l border-zinc-800 pl-2">
            {domain.files.map(renderFile)}
            {domain.subdomains.map(renderSubdomain)}
          </div>
        )}

        {isExpanded && !hasChildren && (
          <p className="py-1 pl-8 text-xs text-zinc-600">Empty domain</p>
        )}
      </div>
    )
  }

  const handleDomainsClick = () => {
    setActiveItem('My Domains')

    if (collapsed) {
      onToggle()
      setShowDomains(true)
      return
    }

    setShowDomains((previous) => !previous)
  }

  const handleNotesClick = () => {
    setActiveItem('My Notes')

    if (collapsed) {
      onToggle()
      setShowNotes(true)
      return
    }

    setShowNotes((previous) => !previous)
  }

  return (
    <>
      {/* Mobile backdrop */}
      <button
        type="button"
        aria-label="Close navigation menu"
        tabIndex={mobileOpen ? 0 : -1}
        onClick={onMobileClose}
        className={`fixed inset-0 z-30 bg-black/60
          transition-opacity lg:hidden ${
            mobileOpen
              ? 'opacity-100'
              : 'pointer-events-none opacity-0'
          }`}
      />

      <aside
        id="questai-sidebar"
        aria-label="QuestAI navigation"
        className={`fixed inset-y-0 left-0 z-40 flex h-dvh
          shrink-0 flex-col overflow-hidden
          border-r border-zinc-800 bg-zinc-950 text-zinc-100
          transition-[width,transform] duration-200 ease-in-out
          w-[min(85vw,320px)]
          ${collapsed ? 'lg:w-[68px]' : 'lg:w-[260px]'}
          ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}
          lg:translate-x-0`}
      >
        {/* Brand and toggle */}
        <div
          className={`flex h-16 shrink-0 items-center border-b
            border-zinc-800
            ${collapsed ? 'justify-center' : 'justify-between px-4'}`}
        >
          {collapsed ? (
            <button
              type="button"
              onClick={onToggle}
              aria-label="Expand sidebar"
              title="Expand sidebar"
              className="flex h-9 w-9 items-center justify-center
                rounded-lg transition-colors hover:bg-zinc-800"
            >
              <img
                src={assets.logo}
                alt="QuestAI logo"
                className="h-7 w-7 object-contain"
              />
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  setActiveItem('New Chat')
                  onNewChat()
                  onMobileClose()
                }}
                aria-label="QuestAI home"
                className="min-w-0"
              >
                <span className="whitespace-nowrap font-orbitron text-lg font-semibold tracking-normal">
                  <span className="text-zinc-50">Quest</span><span className="text-teal-300">AI</span>
                </span>
              </button>

              {/* Mobile close button */}
              <button
                type="button"
                onClick={onMobileClose}
                aria-label="Close navigation menu"
                title="Close navigation menu"
                className="flex h-8 w-8 shrink-0 items-center
                  justify-center rounded-lg text-zinc-400
                  transition-colors hover:bg-zinc-800
                  hover:text-teal-300 lg:hidden"
              >
                <X size={19} strokeWidth={1.8} />
              </button>

              {/* Desktop collapse button */}
              <button
                type="button"
                onClick={onToggle}
                aria-label="Collapse sidebar"
                title="Collapse sidebar"
                className="hidden h-8 w-8 shrink-0 items-center
                  justify-center rounded-lg text-zinc-400
                  transition-colors hover:bg-zinc-800
                  hover:text-teal-300 lg:flex"
              >
                <PanelLeftClose size={18} strokeWidth={1.7} />
              </button>
            </>
          )}
        </div>

        {/* Main navigation */}
        <nav
          aria-label="Main navigation"
          className="flex-1 space-y-2 overflow-y-auto px-2 py-4"
        >
          {navigationItems.map(({ label, icon: Icon }) => (
            <div key={label}>
              {label === 'Chat History' ? (
                <button
                  type="button"
                  onClick={() => {
                    setActiveItem(label)

                    if (!collapsed) {
                      setShowChatHistory((previous) => !previous)
                    }
                  }}
                  title={collapsed ? label : undefined}
                  aria-expanded={!collapsed && showChatHistory}
                  className={`flex h-10 w-full items-center gap-3 rounded-lg
                    text-sm transition-colors
                    ${collapsed ? 'justify-center px-0' : 'px-3'}
                    ${
                      activeItem === label
                        ? 'bg-zinc-800 font-medium text-teal-300'
                        : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100'
                    }`}
                >
                  <Icon size={19} strokeWidth={1.8} className="shrink-0" />
                  {!collapsed && (
                    <span className="flex-1 text-left">{label}</span>
                  )}
                  {!collapsed && (
                    <ChevronRight
                      size={15}
                      strokeWidth={1.8}
                      className={`shrink-0 transition-transform duration-200 ${
                        showChatHistory ? 'rotate-90' : ''
                      }`}
                    />
                  )}
                </button>
              ) : label === 'My Domains' ? (
                <button
                  type="button"
                  onClick={handleDomainsClick}
                  title={collapsed ? label : undefined}
                  aria-expanded={!collapsed && showDomains}
                  className={`flex h-10 w-full items-center gap-3 rounded-lg
                    text-sm transition-colors
                    ${collapsed ? 'justify-center px-0' : 'px-3'}
                    ${
                      activeItem === label
                        ? 'bg-zinc-800 font-medium text-teal-300'
                        : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100'
                    }`}
                >
                  <Icon size={19} strokeWidth={1.8} className="shrink-0" />
                  {!collapsed && (
                    <span className="flex-1 text-left">{label}</span>
                  )}
                  {!collapsed && (
                    <ChevronRight
                      size={15}
                      strokeWidth={1.8}
                      className={`shrink-0 transition-transform duration-200 ${
                        showDomains ? 'rotate-90' : ''
                      }`}
                    />
                  )}
                </button>
              ) : label === 'My Notes' ? (
                <button
                  type="button"
                  onClick={handleNotesClick}
                  title={collapsed ? label : undefined}
                  aria-expanded={!collapsed && showNotes}
                  className={`flex h-10 w-full items-center gap-3 rounded-lg
                    text-sm transition-colors
                    ${collapsed ? 'justify-center px-0' : 'px-3'}
                    ${
                      activeItem === label
                        ? 'bg-zinc-800 font-medium text-teal-300'
                        : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100'
                    }`}
                >
                  <Icon size={19} strokeWidth={1.8} className="shrink-0" />
                  {!collapsed && (
                    <span className="flex-1 text-left">{label}</span>
                  )}
                  {!collapsed && (
                    <ChevronRight
                      size={15}
                      strokeWidth={1.8}
                      className={`shrink-0 transition-transform duration-200 ${
                        showNotes ? 'rotate-90' : ''
                      }`}
                    />
                  )}
                </button>
              ) : label === 'Google Drive' ? (
                <button
                  type="button"
                  onClick={handleGoogleDriveClick}
                  title={collapsed ? label : undefined}
                  className={`flex h-10 w-full items-center gap-3 rounded-lg
                    text-sm transition-colors
                    ${collapsed ? 'justify-center px-0' : 'px-3'}
                    ${
                      activeItem === label
                        ? 'bg-zinc-800 font-medium text-teal-300'
                        : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100'
                    }`}
                >
                  <Icon size={19} strokeWidth={1.8} className="shrink-0" />
                  {!collapsed && <span className="flex-1 text-left">{label}</span>}
                  {!collapsed && label === 'Google Drive' && driveConnected && (
                    <span className="rounded-full border border-teal-500/20 bg-teal-500/10 px-1.5 py-0.5 text-[10px] font-medium text-teal-300">
                      Connected
                    </span>
                  )}
                </button>
              ) : (
                renderItem(
                  label,
                  Icon,
                  label === 'New Chat'
                    ? onNewChat
                    : label === 'Upload Files'
                      ? () => setShowUploadModal(true)
                      : label === 'Explore QuestAI'
                        ? onExploreQuestAI
                        : undefined,
                )
              )}

              {label === 'Chat History' &&
                showChatHistory &&
                !collapsed &&
                canAccessStudyData && conversations.length > 0 && (
                  <div className="ml-4 mt-1 space-y-1 border-l border-zinc-800 pl-2">
                    {conversations.map((conversation) => (
                      <div
                        key={conversation.id}
                        className="group flex min-w-0 items-center rounded-md hover:bg-zinc-800"
                      >
                        <button
                          onClick={() => {
                            onSelectConversation(conversation.id)
                            onMobileClose()
                          }}
                          type="button"
                          title={conversation.title}
                          className="min-w-0 flex-1 truncate px-3 py-2 text-left text-xs text-zinc-400 hover:text-zinc-100"
                        >
                          {conversation.title}
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            void handleDeleteConversation(conversation.id)
                          }
                          aria-label={`Delete ${conversation.title}`}
                          title="Delete conversation"
                          className="mr-1 flex h-7 w-7 shrink-0 items-center justify-center rounded text-zinc-500 opacity-0 transition-opacity hover:bg-zinc-700 hover:text-red-400 group-hover:opacity-100 focus:opacity-100"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

              {label === 'My Domains' && showDomains && !collapsed && (
                <div className="mt-1 space-y-1 pl-1">
                  {!canAccessStudyData ? (
                    <p className="px-3 py-2 text-xs text-zinc-500">
                      Log in to view your domains.
                    </p>
                  ) : domainsLoading ? (
                    <p className="px-3 py-2 text-xs text-zinc-500">
                      Loading domains...
                    </p>
                  ) : domainsError ? (
                    <div className="px-3 py-2">
                      <p className="text-xs text-red-400">{domainsError}</p>
                      <button
                        type="button"
                        onClick={() =>
                          setRefreshDomainsKey((previous) => previous + 1)
                        }
                        className="mt-2 inline-flex items-center gap-1.5 text-xs text-teal-300 hover:text-teal-200"
                      >
                        <RefreshCw size={12} />
                        Try again
                      </button>
                    </div>
                  ) : domains.length === 0 ? (
                    <p className="px-3 py-2 text-xs text-zinc-500">
                      No domains yet.
                    </p>
                  ) : (
                    <>
                      <div className="flex items-center justify-between px-2">
                        <span className="text-[11px] uppercase tracking-wider text-zinc-600">
                          Your library
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setRefreshDomainsKey((previous) => previous + 1)
                          }
                          aria-label="Refresh domains"
                          title="Refresh domains"
                          className="rounded p-1 text-zinc-500 hover:bg-zinc-800 hover:text-teal-300"
                        >
                          <RefreshCw size={13} />
                        </button>
                      </div>
                      <div className="space-y-1">
                        {domains.map(renderDomain)}
                      </div>
                    </>
                  )}
                </div>
              )}

              {label === 'My Notes' && showNotes && !collapsed && (
                <div className="mt-1 space-y-1 pl-1">
                  {!canAccessStudyData ? (
                    <p className="px-3 py-2 text-xs text-zinc-500">
                      Log in to view your notes.
                    </p>
                  ) : notesLoading ? (
                    <p className="px-3 py-2 text-xs text-zinc-500">
                      Loading notes...
                    </p>
                  ) : notesError ? (
                    <div className="px-3 py-2">
                      <p className="text-xs text-red-400">{notesError}</p>
                      <button
                        type="button"
                        onClick={() =>
                          setRefreshNotesKey((previous) => previous + 1)
                        }
                        className="mt-2 inline-flex items-center gap-1.5 text-xs text-teal-300 hover:text-teal-200"
                      >
                        <RefreshCw size={12} />
                        Try again
                      </button>
                    </div>
                  ) : notes.length === 0 ? (
                    <p className="px-3 py-2 text-xs text-zinc-500">
                      No saved notes yet.
                    </p>
                  ) : (
                    <>
                      <div className="flex items-center justify-between px-2">
                        <span className="text-[11px] uppercase tracking-wider text-zinc-600">
                          Saved notes
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setRefreshNotesKey((previous) => previous + 1)
                          }
                          aria-label="Refresh notes"
                          title="Refresh notes"
                          className="rounded p-1 text-zinc-500 hover:bg-zinc-800 hover:text-teal-300"
                        >
                          <RefreshCw size={13} />
                        </button>
                      </div>

                      <div className="space-y-1">
                        {notes.map((note) => (
                          <div
                            key={note.id}
                            title={note.title}
                            className="flex min-w-0 items-center gap-2 rounded-md px-2 py-2 text-xs text-zinc-400"
                          >
                            <NotebookText
                              size={14}
                              strokeWidth={1.7}
                              className="shrink-0 text-teal-300"
                              aria-hidden="true"
                            />
                            <span className="min-w-0 truncate">
                              {note.title}
                            </span>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          ))}
        </nav>

        {/* Account actions */}
        <div className="shrink-0 border-t border-zinc-800 p-2">
          {isLoggedIn ? (
            <div ref={accountMenuRef} className="relative">
              <button
                type="button"
                disabled={collapsed}
                onClick={() => {
                  if (collapsed) return
                  setShowAccountMenu((previous) => !previous)
                }}
                aria-expanded={!collapsed && showAccountMenu}
                aria-haspopup="menu"
                title={collapsed ? displayName || 'My Account' : undefined}
                className={`flex h-10 w-full items-center gap-3
                  rounded-lg px-2 text-sm text-zinc-300
                  transition-colors hover:bg-zinc-800
                  disabled:cursor-not-allowed disabled:hover:bg-transparent
                  ${collapsed ? 'justify-center' : ''}`}
              >
                <span
                  className="flex h-8 w-8 shrink-0 items-center
                    justify-center rounded-full bg-teal-900
                    text-sm font-semibold text-teal-200"
                  aria-hidden="true"
                >
                  {initial}
                </span>

                {!collapsed && (
                  <>
                    <span className="min-w-0 flex-1 truncate text-left">
                      {displayName || 'My Account'}
                    </span>
                    <ChevronRight
                      size={15}
                      className={`transition-transform duration-200 ${
                        showAccountMenu ? '-rotate-90' : 'rotate-0'
                      }`}
                    />
                  </>
                )}
              </button>

              {showAccountMenu && (
                <div
                  role="menu"
                  className="absolute bottom-full left-0 z-50 mb-2
                    w-full rounded-lg border border-zinc-700
                    bg-zinc-900 p-1.5 shadow-xl"
                >
                  {!isGuest && userData?.hasPassword && (
                    <>
                      {!userData.isAccountVerified && (
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => void handleSendVerificationOtp()}
                          className="w-full rounded-md px-3 py-2
                            text-left text-sm text-zinc-300
                            transition-colors hover:bg-zinc-800
                            hover:text-teal-300"
                        >
                          Verify Email
                        </button>
                      )}

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setShowAccountMenu(false)
                          onMobileClose()
                          navigate('/reset-password')
                        }}
                        className="w-full rounded-md px-3 py-2
                          text-left text-sm text-zinc-300
                          transition-colors hover:bg-zinc-800
                          hover:text-teal-300"
                      >
                        Reset Password
                      </button>

                      <div className="my-1 border-t border-zinc-800" />
                    </>
                  )}

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setShowAccountMenu(false)
                      onMobileClose()
                      void handleLogout()
                    }}
                    className="w-full rounded-md px-3 py-2
                      text-left text-sm text-zinc-300
                      transition-colors hover:bg-zinc-800
                      hover:text-red-400"
                  >
                    Logout
                  </button>
                </div>
              )}
            </div>
          ) : isGuest ? (
            <>
              {renderItem('Guest Session', UserRound)}
              {renderItem('Exit Guest Mode', LogOut, handleExitGuestMode)}
              {renderItem('Login', LogIn, () => navigate('/login'))}
            </>
          ) : (
            <>
              {renderItem('Continue as Guest', UserRound, () =>
                navigate('/login'),
              )}
              {renderItem('Login', LogIn, () => navigate('/login'))}
            </>
          )}
        </div>

      </aside>


      {showDriveConfirmation && (
        <div
          className="fixed inset-0 z-50 flex items-center
            justify-center bg-black/60 p-4 backdrop-blur-sm"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="drive-modal-title"
            className="w-full max-w-sm space-y-4 rounded-xl
              border border-zinc-700 bg-zinc-900 p-6
              shadow-2xl"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center
                justify-center rounded-lg bg-teal-500/10"
              >
                <HardDrive size={20} className="text-teal-300" />
              </div>

              <h2
                id="drive-modal-title"
                className="text-base font-semibold text-zinc-100"
              >
                {driveConnected
                  ? 'Google Drive Connected'
                  : 'Connect Google Drive?'}
              </h2>
            </div>

            <p className="text-sm leading-relaxed text-zinc-400">
              {driveConnected
                ? 'Your Google Drive account is already connected to QuestAI.'
                : 'Authorize QuestAI to access your Google Drive through a secure connection.'}
            </p>

            <div className="flex justify-end gap-3 pt-2">
              {driveConnected ? (
                <button
                  type="button"
                  onClick={() => setShowDriveConfirmation(false)}
                  className="rounded-lg border border-teal-400/30
                    bg-teal-500/15 px-4 py-2 text-sm
                    font-medium text-teal-300
                    transition-colors hover:bg-teal-500/25
                    hover:text-teal-200"
                >
                  Done
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={driveConnecting}
                    onClick={() => setShowDriveConfirmation(false)}
                    className="rounded-lg px-4 py-2 text-sm
                      text-zinc-400 transition-colors
                      hover:bg-zinc-800 hover:text-zinc-100
                      disabled:opacity-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="button"
                    disabled={driveConnecting}
                    onClick={() => void handleConnectGoogleDrive()}
                    className="rounded-lg border border-teal-400/30
                      bg-teal-500/15 px-4 py-2 text-sm
                      font-medium text-teal-300
                      transition-colors hover:bg-teal-500/25
                      hover:text-teal-200 disabled:opacity-50"
                  >
                    {driveConnecting ? 'Connecting...' : 'Yes, connect'}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}


      {showUploadModal && (
        <UploadFilesModal
          onClose={() => setShowUploadModal(false)}
          onUploaded={() =>
            setRefreshDomainsKey((previous) => previous + 1)
          }
        />
      )}
    </>
  )
}

export default Sidebar
