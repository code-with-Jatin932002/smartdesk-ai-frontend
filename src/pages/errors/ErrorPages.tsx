import { Link } from 'react-router-dom'
import { Button } from '../../components/common/Button'

function ErrorLayout({ code, title, message }: { code: string; title: string; message: string }) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-6 text-center">
      <p className="text-sm font-semibold text-brand-600">{code}</p>
      <h1 className="mt-2 text-2xl font-semibold text-slate-900">{title}</h1>
      <p className="mt-2 max-w-md text-sm text-slate-500">{message}</p>
      <Link to="/" className="mt-6">
        <Button variant="secondary">Back to home</Button>
      </Link>
    </div>
  )
}

export function NotFoundPage() {
  return <ErrorLayout code="404" title="Page not found" message="The page you are looking for does not exist or you no longer have access to it." />
}

export function ForbiddenPage() {
  return <ErrorLayout code="403" title="Access denied" message="Your role does not include access to this area. Ask your IT administrator if you need it." />
}
