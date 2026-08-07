import { createBrowserRouter } from 'react-router'
import { AppLayout } from './AppLayout'
import { DashboardPage } from '../pages/DashboardPage'
import { DeckLibraryPage } from '../pages/DeckLibraryPage'
import { ForgotPasswordPage } from '../pages/ForgotPasswordPage'
import { LoginPage } from '../pages/LoginPage'
import { NotFoundPage } from '../pages/NotFoundPage'
import { RegisterPage } from '../pages/RegisterPage'
import { StudySessionPage } from '../pages/StudySessionPage'

export const router = createBrowserRouter([
  { path: '/login', Component: LoginPage },
  { path: '/register', Component: RegisterPage },
  { path: '/forgot-password', Component: ForgotPasswordPage },
  {
    path: '/',
    Component: AppLayout,
    children: [
      { index: true, Component: DashboardPage },
      { path: 'decks', Component: DeckLibraryPage },
      { path: 'study', Component: StudySessionPage },
    ],
  },
  { path: '*', Component: NotFoundPage },
])
