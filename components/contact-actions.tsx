"use client"

import { useState } from "react"
import { Check, Copy } from "lucide-react"

export function ContactActions({
  email,
  phone,
  linkedinUrl,
  githubUrl,
}: {
  email: string
  phone: string
  linkedinUrl: string
  githubUrl: string
}) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(email)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      // clipboard blocked: the address is still there to select or click
    }
  }

  return (
    <div className="mt-10">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <a href={`mailto:${email}`} className="link break-all text-2xl font-semibold tracking-tight md:text-3xl">{email}</a>
        <button type="button" onClick={copy} className="btn btn-glass">
          {copied ? <Check className="h-4 w-4" strokeWidth={1.75} /> : <Copy className="h-4 w-4" strokeWidth={1.75} />}
          <span aria-live="polite">{copied ? "Copied" : "Copy email"}</span>
        </button>
      </div>
      <p className="mt-6 flex flex-wrap gap-x-7 gap-y-3 text-lg">
        <a href={`tel:${phone.replace(/\s/g, "")}`} className="link">{phone}</a>
        <a href={linkedinUrl} target="_blank" rel="noreferrer" className="link">LinkedIn</a>
        <a href={githubUrl} target="_blank" rel="noreferrer" className="link">GitHub</a>
      </p>
    </div>
  )
}
