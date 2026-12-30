import { ChevronDownIcon } from 'lucide-react'
import React, { createContext, useContext, useState } from 'react'
import { cn } from '@/lib/utils'

type ReasoningContextType = {
  isOpen: boolean
  isStreaming: boolean
  onOpenChange: (open: boolean) => void
}

const ReasoningContext = createContext<ReasoningContextType | undefined>(
  undefined,
)

function useReasoningContext() {
  const context = useContext(ReasoningContext)
  if (!context) {
    throw new Error(
      'useReasoningContext must be used within a Reasoning provider',
    )
  }
  return context
}

export type ReasoningProps = {
  children: React.ReactNode
  className?: string
  open?: boolean
  onOpenChange?: (open: boolean) => void
  isStreaming?: boolean
}

function Reasoning({
  children,
  className,
  open,
  onOpenChange,
  isStreaming = false,
}: ReasoningProps) {
  const [userToggle, setUserToggle] = useState<boolean | null>(null)
  const [prevStreaming, setPrevStreaming] = useState(isStreaming)

  if (prevStreaming !== isStreaming) {
    setPrevStreaming(isStreaming)
    setUserToggle(null)
  }

  const isControlled = open !== undefined
  const isOpen = isControlled ? open : (userToggle ?? isStreaming)

  const handleOpenChange = (newOpen: boolean) => {
    if (!isControlled) setUserToggle(newOpen)
    onOpenChange?.(newOpen)
  }

  return (
    <ReasoningContext.Provider
      value={{ isOpen, isStreaming, onOpenChange: handleOpenChange }}
    >
      <div className={className}>{children}</div>
    </ReasoningContext.Provider>
  )
}

export type ReasoningTriggerProps = {
  children: React.ReactNode
  className?: string
} & React.ButtonHTMLAttributes<HTMLButtonElement>

function ReasoningTrigger({
  children,
  className,
  type = 'button',
  ...props
}: ReasoningTriggerProps) {
  const { isOpen, isStreaming, onOpenChange } = useReasoningContext()

  return (
    <button
      type={type}
      aria-expanded={isOpen}
      className={cn(
        'group inline-flex min-h-9 cursor-pointer items-center gap-2 text-xs sm:text-sm font-semibold text-ink transition-colors hover:text-accent',
        className,
      )}
      onClick={() => onOpenChange(!isOpen)}
      {...props}
    >
      <span
        aria-hidden="true"
        className={cn(
          'size-2 shrink-0 rounded-full transition-colors duration-300',
          isStreaming
            ? 'bg-accent animate-pulse motion-reduce:animate-none'
            : 'bg-safe',
        )}
      />
      <span
        className={cn(
          isStreaming && 'animate-pulse motion-reduce:animate-none text-accent',
        )}
      >
        {children}
      </span>
      <ChevronDownIcon
        className={cn(
          'size-4 text-ink-muted transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none',
          isOpen && 'rotate-180',
        )}
        aria-hidden="true"
      />
    </button>
  )
}

// ponytail: lightweight inline markdown renderer covers headings, lists, blockquotes, bold, and code; swap to react-markdown if full GFM tables/code-highlighting are needed
function renderInline(text: string): React.ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={i} className="font-semibold text-ink">
          {part.slice(2, -2)}
        </strong>
      )
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={i}
          className="rounded bg-subtle px-1.5 py-0.5 font-mono text-[11px] text-ink"
        >
          {part.slice(1, -1)}
        </code>
      )
    }
    return part
  })
}

function SimpleMarkdown({
  text,
  showCursor,
}: {
  text: string
  showCursor?: boolean
}) {
  const lines = text.split('\n').filter((line) => line.trim() !== '')
  return (
    <div className="space-y-2.5 text-xs sm:text-[13px] leading-relaxed text-ink-muted">
      {lines.map((raw, idx) => {
        const line = raw.trim()
        const isLast = idx === lines.length - 1
        const cursor =
          showCursor && isLast ? (
            <span
              aria-hidden="true"
              className="ml-1 inline-block h-3.5 w-[2px] translate-y-0.5 rounded-full bg-accent animate-pulse motion-reduce:hidden"
            />
          ) : null

        if (line.startsWith('## ')) {
          return (
            <p key={idx} className="pt-1 font-sans text-xs font-bold text-ink">
              {renderInline(line.slice(3))}
              {cursor}
            </p>
          )
        }
        if (line.startsWith('# ')) {
          return (
            <p key={idx} className="font-sans text-sm font-bold text-ink">
              {renderInline(line.slice(2))}
              {cursor}
            </p>
          )
        }
        if (line.startsWith('> ')) {
          return (
            <blockquote
              key={idx}
              className="rounded-r-[12px] border-l-2 border-accent bg-accent-soft/40 px-3.5 py-2.5 font-sans text-xs sm:text-[13px] text-ink"
            >
              {renderInline(line.slice(2))}
              {cursor}
            </blockquote>
          )
        }
        if (line.startsWith('- ')) {
          return (
            <p key={idx} className="pl-2 font-sans text-xs sm:text-[13px] text-ink-muted">
              • {renderInline(line.slice(2))}
              {cursor}
            </p>
          )
        }
        return (
          <p key={idx} className="font-sans text-xs sm:text-[13px] text-ink-muted">
            {renderInline(line)}
            {cursor}
          </p>
        )
      })}
    </div>
  )
}

export type ReasoningContentProps = {
  children: React.ReactNode
  className?: string
  markdown?: boolean
  contentClassName?: string
} & React.HTMLAttributes<HTMLDivElement>

function ReasoningContent({
  children,
  className,
  contentClassName,
  markdown = false,
  ...props
}: ReasoningContentProps) {
  const { isOpen, isStreaming } = useReasoningContext()

  return (
    <div
      className={cn(
        'grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none',
        isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
      )}
      {...props}
    >
      <div className="overflow-hidden">
        <div
          className={cn(
            'mt-2 border-l-2 border-hairline pl-4 pb-1',
            className,
            contentClassName,
          )}
        >
          {markdown && typeof children === 'string' ? (
            <SimpleMarkdown text={children} showCursor={isStreaming} />
          ) : (
            children
          )}
        </div>
      </div>
    </div>
  )
}

export { Reasoning, ReasoningTrigger, ReasoningContent }
