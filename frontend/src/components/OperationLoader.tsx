import { SpinnerGap } from '@phosphor-icons/react'

export function OperationLoader({ label }: { label: string }) {
  return (
    <span className="operation-loader" role="status" aria-live="polite">
      <SpinnerGap size={17} aria-hidden="true" />
      <span>{label}</span>
    </span>
  )
}
