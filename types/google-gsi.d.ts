// Google Identity Services（https://accounts.google.com/gsi/client）のうち /admin で使う部分の型
type GsiButtonOptions = {
  type?: "standard" | "icon"
  theme?: "outline" | "filled_blue" | "filled_black"
  size?: "large" | "medium" | "small"
  text?: "signin_with" | "signup_with" | "continue_with" | "signin"
  shape?: "rectangular" | "pill" | "circle" | "square"
  locale?: string
  width?: number
}

interface Window {
  google?: {
    accounts: {
      id: {
        initialize: (options: {
          client_id: string
          callback: (res: { credential: string }) => void
          auto_select?: boolean
          use_fedcm_for_prompt?: boolean
        }) => void
        renderButton: (parent: HTMLElement, options: GsiButtonOptions) => void
        prompt: () => void
        disableAutoSelect: () => void
      }
    }
  }
}
