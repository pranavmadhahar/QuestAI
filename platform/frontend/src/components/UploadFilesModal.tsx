
import { useContext, useEffect, useState } from 'react'
import { FileText, LoaderCircle, Upload, X } from 'lucide-react'
import axios from 'axios'
import { toast } from 'react-toastify'
import { AppContext } from '../context/AppContextDefinition'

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

type UploadFilesModalProps = {
  onClose: () => void
  onUploaded: () => void
}

type SubdomainOption = {
  id: string
  name: string
}

/** Flattens nested subdomains into options suitable for a select menu. */
const flattenSubdomains = (
  nodes: SubdomainNode[],
  depth = 0,
): SubdomainOption[] =>
  nodes.flatMap((node) => [
    {
      id: node.id,
      name: `${'— '.repeat(depth)}${node.name}`,
    },
    ...flattenSubdomains(node.subdomains ?? [], depth + 1),
  ])

/** Provides the modal for selecting a domain and uploading study files. */
function UploadFilesModal({
  onClose,
  onUploaded,
}: UploadFilesModalProps) {
  const context = useContext(AppContext)

  if (!context) {
    throw new Error('UploadFilesModal must be used within AppContextProvider')
  }

  const { backendUrl, isLoggedIn, isGuest, trackFileUpload } = context

  const [domains, setDomains] = useState<DomainNode[]>([])
  const [domainId, setDomainId] = useState('')
  const [subdomainId, setSubdomainId] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [loadingDomains, setLoadingDomains] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [loadError, setLoadError] = useState('')

  // Load the user's domain hierarchy and prevent state updates after cleanup.
  useEffect(() => {
    let active = true

    const fetchDomains = async () => {
      setLoadingDomains(true)
      setLoadError('')

      try {
        const response = await axios.get(
          `${backendUrl}/api/studyquest/domains/tree`,
          { withCredentials: true },
        )

        if (active) {
          setDomains(response.data.domains ?? [])
        }
      } catch {
        if (active) {
          setLoadError('Could not load your domains. Please try again.')
        }
      } finally {
        if (active) setLoadingDomains(false)
      }
    }

    if (isLoggedIn || isGuest) {
      void fetchDomains()
    } else {
      setLoadingDomains(false)
    }

    return () => {
      active = false
    }
  }, [backendUrl, isLoggedIn, isGuest])

  const selectedDomain = domains.find(
    (domain) => domain.id === domainId,
  )

  const subdomains = flattenSubdomains(
    selectedDomain?.subdomains ?? [],
  )

  // Validate the selection, upload the file, and notify the parent on success.
  const handleUpload = async () => {
    if (!domainId) {
      toast.error('Please select a domain.')
      return
    }

    if (!file) {
      toast.error('Please choose a file.')
      return
    }

    const formData = new FormData()
    formData.append('domainId', domainId)

    if (subdomainId) {
      formData.append('subdomainId', subdomainId)
    }

    formData.append('file', file)

    setUploading(true)

    try {
      const { data } = await axios.post<{
        file: {
          id: number
          name: string
        }
      }>(
        `${backendUrl}/api/studyquest/files/`,
        formData,
        { withCredentials: true },
      )

      trackFileUpload(data.file.id, data.file.name)

      onUploaded()
      onClose()
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        toast.error(
          error.response?.data?.message ?? 'File upload failed.',
        )
      } else {
        toast.error('File upload failed.')
      }
    } finally {
      setUploading(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !uploading) {
          onClose()
        }
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="upload-modal-title"
        className="w-full max-w-lg rounded-2xl border border-zinc-800 bg-zinc-900 p-6 text-zinc-100 shadow-2xl"
      >
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2
              id="upload-modal-title"
              className="text-xl font-semibold text-zinc-100"
            >
              Upload files
            </h2>

            <p className="mt-1 text-sm text-zinc-400">
              Add study material to one of your domains.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={uploading}
            aria-label="Close upload modal"
            className="rounded-lg p-2 text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-teal-300 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <X size={20} />
          </button>
        </div>

        {!isLoggedIn && !isGuest ? (
          <p className="rounded-lg border border-zinc-800 bg-zinc-950/50 p-4 text-sm text-zinc-300">
            Please log in before uploading files.
          </p>
        ) : loadingDomains ? (
          <div className="flex items-center justify-center gap-2 py-10 text-sm text-zinc-400">
            <LoaderCircle className="animate-spin text-teal-400" size={18} />
            Loading domains...
          </div>
        ) : loadError ? (
          <div className="space-y-4">
            <p className="rounded-lg border border-red-500/20 bg-red-500/5 p-4 text-sm text-red-400">
              {loadError}
            </p>

            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-zinc-700 bg-zinc-800 px-4 py-2 text-sm text-zinc-300 transition-colors hover:bg-zinc-700"
            >
              Close
            </button>
          </div>
        ) : domains.length === 0 ? (
          <p className="rounded-lg border border-zinc-800 bg-zinc-950/50 p-4 text-sm text-zinc-300">
            Create a domain before uploading files.
          </p>
        ) : (
          <div className="space-y-5">
            {/* Domain */}
            <div>
              <label
                htmlFor="upload-domain"
                className="mb-2 block text-sm font-medium text-zinc-200"
              >
                Domain <span className="text-red-400">*</span>
              </label>

              <select
                id="upload-domain"
                value={domainId}
                onChange={(event) => {
                  setDomainId(event.target.value)
                  setSubdomainId('')
                }}
                disabled={uploading}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-3 text-sm text-zinc-200 outline-none transition-colors focus:border-teal-500/60 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <option value="">Select a domain</option>
                {domains.map((domain) => (
                  <option key={domain.id} value={domain.id}>
                    {domain.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Subdomain */}
            <div>
              <label
                htmlFor="upload-subdomain"
                className="mb-2 block text-sm font-medium text-zinc-200"
              >
                Subdomain <span className="text-zinc-500">(optional)</span>
              </label>

              <select
                id="upload-subdomain"
                value={subdomainId}
                onChange={(event) => setSubdomainId(event.target.value)}
                disabled={!domainId || uploading}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-3 text-sm text-zinc-200 outline-none transition-colors focus:border-teal-500/60 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <option value="">No subdomain</option>
                {subdomains.map((subdomain) => (
                  <option key={subdomain.id} value={subdomain.id}>
                    {subdomain.name}
                  </option>
                ))}
              </select>
            </div>

            {/* File selection */}
            <div>
              <label
                htmlFor="upload-file"
                className="mb-2 block text-sm font-medium text-zinc-200"
              >
                Choose file
              </label>

              <label
                htmlFor="upload-file"
                className="flex cursor-pointer flex-col items-center rounded-xl border border-dashed border-zinc-700 bg-zinc-950/50 px-4 py-7 text-center transition-colors hover:border-teal-500/50 hover:bg-teal-500/5"
              >
                {file ? (
                  <>
                    <FileText size={28} className="mb-2 text-teal-300" />

                    <span className="max-w-full break-all text-sm text-zinc-200">
                      {file.name}
                    </span>

                    <span className="mt-1 text-xs text-teal-400">
                      Click to choose a different file
                    </span>
                  </>
                ) : (
                  <>
                    <Upload size={28} className="mb-2 text-teal-300" />

                    <span className="text-sm text-zinc-300">
                      Click to browse files on your device
                    </span>

                    <span className="mt-2 text-xs text-zinc-500">
                      PDF, DOCX, TXT or MD
                    </span>
                  </>
                )}
              </label>

              <input
                id="upload-file"
                type="file"
                accept=".pdf,.md,.docx,.txt"
                disabled={uploading}
                className="sr-only"
                onChange={(event) => {
                  setFile(event.target.files?.[0] ?? null)
                }}
              />
            </div>

            {/* Upload button */}
            <button
              type="button"
              onClick={() => void handleUpload()}
              disabled={uploading || !domainId || !file}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-teal-400 px-4 py-3 text-sm font-semibold text-zinc-950 transition-colors hover:bg-teal-300 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-500"
            >
              {uploading ? (
                <>
                  <LoaderCircle size={18} className="animate-spin" />
                  Uploading...
                </>
              ) : (
                <>
                  <Upload size={18} />
                  Upload file
                </>
              )}
            </button>
          </div>
        )}
      </section>
    </div>
  )
}

export default UploadFilesModal
