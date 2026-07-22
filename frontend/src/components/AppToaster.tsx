import { Toaster } from 'react-hot-toast'

export function AppToaster() {
  return (
    <Toaster
      position="bottom-center"
      gutter={10}
      containerStyle={{ bottom: 24 }}
      toastOptions={{
        duration: 5000,
        style: {
          background: '#292321',
          border: '1px solid rgba(255, 244, 236, 0.2)',
          borderRadius: '7px',
          color: '#f5eeeb',
          fontFamily: 'Avenir Next, Avenir, Segoe UI, Helvetica, Arial, sans-serif',
        },
        success: { iconTheme: { primary: '#f27659', secondary: '#1d1715' } },
        error: { iconTheme: { primary: '#ec6a66', secondary: '#1d1715' } },
      }}
    />
  )
}
