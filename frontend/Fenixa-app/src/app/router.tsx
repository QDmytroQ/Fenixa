import { createBrowserRouter } from 'react-router'
import { AppLayout } from './AppLayout'
import { DashboardPage } from '../pages/DashboardPage'
import { DeckLibraryPage } from '../pages/DeckLibraryPage'
import { ConfirmEmailPage } from '../pages/ConfirmEmailPage'
import { ForgotPasswordPage } from '../pages/ForgotPasswordPage'
import { LoginPage } from '../pages/LoginPage'
import { NotFoundPage } from '../pages/NotFoundPage'
import { RegisterPage } from '../pages/RegisterPage'
import { OnboardingPage } from '../pages/OnboardingPage'
import { TwoFactorPage } from '../pages/TwoFactorPage'
import { ServerErrorPage } from '../pages/ServerErrorPage'
import { StudySessionPage } from '../pages/StudySessionPage'
import { AccountPage } from '../pages/AccountPage'
import { CardFormPage} from '../pages/CardFormPage'

export const router = createBrowserRouter([
  { path: '/login', Component: LoginPage },
  { path: '/register', Component: RegisterPage },
  { path: '/confirm-email', Component: ConfirmEmailPage },
  { path: '/two-factor', Component: TwoFactorPage },
  { path: '/onboarding', Component: OnboardingPage },
  { path: '/forgot-password', Component: ForgotPasswordPage },
  { path: '/server-error', Component: ServerErrorPage },
  {
    path: '/',
    Component: AppLayout,
    children: [
      { index: true, Component: DashboardPage },
      { path: 'decks', Component: DeckLibraryPage },
      { path: 'study', Component: StudySessionPage },
      { path: 'account', Component: AccountPage },
      { path: 'cards/new', Component: CardFormPage },
      { path: 'cards/edit/:cardId', Component: CardFormPage },
    ],
  },
  { path: '*', Component: NotFoundPage },
])
