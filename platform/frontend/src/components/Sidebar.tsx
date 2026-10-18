import { useContext, useState } from 'react'
import { AppContext } from '../context/AppContext'
import { assets } from '../assets/assets'

type SidebarProps = {
  collapsed: boolean
  onToggle: () => void
}

const Sidebar = ({ collapsed, onToggle }: SidebarProps) => {
  const [activeItem, setActiveItem] = useState('New Chat')

  const context = useContext(AppContext)

  if (!context) {
    throw new Error('Sidebar must be used inside AppContextProvider')
  }

const { isLoggedIn, userData } = context

  const sections = [
    {
      title: 'Study',
      items: [
        { label: 'Study Mode', icon: '📖' },
        { label: 'Test Mode', icon: '📝' },
      ],
    },
    {
      title: 'Connect',
      items: [
        { label: 'Local Folder', icon: '📁' },
        { label: 'Google Drive', icon: '☁️' },
      ],
    },
    {
      title: 'Library',
      items: [
        { label: 'Domains', icon: '📚' },
        { label: 'Notes', icon: '🗒️' },
      ],
    },
  ]

  const renderItem = (label: string, icon: string) => (
    <button
      key={label}
      type="button"
      onClick={() => setActiveItem(label)}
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
      <span className="w-5 shrink-0 text-center text-base" aria-hidden="true">
        {icon}
      </span>

      {!collapsed && <span>{label}</span>}
    </button>
  )

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-30 flex h-dvh shrink-0
        flex-col border-r border-zinc-800 bg-zinc-950 text-zinc-100
        transition-[width] duration-200 ease-in-out
        overflow-hidden
        ${collapsed ? 'w-[68px]' : 'w-[260px]'}`}
    >
      {/* Brand and toggle */}
      <div
        className={`flex h-16 shrink-0 items-center border-b border-zinc-800
          ${
            collapsed
              ? 'flex-col justify-center gap-2 mt-3'
              : 'justify-between px-4'
          }`}
      >
        <button
          type="button"
          onClick={() => {
            if (collapsed) {
              onToggle()
            } else {
              setActiveItem('New Chat')
            }
          }}
          title="QuestAI"
          aria-label="QuestAI home"
          className="flex min-w-0 items-center gap-2.5"
        >
          <img
            src={assets.logo}
            alt="QuestAI logo"
            className="h-9 w-9 shrink-0 object-contain"
          />

          {!collapsed && (
            <span className="text-lg font-semibold tracking-tight text-zinc-100">
              QuestAI
            </span>
          )}
        </button>

          {!collapsed && (
            <button
              type="button"
              onClick={onToggle}
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
              className="relative z-10 flex h-8 w-8 shrink-0 items-center
                justify-center rounded-lg text-zinc-400
                hover:bg-zinc-800 hover:text-zinc-100"
            >
              ◧
            </button>
          )}
      </div>

      {/* Navigation */}
      <nav
        aria-label="Main navigation"
        className="flex-1 space-y-5 overflow-y-auto px-2 py-4"
      >
        {/* New Chat */}
        {renderItem('New Chat', '+')}

        {/* Grouped sections */}
        {sections.map((section) => (
          <div key={section.title} className="space-y-1">
            {!collapsed && (
              <h2 className="px-3 pb-1 text-xs font-semibold uppercase
                tracking-wider text-zinc-500">
                {section.title}
              </h2>
            )}

            {section.items.map((item) =>
              renderItem(item.label, item.icon),
            )}
          </div>
        ))}
      </nav>

     
      {/* Guest and login actions */}
      <div className="shrink-0 space-y-1 border-t border-zinc-800 p-2">
        {isLoggedIn ? (
          <>
            {renderItem(
              userData?.name || 'My Account',
              '👤',
            )}
            {renderItem('Settings', '⚙️')}
            {renderItem('Logout', '🚪')}
          </>
        ) : (
          <>
            {renderItem('Continue as Guest', '👤')}
            {renderItem('Login', '🔐')}
          </>
        )}
      </div>





    </aside>
  )
}

export default Sidebar

