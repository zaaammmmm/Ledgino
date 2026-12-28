import { ChevronDownIcon } from 'lucide-react'
import React, { createContext, useContext, useState } from 'react'
import { cn } from '@/lib/utils'

type ReasoningContextType = {
  isOpen: boolean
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
    <ReasoningContext.Provider value={{ isOpen, onOpenChange: handleOpenChange }}>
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
  const { isOpen, onOpenChange } = useReasoningContext()

  return (
    <button
      type={type}
      aria-expanded={isOpen}
      className={cn(
        'inline-flex min-h-11 cursor-pointer items-center gap-2 text-sm font-semibold text-ink transition-colors hover:text-accent',
        className,
      )}
      onClick={() => onOpenChange(!isOpen)}
      {...props}
    >
      <span>{children}</span>
      <ChevronDownIcon
        className={cn(
          'size-4 text-ink-muted transition-transform duration-200',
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
          className="rounded bg-subtle px-1.5 py-0.5 font-mono text-xs text-ink"
        >
          {part.slice(1, -1)}
        </code>
      )
    }
    return part
  })
}

function SimpleMarkdown({ text }: { text: string }) {
  const lines = text.split('\n').filter((line) => line.trim() !== '')
  return (
    <div className="space-y-2 text-sm leading-relaxed text-ink-muted">
      {lines.map((raw, idx) => {
        const line = raw.trim()
        if (line.startsWith('## ')) {
          return (
            <p key={idx} className="pt-1 font-sans text-sm font-semibold text-ink">
              {renderInline(line.slice(3))}
            </p>
          )
        }
        if (line.startsWith('# ')) {
          return (
            <p key={idx} className="font-sans text-base font-bold text-ink">
              {renderInline(line.slice(2))}
            </p>
          )
        }
        if (line.startsWith('> ')) {
          return (
            <blockquote
              key={idx}
              className="rounded-[8px] border-l-2 border-accent bg-info-bg px-3 py-2 text-sm text-ink"
            >
              {renderInline(line.slice(2))}
            </blockquote>
          )
        }
        if (line.startsWith('- ')) {
          return (
            <p key={idx} className="pl-3 font-serif text-sm text-ink-muted">
              • {renderInline(line.slice(2))}
            </p>
          )
        }
        return (
          <p key={idx} className="font-serif text-sm text-ink-muted">
            {renderInline(line)}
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
  const { isOpen } = useReasoningContext()

  return (
    <div
      className={cn(
        'grid transition-[grid-template-rows,opacity] duration-200 ease-out',
        isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
      )}
      {...props}
    >
      <div className="overflow-hidden">
        <div className={cn('pt-2', className, contentClassName)}>
          {markdown && typeof children === 'string' ? (
            <SimpleMarkdown text={children} />
          ) : (
            children
          )}
        </div>
      </div>
    </div>
  )
}

export { Reasoning, ReasoningTrigger, ReasoningContent }
