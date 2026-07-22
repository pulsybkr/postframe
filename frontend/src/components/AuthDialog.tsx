import { ArrowRight, LockKey, Sparkle, X } from '@phosphor-icons/react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { toast } from 'react-hot-toast'
import { ApiError, login, register, type User } from '../lib/api'
import { AppToaster } from './AppToaster'
import { Brand } from './Brand'

export type AuthMode = 'login' | 'register'

export function AuthDialog({
  mode,
  onClose,
  onModeChange,
  onAuthenticated,
}: {
  mode: AuthMode
  onClose: () => void
  onModeChange: (mode: AuthMode) => void
  onAuthenticated: (user: User) => void
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [firstName, setFirstName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [fields, setFields] = useState<Record<string, string[]>>({})
  const [submitting, setSubmitting] = useState(false)
  const isRegistration = mode === 'register'

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitting(true)
    setError(null)
    setFields({})

    try {
      const user = isRegistration
        ? await register({ firstName, email, password })
        : await login({ email, password })
      onAuthenticated(user)
      toast.success(isRegistration ? 'Votre espace est créé.' : 'Vous êtes connecté.')
    } catch (caughtError) {
      const message = caughtError instanceof ApiError ? caughtError.message : 'Une erreur inattendue est survenue.'
      setError(message)
      if (caughtError instanceof ApiError) setFields(caughtError.fields)
      toast.error(message)
    } finally {
      setSubmitting(false)
    }
  }

  function changeMode(nextMode: AuthMode) {
    setError(null)
    setFields({})
    setPassword('')
    onModeChange(nextMode)
  }

  return (
    <dialog
      className="auth-dialog"
      ref={dialogRef}
      onCancel={(event) => {
        if (submitting) event.preventDefault()
        else onClose()
      }}
      onClose={onClose}
      aria-labelledby="auth-title"
    >
      <div className="dialog-topline">
        <Brand />
        <button className="icon-button" type="button" aria-label="Fermer" onClick={onClose} disabled={submitting}>
          <X size={20} weight="bold" />
        </button>
      </div>

      <div className="auth-heading">
        <span className="auth-symbol" aria-hidden="true">
          {isRegistration ? <Sparkle size={21} /> : <LockKey size={21} />}
        </span>
        <div>
          <h2 id="auth-title">{isRegistration ? 'Créer votre espace' : 'Bon retour parmi nous'}</h2>
          <p>{isRegistration ? 'Un compte suffit pour retrouver tous vos projets.' : 'Connectez-vous pour continuer votre travail.'}</p>
        </div>
      </div>

      <div className="auth-tabs" role="tablist" aria-label="Type d’authentification">
        <button type="button" role="tab" aria-selected={!isRegistration} className={!isRegistration ? 'is-active' : ''} onClick={() => changeMode('login')}>
          Connexion
        </button>
        <button type="button" role="tab" aria-selected={isRegistration} className={isRegistration ? 'is-active' : ''} onClick={() => changeMode('register')}>
          Inscription
        </button>
      </div>

      <form className="auth-form" onSubmit={(event) => void handleSubmit(event)}>
        {isRegistration && (
          <label>
            <span>Prénom</span>
            <input autoFocus name="firstName" autoComplete="given-name" value={firstName} onChange={(event) => setFirstName(event.target.value)} aria-invalid={Boolean(fields.first_name)} required maxLength={60} placeholder="Camille" />
            {fields.first_name && <small className="field-error">{fields.first_name[0]}</small>}
          </label>
        )}
        <label>
          <span>Adresse email</span>
          <input autoFocus={!isRegistration} name="email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} aria-invalid={Boolean(fields.email_address)} required placeholder="camille@exemple.fr" />
          {fields.email_address && <small className="field-error">{fields.email_address[0]}</small>}
        </label>
        <label>
          <span>Mot de passe</span>
          <input name="password" type="password" autoComplete={isRegistration ? 'new-password' : 'current-password'} value={password} onChange={(event) => setPassword(event.target.value)} aria-invalid={Boolean(fields.password)} required minLength={8} placeholder="8 caractères minimum" />
          {fields.password && <small className="field-error">{fields.password[0]}</small>}
        </label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="primary-button auth-submit" type="submit" disabled={submitting}>
          {submitting ? 'Patientez…' : isRegistration ? 'Créer mon compte' : 'Se connecter'}
          {!submitting && <ArrowRight size={18} weight="bold" />}
        </button>
      </form>
      <p className="auth-footnote">Votre session est conservée de manière sécurisée dans un cookie inaccessible au JavaScript.</p>
      <AppToaster />
    </dialog>
  )
}
