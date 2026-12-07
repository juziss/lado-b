import { createBrowserRouter } from 'react-router'
import { Layout } from './components/Layout'
import { GuestOnly, RequireAuth } from './components/RequireAuth'
import AlbumDetail from './pages/AlbumDetail'
import Apoiar from './pages/Apoiar'
import Integracoes from './pages/Integracoes'
import Compatibility from './pages/Compatibility'
import Friends from './pages/Friends'
import Landing from './pages/Landing'
import Login from './pages/Login'
import NotFound from './pages/NotFound'
import Profile from './pages/Profile'
import Recommendations from './pages/Recommendations'
import Register from './pages/Register'
import Search from './pages/Search'
import Shelf from './pages/Shelf'

/** Todas as telas do app. As que ficam dentro de <RequireAuth> exigem login. */
export const router = createBrowserRouter([
  { path: '/', element: <Landing /> },
  {
    element: <GuestOnly />,
    children: [
      { path: '/login', element: <Login /> },
      { path: '/cadastro', element: <Register /> },
    ],
  },
  {
    element: <RequireAuth />,
    children: [
      {
        element: <Layout />,
        children: [
          { path: '/buscar', element: <Search /> },
          { path: '/estante', element: <Shelf /> },
          { path: '/album/:id', element: <AlbumDetail /> },
          { path: '/amigos', element: <Friends /> },
          { path: '/recomendacoes', element: <Recommendations /> },
          { path: '/compatibilidade', element: <Compatibility /> },
          { path: '/perfil', element: <Profile /> },
          { path: '/perfil/:userId', element: <Profile /> },
          { path: '/apoiar', element: <Apoiar /> },
          { path: '/integracoes', element: <Integracoes /> },
        ],
      },
    ],
  },
  { path: '*', element: <NotFound /> },
])
