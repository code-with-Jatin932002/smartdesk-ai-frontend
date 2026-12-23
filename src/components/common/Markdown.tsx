import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

/**
 * Renders untrusted markdown (AI answers, KB articles) safely: raw HTML is NOT rendered
 * (react-markdown default), and links only allow http(s)/mailto and open in a new tab.
 */
const SAFE_URL = /^(https?:|mailto:)/i

export function Markdown({ children, className }: { children: string; className?: string }) {
  return (
    <div className={className ?? 'prose-sd'}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        skipHtml
        urlTransform={(url) => (SAFE_URL.test(url) ? url : '')}
        components={{
          a: ({ href, children: c }) =>
            href ? (
              <a href={href} target="_blank" rel="noopener noreferrer nofollow">
                {c}
              </a>
            ) : (
              <span>{c}</span>
            ),
          img: ({ alt }) => <span className="text-slate-400">[image: {alt}]</span>,
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  )
}
