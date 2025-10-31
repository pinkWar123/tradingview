import { createBrowserRouter, Navigate } from "react-router-dom";
import LoginPage from "../pages/LoginPage/LoginPage";
import AuthLayout from "../layouts/AuthLayout";

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Navigate to="/auth/login" replace />,
  },
  {
    path: '/auth',
    element: <AuthLayout />,
    children: [
      { path: 'login', element: <LoginPage /> },
    //   { path: 'register', element: <RegisterPage /> },
    //   { path: 'confirm', element: <ConfirmPage /> },
    ],
  },
//   {
//     path: '/',
//     element: (
//       <ProtectedRoute>
//         <AppLayout />
//       </ProtectedRoute>
//     ),
//     children: [
//       { path: 'dashboard', element: <DashboardPage /> },
//     ],
//   },
  { path: '*', element: <>This is fallback page</> },
]);
